import { Commitment } from '../types';

export interface SupplierPaySummary {
  supplierKey: string;
  supplierName: string;
  commitments: Commitment[];
  totalDeductible: number;
  freeItemNotes: string[];
  hasOverdueOrDueToday: boolean;
}

export type DueUrgency = 'overdue' | 'today' | 'upcoming' | 'none';

export function getDueUrgency(expectedSettlement?: string, now: Date = new Date()): DueUrgency {
  if (!expectedSettlement) return 'none';
  const trimmed = expectedSettlement.trim();
  if (!trimmed) return 'none';
  if (/^today$/i.test(trimmed)) return 'today';

  // Only treat ISO/numeric date strings as calendar due dates.
  if (!/^\d{4}-\d{2}-\d{2}/.test(trimmed)) return 'none';
  const due = new Date(trimmed);
  if (Number.isNaN(due.getTime())) return 'none';

  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dueStart = new Date(due.getFullYear(), due.getMonth(), due.getDate()).getTime();

  if (dueStart < todayStart) return 'overdue';
  if (dueStart === todayStart) return 'today';
  return 'upcoming';
}

export function groupPendingBySupplier(
  pendingCommitments: Commitment[],
  now: Date = new Date()
): SupplierPaySummary[] {
  const map = new Map<string, SupplierPaySummary>();

  for (const item of pendingCommitments) {
    const supplierName = item.supplierName.trim() || 'Other Supplier';
    const supplierKey = supplierName.toLowerCase();
    const existing = map.get(supplierKey);

    const amount = item.amountPromised ?? 0;
    const urgency = getDueUrgency(item.expectedSettlement, now);
    const isUrgent = urgency === 'overdue' || urgency === 'today';
    const freeNote = !amount && item.quantity ? `${item.quantity} (${item.productOrIssue})` : null;

    if (existing) {
      existing.commitments.push(item);
      existing.totalDeductible += amount;
      if (freeNote) existing.freeItemNotes.push(freeNote);
      if (isUrgent) existing.hasOverdueOrDueToday = true;
    } else {
      map.set(supplierKey, {
        supplierKey,
        supplierName,
        commitments: [item],
        totalDeductible: amount,
        freeItemNotes: freeNote ? [freeNote] : [],
        hasOverdueOrDueToday: isUrgent,
      });
    }
  }

  return Array.from(map.values()).sort((a, b) => {
    if (a.hasOverdueOrDueToday !== b.hasOverdueOrDueToday) {
      return a.hasOverdueOrDueToday ? -1 : 1;
    }
    if (b.totalDeductible !== a.totalDeductible) {
      return b.totalDeductible - a.totalDeductible;
    }
    return b.commitments.length - a.commitments.length;
  });
}

export function calculateNetPayable(billAmount: number, totalDeductible: number): number {
  if (!Number.isFinite(billAmount) || billAmount <= 0) return 0;
  const safeDeduction = Number.isFinite(totalDeductible) && totalDeductible > 0 ? totalDeductible : 0;
  return Math.max(0, billAmount - safeDeduction);
}

export function calculateCarryForward(billAmount: number, totalDeductible: number): number {
  if (!Number.isFinite(billAmount) || billAmount <= 0) return 0;
  if (!Number.isFinite(totalDeductible) || totalDeductible <= billAmount) return 0;
  return totalDeductible - billAmount;
}
