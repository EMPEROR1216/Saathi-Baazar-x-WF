import { Commitment, Supplier } from '../types';

export type RelationshipHealth = 'Strong' | 'Watch' | 'Needs Follow-up';

export interface SupplierBiStat {
  supplierId: string;
  supplierName: string;
  pendingAmount: number;
  recoveredAmount: number;
  pendingCount: number;
  settledCount: number;
  damageCount: number;
  damageAmount: number;
  oldestPendingDays: number;
  health: RelationshipHealth;
  healthReason: string;
}

export interface LeakageBreakdown {
  damageAmount: number;
  shortageAmount: number;
  discountAmount: number;
  schemeCount: number;
  topCategoryLabel: string;
}

export interface ShopBiSummary {
  recoveryRatePct: number;
  totalPending: number;
  totalRecovered: number;
  leakage: LeakageBreakdown;
  supplierStats: SupplierBiStat[];
  mostDamagesSupplier: SupplierBiStat | null;
  slowestSupplier: SupplierBiStat | null;
  topRiskSupplier: SupplierBiStat | null;
  mostReliableSupplier: SupplierBiStat | null;
  highestRecoveredSupplier: SupplierBiStat | null;
}

function daysSince(isoDate: string, nowMs: number): number {
  const ts = Date.parse(isoDate);
  if (Number.isNaN(ts)) return 0;
  return Math.max(0, Math.floor((nowMs - ts) / 86_400_000));
}

export function getSupplierHealth(stat: {
  pendingAmount: number;
  pendingCount: number;
  settledCount: number;
  oldestPendingDays: number;
}): { health: RelationshipHealth; reason: string } {
  if (stat.pendingCount === 0) {
    return {
      health: 'Strong',
      reason:
        stat.settledCount > 0
          ? `All ${stat.settledCount} past promises cleared cleanly`
          : 'Clean slate — zero open dues',
    };
  }

  if (stat.oldestPendingDays >= 7 || stat.pendingAmount >= 2000 || stat.pendingCount >= 3) {
    return {
      health: 'Needs Follow-up',
      reason:
        stat.oldestPendingDays >= 7
          ? `Open for ${stat.oldestPendingDays}d — send a gentle reminder`
          : 'High open balance — deduct on next bill',
    };
  }

  if (stat.settledCount > 0 && stat.oldestPendingDays <= 4 && stat.pendingAmount <= 1000) {
    return {
      health: 'Strong',
      reason: 'Trusted partner — past dues cleared on time',
    };
  }

  return {
    health: 'Watch',
    reason: 'Active promise — confirm before next payment',
  };
}

export function computeShopBiSummary(
  suppliers: Supplier[],
  pendingCommitments: Commitment[],
  settledCommitments: Commitment[],
  nowMs = Date.now()
): ShopBiSummary {
  const totalPending = pendingCommitments.reduce((s, c) => s + (c.amountPromised ?? 0), 0);
  const totalRecovered = settledCommitments.reduce((s, c) => s + (c.amountRecovered ?? 0), 0);
  const denom = totalPending + totalRecovered;
  const recoveryRatePct = denom > 0 ? Math.round((totalRecovered / denom) * 100) : 100;

  let damageAmount = 0;
  let shortageAmount = 0;
  let discountAmount = 0;
  let schemeCount = 0;

  for (const c of [...pendingCommitments, ...settledCommitments]) {
    const val = c.amountPromised ?? c.amountRecovered ?? 0;
    if (c.type === 'damage_adjustment') damageAmount += val;
    else if (c.type === 'shortage_credit') shortageAmount += val;
    else if (c.type === 'discount') discountAmount += val;
    else if (c.type === 'free_scheme') schemeCount += 1;
  }

  const topCategoryLabel =
    damageAmount >= shortageAmount && damageAmount >= discountAmount && damageAmount > 0
      ? 'Damaged Stock'
      : shortageAmount >= discountAmount && shortageAmount > 0
        ? 'Shortages'
        : discountAmount > 0
          ? 'Discounts'
          : schemeCount > 0
            ? 'Free Schemes'
            : 'All Clear';

  const byKey = new Map<string, SupplierBiStat>();
  const ensure = (id: string, name: string): SupplierBiStat => {
    const key = name.toLowerCase();
    const existing = byKey.get(key);
    if (existing) return existing;
    const created: SupplierBiStat = {
      supplierId: id,
      supplierName: name,
      pendingAmount: 0,
      recoveredAmount: 0,
      pendingCount: 0,
      settledCount: 0,
      damageCount: 0,
      damageAmount: 0,
      oldestPendingDays: 0,
      health: 'Strong',
      healthReason: 'Clean slate — zero open dues',
    };
    byKey.set(key, created);
    return created;
  };

  for (const sup of suppliers) {
    ensure(sup.id, sup.name);
  }

  for (const c of pendingCommitments) {
    const stat = ensure(c.supplierId ?? c.supplierName, c.supplierName);
    stat.pendingCount += 1;
    stat.pendingAmount += c.amountPromised ?? 0;
    stat.oldestPendingDays = Math.max(stat.oldestPendingDays, daysSince(c.dateRecorded, nowMs));
    if (c.type === 'damage_adjustment') {
      stat.damageCount += 1;
      stat.damageAmount += c.amountPromised ?? 0;
    }
  }

  for (const c of settledCommitments) {
    const stat = ensure(c.supplierId ?? c.supplierName, c.supplierName);
    stat.settledCount += 1;
    stat.recoveredAmount += c.amountRecovered ?? 0;
    if (c.type === 'damage_adjustment') {
      stat.damageCount += 1;
      stat.damageAmount += c.amountRecovered ?? c.amountPromised ?? 0;
    }
  }

  const supplierStats = [...byKey.values()].map((stat) => {
    const { health, reason } = getSupplierHealth(stat);
    return { ...stat, health, healthReason: reason };
  });

  const mostDamagesSupplier =
    [...supplierStats]
      .filter((s) => s.damageCount > 0 || s.damageAmount > 0)
      .sort((a, b) => b.damageAmount - a.damageAmount || b.damageCount - a.damageCount)[0] ?? null;

  const slowestSupplier =
    [...supplierStats]
      .filter((s) => s.pendingCount > 0)
      .sort((a, b) => b.oldestPendingDays - a.oldestPendingDays || b.pendingAmount - a.pendingAmount)[0] ??
    null;

  const topRiskSupplier =
    [...supplierStats]
      .filter((s) => s.pendingAmount > 0 || s.pendingCount > 0)
      .sort((a, b) => b.pendingAmount - a.pendingAmount || b.pendingCount - a.pendingCount)[0] ?? null;

  const mostReliableSupplier =
    [...supplierStats]
      .filter((s) => s.settledCount > 0 || s.recoveredAmount > 0)
      .sort(
        (a, b) =>
          a.pendingCount - b.pendingCount ||
          b.settledCount - a.settledCount ||
          b.recoveredAmount - a.recoveredAmount
      )[0] ?? null;

  const highestRecoveredSupplier =
    [...supplierStats]
      .filter((s) => s.recoveredAmount > 0)
      .sort((a, b) => b.recoveredAmount - a.recoveredAmount)[0] ?? null;

  return {
    recoveryRatePct,
    totalPending,
    totalRecovered,
    leakage: {
      damageAmount,
      shortageAmount,
      discountAmount,
      schemeCount,
      topCategoryLabel,
    },
    supplierStats,
    mostDamagesSupplier,
    slowestSupplier,
    topRiskSupplier,
    mostReliableSupplier,
    highestRecoveredSupplier,
  };
}
