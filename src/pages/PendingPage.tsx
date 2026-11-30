import {
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  History,
  Image as ImageIcon,
  LayoutGrid,
  MessageCircle,
  Mic,
  Table2,
  TrendingUp,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { StatusBadge, TypeBadge } from '../components/Badge';
import { DueDateCalendar } from '../components/DueDateCalendar';
import { TranslationStrings } from '../i18n/translations';
import { Commitment } from '../types';
import { formatINR, formatShortDate } from '../utils/format';

interface PendingPageProps {
  t: TranslationStrings;
  pendingCommitments: Commitment[];
  settledCommitments: Commitment[];
  onRemind: (commitment: Commitment) => void;
  onSettle: (commitment: Commitment) => void;
  onStartVoice: () => void;
}

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0] ?? ''}${words[1][0] ?? ''}`.toUpperCase();
}

function isoToDateKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function PendingPage({
  t,
  pendingCommitments,
  settledCommitments,
  onRemind,
  onSettle,
  onStartVoice,
}: PendingPageProps) {
  const [showHistory, setShowHistory] = useState(false);
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);

  const highlightedDates = useMemo(() => {
    const keys = new Set<string>();
    for (const item of [...pendingCommitments, ...settledCommitments]) {
      const k = isoToDateKey(item.dateRecorded);
      if (k) keys.add(k);
    }
    return keys;
  }, [pendingCommitments, settledCommitments]);

  const filteredPending = useMemo(() => {
    if (!selectedDateKey) return pendingCommitments;
    return pendingCommitments.filter((c) => isoToDateKey(c.dateRecorded) === selectedDateKey);
  }, [pendingCommitments, selectedDateKey]);

  const groupedBySupplier = useMemo(() => {
    const groups = new Map<string, Commitment[]>();
    for (const item of filteredPending) {
      const key = item.supplierName || 'Other Supplier';
      const existing = groups.get(key) ?? [];
      existing.push(item);
      groups.set(key, existing);
    }
    return Array.from(groups.entries());
  }, [filteredPending]);

  const totalUnsettled = useMemo(
    () => pendingCommitments.reduce((sum, i) => sum + (i.amountPromised ?? 0), 0),
    [pendingCommitments]
  );

  const totalRecovered = useMemo(
    () => settledCommitments.reduce((sum, i) => sum + (i.amountRecovered ?? 0), 0),
    [settledCommitments]
  );

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-8 py-7 flex flex-col gap-6">
      {/* UntitledUI Metrics Row */}
      <section aria-label="Pending ledger metrics" className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="apple-card p-4 sm:p-5 rounded-2xl bg-paper-elevated border border-paper-border flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-on-paper-muted">
              {t.pendingLedgerTitle}
            </p>
            <p className="font-headline text-2xl sm:text-3xl font-extrabold text-on-paper tabular-nums mt-1">
              {formatINR(totalUnsettled)}
            </p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-paper border border-paper-border flex items-center justify-center text-amber-accent shrink-0">
            <Clock className="h-5 w-5" />
          </div>
        </div>

        <div className="apple-card p-4 sm:p-5 rounded-2xl bg-paper-elevated border border-paper-border flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-on-paper-muted">
              {t.metricOpen}
            </p>
            <p className="font-headline text-2xl sm:text-3xl font-extrabold text-on-paper tabular-nums mt-1">
              {pendingCommitments.length}{' '}
              <span className="text-base font-bold text-on-paper-muted">
                {pendingCommitments.length === 1
                  ? t.metricPromiseSingular
                  : t.metricPromisePlural}
              </span>
            </p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-paper border border-paper-border flex items-center justify-center text-paper-accent shrink-0">
            <FileText className="h-5 w-5" />
          </div>
        </div>

        <div className="apple-card p-4 sm:p-5 rounded-2xl bg-paper-elevated border border-paper-border flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-on-paper-muted">
              {t.metricRecovered}
            </p>
            <p className="font-headline text-2xl sm:text-3xl font-extrabold text-emerald-confirm tabular-nums mt-1">
              {formatINR(totalRecovered)}
            </p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-paper border border-paper-border flex items-center justify-center text-emerald-confirm shrink-0">
            <TrendingUp className="h-5 w-5" />
          </div>
        </div>
      </section>

      {/* UntitledUI Card Header with Cards/Table Toggle + Calendar Filter */}
      <div className="relative flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-paper-border">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-headline text-xl font-bold text-on-paper">
            {showHistory ? `${t.settledLabel} (${settledCommitments.length})` : t.navPending}
          </h1>
          {selectedDateKey && (
            <button
              type="button"
              onClick={() => setSelectedDateKey(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-paper-accent text-white text-xs font-semibold"
            >
              <span>{selectedDateKey}</span>
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Calendar Date Filter Button */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setCalendarOpen((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs font-bold transition-colors ${
                calendarOpen || selectedDateKey
                  ? 'bg-on-paper text-paper border-on-paper'
                  : 'bg-paper-elevated text-on-paper border-paper-border hover:border-on-paper'
              }`}
            >
              <Calendar className="h-3.5 w-3.5" />
              <span>Date</span>
            </button>

            {calendarOpen && (
              <div className="absolute right-0 top-11 z-30">
                <DueDateCalendar
                  selectedDateKey={selectedDateKey}
                  highlightedDateKeys={highlightedDates}
                  onSelectDate={(key) => {
                    setSelectedDateKey((prev) => (prev === key ? null : key));
                    setCalendarOpen(false);
                  }}
                />
              </div>
            )}
          </div>

          {/* Cards vs Table View Switcher */}
          {!showHistory && (
            <div className="inline-flex items-center p-0.5 rounded-full bg-paper-elevated border border-paper-border">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                aria-label="Card view"
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition ${
                  viewMode === 'cards'
                    ? 'bg-paper text-on-paper shadow-sm'
                    : 'text-on-paper-muted hover:text-on-paper'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Cards</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                aria-label="Table view"
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition ${
                  viewMode === 'table'
                    ? 'bg-paper text-on-paper shadow-sm'
                    : 'text-on-paper-muted hover:text-on-paper'
                }`}
              >
                <Table2 className="h-3.5 w-3.5" />
                <span>Table</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs font-bold transition-colors ${
              showHistory
                ? 'bg-on-paper text-paper border-on-paper'
                : 'bg-paper-elevated text-on-paper border-paper-border hover:border-on-paper'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            {t.settledLabel} ({settledCommitments.length})
          </button>
        </div>
      </div>

      {!showHistory ? (
        filteredPending.length === 0 ? (
          <div className="rounded-2xl bg-paper-elevated border border-paper-border p-10 text-center">
            <div className="h-12 w-12 rounded-full bg-paper text-emerald-confirm border border-paper-border flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h2 className="font-headline text-lg font-bold text-on-paper">
              {selectedDateKey ? 'No promises recorded on this date' : t.allClearTitle}
            </h2>
            <p className="text-sm text-on-paper-muted mt-1 max-w-xs mx-auto">
              {selectedDateKey ? 'Clear the date filter to view all open promises.' : t.allClearSubtitle}
            </p>
            <button
              type="button"
              onClick={selectedDateKey ? () => setSelectedDateKey(null) : onStartVoice}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-on-paper px-5 py-2.5 text-xs font-semibold text-paper hover:opacity-90 transition"
            >
              <Mic className="h-4 w-4" />
              {selectedDateKey ? 'Show All Pending' : t.heroTitle}
            </button>
          </div>
        ) : viewMode === 'table' ? (
          /* UntitledUI Table View */
          <div className="overflow-x-auto rounded-2xl border border-paper-border bg-paper-elevated animate-apple-enter">
            <table className="w-full text-left border-collapse min-w-[720px]">
              <thead>
                <tr className="border-b border-paper-border bg-paper/60 text-[11px] font-bold uppercase tracking-wider text-on-paper-muted">
                  <th className="py-3.5 px-4">{t.distributorLabel}</th>
                  <th className="py-3.5 px-4">Issue / Scheme</th>
                  <th className="py-3.5 px-4">Value</th>
                  <th className="py-3.5 px-4">{t.settlementLabel}</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-paper-border text-sm">
                {filteredPending.map((item) => (
                  <tr key={item.id} className="hover:bg-paper/40 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-on-paper">
                      <div>{item.supplierName}</div>
                      {item.salespersonName && (
                        <div className="text-xs font-medium text-on-paper-muted">
                          {item.salespersonName}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-on-paper">{item.productOrIssue}</div>
                      <div className="text-xs text-on-paper-muted">{item.commitmentText}</div>
                    </td>
                    <td className="py-3.5 px-4 font-headline font-bold text-on-paper tabular-nums whitespace-nowrap">
                      {item.amountPromised !== undefined
                        ? formatINR(item.amountPromised)
                        : item.quantity || 'Scheme'}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-on-paper-muted whitespace-nowrap">
                      <div className="font-semibold text-on-paper">{item.expectedSettlement}</div>
                      <div>{formatShortDate(item.dateRecorded)}</div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onRemind(item)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-whatsapp-green text-white text-xs font-semibold hover:opacity-95"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          WhatsApp
                        </button>
                        <button
                          type="button"
                          onClick={() => onSettle(item)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-trust-blue text-white text-xs font-semibold hover:opacity-95"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Settle
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          /* Card View */
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {groupedBySupplier.map(([supplierName, items], idx) => {
              const supplierTotal = items.reduce((sum, i) => sum + (i.amountPromised ?? 0), 0);
              const contact = items.find((i) => i.salespersonName)?.salespersonName;

              return (
                <section
                  key={supplierName}
                  aria-label={`${supplierName} promises`}
                  className="flex flex-col gap-3 animate-apple-enter"
                  style={{ animationDelay: `${idx * 60}ms` }}
                >
                  <div className="flex items-center justify-between px-0.5">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold ${
                          idx % 2 === 0
                            ? 'bg-paper-accent text-on-paper-accent'
                            : 'bg-on-paper text-paper'
                        }`}
                      >
                        {getInitials(supplierName)}
                      </div>
                      <div>
                        <h2 className="font-headline text-base font-semibold text-on-paper leading-tight">
                          {supplierName}
                        </h2>
                        <p className="text-xs text-on-paper-muted">
                          {contact ? `${contact} • ` : ''}
                          {items.length}{' '}
                          {items.length === 1 ? t.metricPromiseSingular : t.metricPromisePlural}
                        </p>
                      </div>
                    </div>
                    {supplierTotal > 0 && (
                      <p className="font-headline text-lg font-bold text-on-paper tabular-nums">
                        {formatINR(supplierTotal)}
                      </p>
                    )}
                  </div>

                  {items.map((item) => (
                    <article
                      key={item.id}
                      className="apple-card p-4 rounded-2xl bg-paper-elevated border border-paper-border flex flex-col gap-3"
                    >
                      <header className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge status={item.status} />
                          <TypeBadge type={item.type} />
                        </div>
                        <span className="font-headline text-lg font-semibold text-on-paper tabular-nums shrink-0">
                          {item.amountPromised !== undefined
                            ? formatINR(item.amountPromised)
                            : item.quantity || 'Scheme'}
                        </span>
                      </header>

                      <div className="flex flex-col gap-1">
                        <p className="text-[15px] leading-[22px] text-on-paper font-medium">
                          {item.productOrIssue} — {item.commitmentText}
                        </p>
                        <p className="text-xs text-on-paper-muted">
                          {item.expectedSettlement} · {formatShortDate(item.dateRecorded)}
                        </p>
                      </div>

                      {item.photoDataUrl && (
                        <button
                          type="button"
                          onClick={() => setPreviewPhoto(item.photoDataUrl || null)}
                          className="self-start inline-flex items-center gap-1.5 rounded-full bg-paper border border-paper-border px-3 py-1 text-xs font-semibold text-on-paper hover:border-on-paper"
                        >
                          <ImageIcon className="h-3.5 w-3.5" />
                          View Photo Proof
                        </button>
                      )}

                      <footer className="flex items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => onRemind(item)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-10 px-3 rounded-xl bg-whatsapp-green text-white text-xs font-semibold hover:opacity-95 active:scale-[0.98] transition"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          {t.remindWhatsapp}
                        </button>
                        <button
                          type="button"
                          onClick={() => onSettle(item)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-10 px-3 rounded-xl bg-trust-blue text-white text-xs font-semibold hover:opacity-95 active:scale-[0.98] transition"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {t.markAdjusted}
                        </button>
                      </footer>
                    </article>
                  ))}
                </section>
              );
            })}
          </div>
        )
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {settledCommitments.length === 0 ? (
            <div className="md:col-span-2 rounded-2xl bg-paper-elevated border border-paper-border p-6 text-center text-sm text-on-paper-muted">
              No settled records yet.
            </div>
          ) : (
            settledCommitments.map((item) => (
              <div
                key={item.id}
                className="apple-card rounded-2xl bg-paper-elevated border border-paper-border p-4 flex items-start justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge status={item.status} />
                    <TypeBadge type={item.type} />
                  </div>
                  <p className="text-sm font-bold text-on-paper pt-1">{item.supplierName}</p>
                  <p className="text-xs text-on-paper-muted">{item.productOrIssue}</p>
                  <p className="text-[11px] text-on-paper-muted">
                    {t.settledLabel} {item.settledAt ? formatShortDate(item.settledAt) : ''}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-headline text-lg font-bold text-emerald-confirm tabular-nums">
                    +{formatINR(item.amountRecovered ?? 0)}
                  </p>
                  <p className="text-[11px] text-on-paper-muted">{t.metricRecovered}</p>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {previewPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewPhoto(null)}
        >
          <img
            src={previewPhoto}
            alt="Full proof preview"
            className="max-w-full max-h-[85vh] rounded-2xl shadow-2xl animate-apple-sheet"
          />
        </div>
      )}
    </div>
  );
}
