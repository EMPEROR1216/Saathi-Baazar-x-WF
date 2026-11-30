import { CheckCircle2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { TranslationStrings } from '../i18n/translations';
import { Commitment } from '../types';
import { formatINR } from '../utils/format';
import { ParcheeStepper } from './ParcheeStepper';

interface SettlementModalProps {
  t: TranslationStrings;
  commitment: Commitment | null;
  onClose: () => void;
  onConfirmSettle: (commitmentId: string, recoveredAmount: number) => void;
}

export function SettlementModal({
  t,
  commitment,
  onClose,
  onConfirmSettle,
}: SettlementModalProps) {
  const [amountInput, setAmountInput] = useState('');

  useEffect(() => {
    if (!commitment) return;
    setAmountInput(
      commitment.amountPromised !== undefined ? String(commitment.amountPromised) : '0'
    );
  }, [commitment]);

  if (!commitment) return null;

  const parsedAmount = Number(amountInput);
  const valid = amountInput.trim() !== '' && Number.isFinite(parsedAmount) && parsedAmount >= 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-on-paper/45 backdrop-blur-md p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.markAdjusted}
    >
      <div className="animate-apple-sheet w-full max-w-md rounded-t-3xl sm:rounded-2xl bg-paper shadow-2xl border border-paper-border overflow-hidden">
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-paper-border bg-paper-elevated">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-confirm">
              {t.settledLabel}
            </p>
            <h2 className="font-headline text-lg font-bold text-on-paper">{t.markAdjusted}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-full flex items-center justify-center bg-paper border border-paper-border text-on-paper hover:border-on-paper"
            aria-label="Close settlement dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ParcheeStepper activeStep={4} />

        <div className="p-5 space-y-4">
          <div className="rounded-xl bg-paper-elevated border border-paper-border p-4 space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-on-paper-muted">
              {commitment.supplierName}
            </p>
            <p className="text-sm font-bold text-on-paper">{commitment.productOrIssue}</p>
            <p className="text-xs text-on-paper-muted">{commitment.commitmentText}</p>
            {commitment.amountPromised !== undefined && (
              <p className="text-xs font-semibold text-paper-accent pt-1">
                Promised: {formatINR(commitment.amountPromised)}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="recovered-amount-input"
              className="block text-xs font-semibold uppercase tracking-wide text-on-paper-muted mb-1.5"
            >
              {t.actualRecoveredLabel}
            </label>
            <input
              id="recovered-amount-input"
              type="number"
              min={0}
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              className="w-full rounded-xl border border-paper-border bg-paper-elevated/60 px-4 py-3 text-lg font-bold text-on-paper tabular-nums focus:border-on-paper focus:outline-none"
            />
          </div>
        </div>

        <div className="px-5 py-4 bg-paper-elevated border-t border-paper-border flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-paper-border bg-paper text-sm font-semibold text-on-paper-muted hover:text-on-paper"
          >
            {t.cancel}
          </button>
          <button
            type="button"
            disabled={!valid}
            onClick={() => onConfirmSettle(commitment.id, parsedAmount)}
            className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-confirm text-white text-sm font-semibold hover:opacity-95 disabled:opacity-45 transition"
          >
            <CheckCircle2 className="h-4 w-4" />
            {t.confirmSettled}
          </button>
        </div>
      </div>
    </div>
  );
}
