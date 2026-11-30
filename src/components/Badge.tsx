import { CommitmentStatus, CommitmentType } from '../types';

const TYPE_META: Record<CommitmentType, { label: string }> = {
  damage_adjustment: { label: 'Damaged' },
  free_scheme: { label: 'Scheme' },
  shortage_credit: { label: 'Shortage' },
  discount: { label: 'Discount' },
  other: { label: 'Promise' },
};

export function TypeBadge({ type }: { type: CommitmentType }) {
  const meta = TYPE_META[type] ?? TYPE_META.other;
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-paper text-on-paper-muted border border-paper-border text-[11px] font-semibold">
      {meta.label}
    </span>
  );
}

export function StatusBadge({ status }: { status: CommitmentStatus }) {
  if (status === 'settled') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-confirm dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-confirm dark:bg-emerald-400" />
        Settled
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-paper text-on-paper border border-paper-border text-[11px] font-semibold">
      <span className="w-1.5 h-1.5 rounded-full bg-amber-accent" />
      Pending
    </span>
  );
}
