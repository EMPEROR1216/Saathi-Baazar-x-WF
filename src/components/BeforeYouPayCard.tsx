import { CheckCircle2, IndianRupee, MessageCircle, ShieldAlert, Volume2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import { Commitment } from '../types';
import {
  calculateCarryForward,
  calculateNetPayable,
  getDueUrgency,
  groupPendingBySupplier,
} from '../utils/beforeYouPay';
import { formatINR, formatShortDate } from '../utils/format';
import { SpokenLangCode } from '../utils/spokenLanguages';

interface BeforeYouPayCardProps {
  pendingCommitments: Commitment[];
  speechLang: SpokenLangCode;
  onQuickSettle: (commitment: Commitment) => void;
  onSettleAll: (commitments: Commitment[]) => void;
  onPartialSettle: (commitments: Commitment[], deductAmount: number) => void;
  onRemind: (commitment: Commitment) => void;
}

export function BeforeYouPayCard({
  pendingCommitments,
  speechLang,
  onQuickSettle,
  onSettleAll,
  onPartialSettle,
  onRemind,
}: BeforeYouPayCardProps) {
  const summaries = useMemo(
    () => groupPendingBySupplier(pendingCommitments),
    [pendingCommitments]
  );

  const [selectedKey, setSelectedKey] = useState<string>('');
  const [billInput, setBillInput] = useState<string>('');
  const { isSpeaking, speak, stopSpeaking } = useSpeechSynthesis();

  useEffect(() => {
    if (summaries.length === 0) {
      setSelectedKey('');
      return;
    }
    const stillExists = summaries.some((s) => s.supplierKey === selectedKey);
    if (!stillExists) {
      setSelectedKey(summaries[0].supplierKey);
    }
  }, [summaries, selectedKey]);

  const activeSupplier = summaries.find((s) => s.supplierKey === selectedKey) ?? summaries[0];
  if (!activeSupplier) return null;

  const totalAllSuppliersDeductible = summaries.reduce((s, sup) => s + sup.totalDeductible, 0);
  const parsedBill = Number(billInput);
  const hasValidBill = billInput.trim() !== '' && Number.isFinite(parsedBill) && parsedBill > 0;
  const netPayable = hasValidBill
    ? calculateNetPayable(parsedBill, activeSupplier.totalDeductible)
    : null;
  const carryForward = hasValidBill
    ? calculateCarryForward(parsedBill, activeSupplier.totalDeductible)
    : 0;

  return (
    <section
      aria-label="Before You Pay counter check"
      className="w-full pt-4 border-t border-paper-border text-left animate-apple-enter"
      style={{ animationDelay: '110ms' }}
    >
      <div className="apple-card rounded-2xl bg-paper-elevated/95 border border-paper-border p-4 sm:p-5 space-y-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-amber-accent/15 text-amber-accent flex items-center justify-center shrink-0 mt-0.5">
              <ShieldAlert className="h-[18px] w-[18px]" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-headline text-base font-extrabold text-on-paper tracking-tight">
                  Before You Pay
                </h2>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-paper border border-paper-border text-on-paper-muted">
                  Counter Check
                </span>
                {summaries.length > 1 && totalAllSuppliersDeductible > 0 && (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-paper-accent/15 text-paper-accent tabular-nums">
                    All {summaries.length} Suppliers: {formatINR(totalAllSuppliersDeductible)}
                  </span>
                )}
              </div>
              <p className="text-xs font-medium text-on-paper-muted mt-0.5">
                Deduct open distributor promises before clearing today&apos;s bill.
              </p>
            </div>
          </div>

          <div className="sm:text-right shrink-0 flex flex-col sm:items-end gap-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (isSpeaking) {
                    stopSpeaking();
                    return;
                  }
                  const fallbackSummary =
                    activeSupplier.totalDeductible > 0
                      ? `Deduct ${formatINR(activeSupplier.totalDeductible)} from ${activeSupplier.supplierName} before paying.`
                      : `${activeSupplier.supplierName} has ${activeSupplier.commitments.length} stock promises to collect before paying.`;
                  const nativeSummary =
                    speechLang === 'mr-IN' && activeSupplier.totalDeductible > 0
                      ? `पेमेंट करण्यापूर्वी ${activeSupplier.supplierName} मधून ${formatINR(activeSupplier.totalDeductible)} वजा करा.`
                      : speechLang === 'hi-IN' && activeSupplier.totalDeductible > 0
                        ? `पेमेंट से पहले ${activeSupplier.supplierName} के ${formatINR(activeSupplier.totalDeductible)} कम करें।`
                        : speechLang === 'kn-IN' && activeSupplier.totalDeductible > 0
                          ? `ಪಾವತಿ ಮಾಡುವ ಮೊದಲು ${activeSupplier.supplierName} ನಿಂದ ${formatINR(activeSupplier.totalDeductible)} ಕಳೆಯಿರಿ.`
                          : speechLang === 'ta-IN' && activeSupplier.totalDeductible > 0
                            ? `பணம் செலுத்தும் முன் ${activeSupplier.supplierName} இலிருந்து ${formatINR(activeSupplier.totalDeductible)} கழிக்கவும்.`
                            : fallbackSummary;
                  speak(nativeSummary, speechLang, fallbackSummary);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-paper-accent/15 text-paper-accent text-[11px] font-bold hover:bg-paper-accent/25 transition-colors"
              >
                <Volume2 className={`h-3.5 w-3.5 ${isSpeaking ? 'animate-pulse' : ''}`} />
                <span>{isSpeaking ? 'Stop' : 'Speak Summary'}</span>
              </button>
              <span className="text-[11px] font-bold uppercase tracking-wide text-on-paper-muted">
                Deduct from {activeSupplier.supplierName}
              </span>
            </div>
            <span className="font-headline text-xl font-extrabold text-paper-accent tabular-nums">
              {activeSupplier.totalDeductible > 0
                ? formatINR(activeSupplier.totalDeductible)
                : `${activeSupplier.commitments.length} open`}
            </span>
          </div>
        </div>

        {/* Supplier Selector Pills */}
        {summaries.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {summaries.map((supplier) => {
              const active = supplier.supplierKey === activeSupplier.supplierKey;
              return (
                <button
                  key={supplier.supplierKey}
                  type="button"
                  onClick={() => {
                    setSelectedKey(supplier.supplierKey);
                    setBillInput('');
                  }}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold border whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-on-paper text-paper border-on-paper'
                      : 'bg-paper text-on-paper-muted border-paper-border hover:border-on-paper/60 hover:text-on-paper'
                  }`}
                >
                  {supplier.hasOverdueOrDueToday && (
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-amber-accent shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span>{supplier.supplierName}</span>
                  <span className="tabular-nums opacity-80">
                    {supplier.totalDeductible > 0
                      ? formatINR(supplier.totalDeductible)
                      : `${supplier.commitments.length}`}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Quick Bill Deduction Calculator */}
        {activeSupplier.totalDeductible > 0 && (
          <div className="rounded-xl bg-paper border border-paper-border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 flex-1">
              <div className="h-8 w-8 rounded-lg bg-paper-elevated border border-paper-border flex items-center justify-center text-on-paper-muted shrink-0">
                <IndianRupee className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <label
                  htmlFor="before-you-pay-bill"
                  className="block text-[11px] font-bold uppercase tracking-wide text-on-paper-muted"
                >
                  Supplier&apos;s Bill Total (₹)
                </label>
                <input
                  id="before-you-pay-bill"
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={billInput}
                  onChange={(e) => setBillInput(e.target.value)}
                  placeholder="Enter bill ₹ (e.g. 1000) to deduct promise"
                  className="w-full bg-transparent text-sm font-bold text-on-paper placeholder:text-on-paper-muted/60 focus:outline-none mt-0.5 tabular-nums"
                />
              </div>
            </div>

            {netPayable !== null && (
              <div className="sm:text-right border-t sm:border-t-0 sm:border-l border-paper-border pt-2 sm:pt-0 sm:pl-4 shrink-0 space-y-1">
                <span className="block text-[11px] font-bold uppercase tracking-wide text-emerald-confirm">
                  Pay Net ({formatINR(parsedBill)} −{' '}
                  {formatINR(Math.min(parsedBill, activeSupplier.totalDeductible))})
                </span>
                <span className="block font-headline text-lg font-extrabold text-emerald-confirm tabular-nums">
                  {formatINR(netPayable)}
                </span>
                {carryForward > 0 && (
                  <div className="flex flex-col sm:items-end gap-1 pt-0.5">
                    <span className="text-[11px] font-bold text-amber-accent tabular-nums">
                      Carry Forward: {formatINR(carryForward)} still pending
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onPartialSettle(activeSupplier.commitments, parsedBill);
                        setBillInput('');
                      }}
                      className="inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-lg bg-paper-accent text-on-paper-accent text-[11px] font-bold hover:opacity-95"
                    >
                      Deduct {formatINR(parsedBill)} &amp; Carry {formatINR(carryForward)}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Open Promises for Selected Supplier */}
        <div className="space-y-2">
          {activeSupplier.commitments.map((item) => {
            const urgency = getDueUrgency(item.expectedSettlement);
            return (
              <div
                key={item.id}
                className="rounded-xl bg-paper border border-paper-border px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-on-paper truncate">
                      {item.productOrIssue}
                    </span>
                    {item.amountPromised !== undefined && item.amountPromised > 0 ? (
                      <span className="text-xs font-extrabold text-paper-accent tabular-nums">
                        {formatINR(item.amountPromised)}
                      </span>
                    ) : (
                      item.quantity && (
                        <span className="text-xs font-bold text-paper-accent">
                          {item.quantity}
                        </span>
                      )
                    )}
                    {item.expectedSettlement && (
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          urgency === 'overdue'
                            ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                            : urgency === 'today'
                              ? 'bg-amber-accent/20 text-amber-accent'
                              : 'bg-paper-elevated text-on-paper-muted border border-paper-border'
                        }`}
                      >
                        {urgency === 'overdue'
                          ? `Overdue · ${formatShortDate(item.expectedSettlement)}`
                          : urgency === 'today'
                            ? 'Due Today'
                            : urgency === 'upcoming'
                              ? `Due ${formatShortDate(item.expectedSettlement)}`
                              : item.expectedSettlement}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-on-paper-muted truncate">{item.commitmentText}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onRemind(item)}
                    className="inline-flex items-center justify-center gap-1.5 min-h-9 px-3 rounded-xl bg-paper-elevated text-on-paper border border-paper-border hover:border-on-paper text-xs font-bold transition-colors"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>Remind</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickSettle(item)}
                    className="inline-flex items-center justify-center gap-1.5 min-h-9 px-3 rounded-xl bg-emerald-confirm text-white hover:opacity-95 active:scale-95 text-xs font-bold transition"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{!item.amountPromised && item.quantity ? 'Received' : 'Deducted'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bulk Settle Footer when multiple promises exist for this supplier */}
        {activeSupplier.commitments.length > 1 && (
          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-xs font-medium text-on-paper-muted">
              {activeSupplier.commitments.length} open promises with {activeSupplier.supplierName}
            </span>
            <button
              type="button"
              onClick={() => onSettleAll(activeSupplier.commitments)}
              className="inline-flex items-center justify-center gap-1.5 min-h-10 px-4 rounded-xl bg-emerald-confirm text-white hover:opacity-95 active:scale-95 text-xs font-bold transition"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>
                Deduct All &amp; Settle
                {activeSupplier.totalDeductible > 0
                  ? ` (${formatINR(activeSupplier.totalDeductible)})`
                  : ''}
              </span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
