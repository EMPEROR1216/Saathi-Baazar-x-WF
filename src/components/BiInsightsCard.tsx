import {
  AlertTriangle,
  BarChart3,
  Clock,
  HeartHandshake,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { useMemo } from 'react';
import { Commitment, Supplier } from '../types';
import { computeShopBiSummary, RelationshipHealth } from '../utils/biAnalytics';
import { formatINR } from '../utils/format';

interface BiInsightsCardProps {
  suppliers: Supplier[];
  pendingCommitments: Commitment[];
  settledCommitments: Commitment[];
  onAskBiQuery: (query: string) => void;
}

function healthBadgeClass(health: RelationshipHealth): string {
  if (health === 'Strong') {
    return 'bg-emerald-confirm/15 text-emerald-confirm border-emerald-confirm/30';
  }
  if (health === 'Needs Follow-up') {
    return 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30';
  }
  return 'bg-amber-warn/15 text-amber-warn border-amber-warn/30';
}

export function BiInsightsCard({
  suppliers,
  pendingCommitments,
  settledCommitments,
  onAskBiQuery,
}: BiInsightsCardProps) {
  const bi = useMemo(
    () => computeShopBiSummary(suppliers, pendingCommitments, settledCommitments),
    [suppliers, pendingCommitments, settledCommitments]
  );

  const quickQueries = [
    'Which distributor gives me the most damages?',
    'Who is my slowest supplier?',
    'Show my recovery rate',
    'How is my relationship with Sharma?',
  ];

  return (
    <section
      aria-label="Counter BI and supplier relationship insights"
      className="w-full rounded-xl bg-paper-elevated border-2 border-on-paper ink-shadow-sm p-4 sm:p-5 flex flex-col gap-4 text-left animate-apple-enter"
      style={{ animationDelay: '120ms' }}
    >
      {/* Header + Recovery Rate */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-paper-accent/12 border border-paper-accent/25 flex items-center justify-center text-paper-accent shrink-0">
            <BarChart3 className="h-[18px] w-[18px]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-on-paper tracking-tight">
                Conversational BI &amp; Relationships
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-confirm/15 text-emerald-confirm">
                {bi.recoveryRatePct}% Recovered
              </span>
            </div>
            <p className="text-xs text-on-paper-muted">
              Live leakage breakdown, supplier reliability &amp; relationship health
            </p>
          </div>
        </div>

        {/* Leakage Breakdown Pills */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
          <span className="px-2.5 py-1 rounded-full bg-paper border border-paper-border text-on-paper">
            Damages: {formatINR(bi.leakage.damageAmount)}
          </span>
          <span className="px-2.5 py-1 rounded-full bg-paper border border-paper-border text-on-paper">
            Shortages: {formatINR(bi.leakage.shortageAmount)}
          </span>
          <span className="px-2.5 py-1 rounded-full bg-paper border border-paper-border text-on-paper">
            Schemes: {bi.leakage.schemeCount}
          </span>
        </div>
      </div>

      {/* Recovery Progress Bar */}
      <div className="w-full h-2 rounded-full bg-paper border border-paper-border overflow-hidden">
        <div
          className="h-full bg-emerald-confirm transition-all duration-500"
          style={{ width: `${Math.min(100, Math.max(4, bi.recoveryRatePct))}%` }}
        />
      </div>

      {/* 4 Key BI Metric Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="p-3 rounded-xl bg-paper border border-paper-border flex flex-col gap-1">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wide text-on-paper-muted">
            <span className="inline-flex items-center gap-1">
              <TrendingUp className="h-3.5 w-3.5 text-amber-warn" /> Top Risk
            </span>
            {bi.topRiskSupplier && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] border ${healthBadgeClass(
                  bi.topRiskSupplier.health
                )}`}
              >
                {bi.topRiskSupplier.health}
              </span>
            )}
          </div>
          <p className="text-sm font-bold text-on-paper truncate">
            {bi.topRiskSupplier ? bi.topRiskSupplier.supplierName : 'All clear'}
          </p>
          <p className="text-xs text-on-paper-muted">
            {bi.topRiskSupplier
              ? `${formatINR(bi.topRiskSupplier.pendingAmount)} open (${bi.topRiskSupplier.pendingCount})`
              : 'No pending dues'}
          </p>
        </div>

        <div className="p-3 rounded-xl bg-paper border border-paper-border flex flex-col gap-1">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wide text-on-paper-muted">
            <span className="inline-flex items-center gap-1">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-warn" /> Most Damages
            </span>
          </div>
          <p className="text-sm font-bold text-on-paper truncate">
            {bi.mostDamagesSupplier ? bi.mostDamagesSupplier.supplierName : 'None yet'}
          </p>
          <p className="text-xs text-on-paper-muted">
            {bi.mostDamagesSupplier
              ? `${bi.mostDamagesSupplier.damageCount} claims · ${formatINR(
                  bi.mostDamagesSupplier.damageAmount
                )}`
              : '0 damage claims'}
          </p>
        </div>

        <div className="p-3 rounded-xl bg-paper border border-paper-border flex flex-col gap-1">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wide text-on-paper-muted">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-paper-accent" /> Slowest / Delayed
            </span>
          </div>
          <p className="text-sm font-bold text-on-paper truncate">
            {bi.slowestSupplier ? bi.slowestSupplier.supplierName : 'None pending'}
          </p>
          <p className="text-xs text-on-paper-muted">
            {bi.slowestSupplier
              ? `${bi.slowestSupplier.oldestPendingDays}d open · ${formatINR(
                  bi.slowestSupplier.pendingAmount
                )}`
              : 'Everything settled on time'}
          </p>
        </div>

        <div className="p-3 rounded-xl bg-paper border border-paper-border flex flex-col gap-1">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wide text-on-paper-muted">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-confirm" /> Most Reliable
            </span>
            {bi.mostReliableSupplier && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] border ${healthBadgeClass(
                  bi.mostReliableSupplier.health
                )}`}
              >
                {bi.mostReliableSupplier.health}
              </span>
            )}
          </div>
          <p className="text-sm font-bold text-on-paper truncate">
            {bi.mostReliableSupplier ? bi.mostReliableSupplier.supplierName : 'No history yet'}
          </p>
          <p className="text-xs text-on-paper-muted">
            {bi.mostReliableSupplier
              ? `${bi.mostReliableSupplier.settledCount} settled · ${formatINR(
                  bi.mostReliableSupplier.recoveredAmount
                )}`
              : 'Settle 1 promise to track'}
          </p>
        </div>
      </div>

      {/* 1-tap Conversational BI Voice Chips */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-on-paper-muted">
          <HeartHandshake className="h-3.5 w-3.5 text-paper-accent" /> Ask Saathi BI:
        </span>
        {quickQueries.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => onAskBiQuery(q)}
            className="px-2.5 py-1 rounded-full bg-paper border border-paper-border text-xs font-semibold text-on-paper hover:border-paper-accent hover:text-paper-accent transition-colors"
          >
            {q}
          </button>
        ))}
      </div>
    </section>
  );
}
