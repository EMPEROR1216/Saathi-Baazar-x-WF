import { BarChart3, HeartHandshake, Mic } from 'lucide-react';
import { useMemo } from 'react';
import { BiInsightsCard } from '../components/BiInsightsCard';
import { Commitment, Supplier } from '../types';
import { computeShopBiSummary, RelationshipHealth } from '../utils/biAnalytics';
import { formatINR } from '../utils/format';

interface AnalyticsPageProps {
  suppliers: Supplier[];
  pendingCommitments: Commitment[];
  settledCommitments: Commitment[];
  onAskBiQuery: (query: string) => void;
}

function healthPill(health: RelationshipHealth): string {
  if (health === 'Strong') {
    return 'bg-emerald-confirm/15 text-emerald-confirm border-emerald-confirm/30';
  }
  if (health === 'Needs Follow-up') {
    return 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30';
  }
  return 'bg-amber-warn/15 text-amber-warn border-amber-warn/30';
}

export function AnalyticsPage({
  suppliers,
  pendingCommitments,
  settledCommitments,
  onAskBiQuery,
}: AnalyticsPageProps) {
  const bi = useMemo(
    () => computeShopBiSummary(suppliers, pendingCommitments, settledCommitments),
    [suppliers, pendingCommitments, settledCommitments]
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-5 pb-10 flex flex-col gap-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-left">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-paper-accent">
            <BarChart3 className="h-3.5 w-3.5" /> Real-Time Counter BI
          </span>
          <h1 className="font-headline text-2xl sm:text-3xl font-extrabold text-on-paper tracking-tight">
            Analytics &amp; Supplier Relationships
          </h1>
          <p className="text-xs sm:text-sm text-on-paper-muted">
            Ask Saathi in voice about damages, recovery rate, or your relationship with any distributor.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onAskBiQuery('')}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-paper-accent text-on-paper-accent text-sm font-bold shadow-sm hover:opacity-90 transition-opacity self-start sm:self-auto"
        >
          <Mic className="h-4 w-4" /> Ask BI by Voice
        </button>
      </div>

      <BiInsightsCard
        suppliers={suppliers}
        pendingCommitments={pendingCommitments}
        settledCommitments={settledCommitments}
        onAskBiQuery={onAskBiQuery}
      />

      {/* Supplier Relationship Scorecard */}
      <section
        aria-label="Supplier relationship scorecard"
        className="w-full rounded-2xl bg-paper-elevated border border-paper-border p-4 sm:p-5 flex flex-col gap-3 text-left"
      >
        <div className="flex items-center gap-2">
          <HeartHandshake className="h-4 w-4 text-paper-accent" />
          <h2 className="text-base font-bold text-on-paper">Supplier Relationship Scorecard</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {bi.supplierStats.map((stat) => (
            <div
              key={stat.supplierName}
              className="p-3.5 rounded-xl bg-paper border border-paper-border flex flex-col justify-between gap-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-on-paper truncate">{stat.supplierName}</h3>
                  <p className="text-xs text-on-paper-muted mt-0.5">{stat.healthReason}</p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold border shrink-0 ${healthPill(
                    stat.health
                  )}`}
                >
                  {stat.health}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs pt-2 border-t border-paper-border/70">
                <div className="flex items-center gap-3 text-on-paper-muted">
                  <span>
                    Pending: <strong className="text-on-paper">{formatINR(stat.pendingAmount)}</strong>
                  </span>
                  <span>
                    Recovered:{' '}
                    <strong className="text-emerald-confirm">{formatINR(stat.recoveredAmount)}</strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onAskBiQuery(`How is my relationship with ${stat.supplierName}?`)}
                  className="text-xs font-bold text-paper-accent hover:underline shrink-0"
                >
                  Ask Saathi →
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
