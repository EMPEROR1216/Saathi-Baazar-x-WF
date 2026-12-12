import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEMO_COMMITMENTS, DEMO_SUPPLIERS } from '../data/demoData';
import { Commitment, CommitmentDraft, Supplier } from '../types';

const STORAGE_KEY = 'saathi_parchee_state_v1';

interface PersistedState {
  suppliers: Supplier[];
  commitments: Commitment[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (Array.isArray(parsed.suppliers) && Array.isArray(parsed.commitments)) {
        return {
          suppliers: parsed.suppliers,
          commitments: parsed.commitments,
        };
      }
    }
  } catch {
    // Fall back to preloaded demo data if localStorage is malformed or blocked.
  }
  return {
    suppliers: DEMO_SUPPLIERS,
    commitments: DEMO_COMMITMENTS,
  };
}

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

async function fetchApiJson<T>(url: string, init?: RequestInit): Promise<T | null> {
  try {
    const res = await fetch(url, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      return null;
    }
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export function useSaathiStore() {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const backendAvailableRef = useRef(false);

  // Hydrate from backend API when running behind server/index.mjs (Docker / npm start).
  useEffect(() => {
    let active = true;
    fetchApiJson<PersistedState>('/api/state').then((remote) => {
      if (!active || !remote) return;
      if (Array.isArray(remote.suppliers) && Array.isArray(remote.commitments)) {
        backendAvailableRef.current = true;
        setState(remote);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors cleanly; state remains usable in memory.
    }
  }, [state]);

  const confirmDrafts = useCallback((drafts: CommitmentDraft[]): Commitment[] => {
    const now = new Date().toISOString();
    const createdRecords: Commitment[] = [];
    const touchedSuppliers: Supplier[] = [];

    setState((prev) => {
      const nextSuppliers = [...prev.suppliers];
      const nextCommitments = [...prev.commitments];

      for (const draft of drafts) {
        const cleanSupplierName = draft.supplierName.trim() || 'Unknown Supplier';
        const cleanSalesperson = draft.salespersonName.trim();

        let matchedSupplier = nextSuppliers.find(
          (s) =>
            s.id === draft.supplierId ||
            s.name.toLowerCase() === cleanSupplierName.toLowerCase()
        );

        if (!matchedSupplier && cleanSupplierName !== 'Unknown Supplier') {
          matchedSupplier = {
            id: makeId('sup'),
            name: cleanSupplierName,
            contactName: cleanSalesperson || 'Sales representative',
            phone: '',
            createdAt: now,
          };
          nextSuppliers.push(matchedSupplier);
          touchedSuppliers.push(matchedSupplier);
        } else if (
          matchedSupplier &&
          cleanSalesperson &&
          (!matchedSupplier.contactName ||
            matchedSupplier.contactName.toLowerCase() === 'sales representative')
        ) {
          matchedSupplier = {
            ...matchedSupplier,
            contactName: cleanSalesperson,
          };
          const idx = nextSuppliers.findIndex((s) => s.id === matchedSupplier!.id);
          if (idx >= 0) nextSuppliers[idx] = matchedSupplier;
          touchedSuppliers.push(matchedSupplier);
        }

        const parsedAmount = Number(draft.amountPromised);
        const amountPromised =
          draft.amountPromised.trim() !== '' && Number.isFinite(parsedAmount) && parsedAmount > 0
            ? parsedAmount
            : undefined;

        const record: Commitment = {
          id: makeId('com'),
          supplierId: matchedSupplier?.id,
          supplierName: matchedSupplier?.name || cleanSupplierName,
          salespersonName: cleanSalesperson || matchedSupplier?.contactName || undefined,
          productOrIssue: draft.productOrIssue.trim() || 'Unspecified issue',
          quantity: draft.quantity.trim() || undefined,
          amountPromised,
          commitmentText: draft.commitmentText.trim() || 'Adjustment promised',
          expectedSettlement: draft.expectedSettlement.trim() || 'Next order',
          type: draft.type,
          dateRecorded: now,
          status: 'pending',
          photoDataUrl: draft.photoDataUrl,
          sourceTranscript: draft.sourceTranscript,
        };

        createdRecords.push(record);
        nextCommitments.unshift(record);
      }

      return {
        suppliers: nextSuppliers,
        commitments: nextCommitments,
      };
    });

    if (backendAvailableRef.current && createdRecords.length > 0) {
      fetchApiJson('/api/commitments', {
        method: 'POST',
        body: JSON.stringify({
          commitments: createdRecords,
          suppliers: touchedSuppliers,
        }),
      });
    }

    return createdRecords;
  }, []);

  const markSettled = useCallback((commitmentId: string, recoveredAmount: number) => {
    const safeAmount = Number.isFinite(recoveredAmount) && recoveredAmount >= 0 ? recoveredAmount : 0;
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      commitments: prev.commitments.map((c) =>
        c.id === commitmentId
          ? {
              ...c,
              status: 'settled',
              settledAt: now,
              amountRecovered: safeAmount,
            }
          : c
      ),
    }));

    if (backendAvailableRef.current) {
      fetchApiJson(`/api/commitments/${encodeURIComponent(commitmentId)}/settle`, {
        method: 'PATCH',
        body: JSON.stringify({ amountRecovered: safeAmount, settledAt: now }),
      });
    }
  }, []);

  const applyPartialDeduction = useCallback(
    (supplierCommitments: Commitment[], deductBudget: number) => {
      let budget = Number.isFinite(deductBudget) && deductBudget > 0 ? deductBudget : 0;
      if (budget <= 0 || supplierCommitments.length === 0) return;

      const now = new Date().toISOString();
      const targetIds = new Set(supplierCommitments.map((c) => c.id));

      setState((prev) => {
        const extraSettled: Commitment[] = [];
        const updatedCommitments = prev.commitments.map((c) => {
          if (!targetIds.has(c.id) || c.status !== 'pending' || budget <= 0) return c;
          const promised = c.amountPromised ?? 0;
          if (promised <= 0) return c;

          if (promised <= budget) {
            budget -= promised;
            return {
              ...c,
              status: 'settled' as const,
              settledAt: now,
              amountRecovered: promised,
            };
          }

          const deducted = budget;
          const carried = promised - deducted;
          budget = 0;
          extraSettled.push({
            ...c,
            id: makeId('com'),
            amountPromised: deducted,
            amountRecovered: deducted,
            commitmentText: `Partial deduction ₹${deducted} applied`,
            status: 'settled',
            settledAt: now,
          });
          return {
            ...c,
            amountPromised: carried,
            commitmentText: `Adjust ₹${carried} remaining (₹${deducted} deducted)`,
          };
        });

        return {
          ...prev,
          commitments: [...extraSettled, ...updatedCommitments],
        };
      });
    },
    []
  );

  const markWhatsappSent = useCallback((commitmentId: string) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      commitments: prev.commitments.map((c) =>
        c.id === commitmentId ? { ...c, whatsappSentAt: now } : c
      ),
    }));

    if (backendAvailableRef.current) {
      fetchApiJson(`/api/commitments/${encodeURIComponent(commitmentId)}/whatsapp`, {
        method: 'PATCH',
      });
    }
  }, []);

  const updateSupplierPhone = useCallback((supplierId: string, phone: string) => {
    const trimmed = phone.trim();
    setState((prev) => ({
      ...prev,
      suppliers: prev.suppliers.map((s) =>
        s.id === supplierId ? { ...s, phone: trimmed } : s
      ),
    }));

    if (backendAvailableRef.current) {
      fetchApiJson(`/api/suppliers/${encodeURIComponent(supplierId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ phone: trimmed }),
      });
    }
  }, []);

  const addSupplier = useCallback(
    (input: { name: string; contactName: string; phone?: string; category?: string }): Supplier => {
      const created: Supplier = {
        id: makeId('sup'),
        name: input.name.trim(),
        contactName: input.contactName.trim() || 'Sales representative',
        phone: input.phone?.trim() || '',
        category: input.category?.trim() || '',
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        suppliers: [created, ...prev.suppliers],
      }));

      if (backendAvailableRef.current) {
        fetchApiJson('/api/suppliers', {
          method: 'POST',
          body: JSON.stringify(created),
        });
      }

      return created;
    },
    []
  );

  const resetDemoData = useCallback(() => {
    setState({
      suppliers: DEMO_SUPPLIERS,
      commitments: DEMO_COMMITMENTS,
    });

    if (backendAvailableRef.current) {
      fetchApiJson<PersistedState>('/api/demo/reset', { method: 'POST' }).then((remote) => {
        if (remote) setState(remote);
      });
    }
  }, []);

  const pendingCommitments = useMemo(
    () => state.commitments.filter((c) => c.status === 'pending'),
    [state.commitments]
  );

  const settledCommitments = useMemo(
    () => state.commitments.filter((c) => c.status === 'settled'),
    [state.commitments]
  );

  const totalPendingAmount = useMemo(
    () => pendingCommitments.reduce((sum, item) => sum + (item.amountPromised ?? 0), 0),
    [pendingCommitments]
  );

  const totalRecoveredAmount = useMemo(
    () => settledCommitments.reduce((sum, item) => sum + (item.amountRecovered ?? 0), 0),
    [settledCommitments]
  );

  return {
    suppliers: state.suppliers,
    commitments: state.commitments,
    pendingCommitments,
    settledCommitments,
    totalPendingAmount,
    openCommitmentsCount: pendingCommitments.length,
    totalRecoveredAmount,
    confirmDrafts,
    markSettled,
    applyPartialDeduction,
    markWhatsappSent,
    updateSupplierPhone,
    addSupplier,
    resetDemoData,
  };
}
