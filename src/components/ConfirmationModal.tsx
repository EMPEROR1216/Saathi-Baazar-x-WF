import {
  AlertTriangle,
  AudioLines,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Mic,
  Square,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { TranslationStrings } from '../i18n/translations';
import { CommitmentDraft, CommitmentType, Supplier } from '../types';
import { formatINR } from '../utils/format';
import { parseTranscriptToDrafts } from '../utils/parser';
import { DueDateCalendar } from './DueDateCalendar';
import { ParcheeStepper } from './ParcheeStepper';

interface ConfirmationModalProps {
  t: TranslationStrings;
  drafts: CommitmentDraft[];
  suppliers: Supplier[];
  onCancel: () => void;
  onConfirm: (confirmedDrafts: CommitmentDraft[]) => void;
}

const COMMITMENT_TYPES: { value: CommitmentType; label: string }[] = [
  { value: 'damage_adjustment', label: 'Damaged Stock Adjustment' },
  { value: 'free_scheme', label: 'Free Stock Scheme' },
  { value: 'shortage_credit', label: 'Shortage Credit' },
  { value: 'discount', label: 'Verbal Discount' },
  { value: 'other', label: 'Other Promise' },
];

const MISSING_LABELS: Record<string, string> = {
  supplierName: 'Supplier name unclear — please confirm',
  productOrIssue: 'Product / issue needs details',
  commitmentText: 'Promised adjustment needs confirmation',
  valueOrQuantity: 'Amount (₹) or free quantity missing',
};

export function ConfirmationModal({
  t,
  drafts,
  suppliers,
  onCancel,
  onConfirm,
}: ConfirmationModalProps) {
  const [items, setItems] = useState<CommitmentDraft[]>(drafts);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [calendarIndex, setCalendarIndex] = useState<number | null>(null);

  const {
    isListening: isFixingByVoice,
    isTranscribing: isFixingTranscribing,
    transcript: fixTranscript,
    startListening: startFixListening,
    stopListening: stopFixListening,
    resetTranscript: resetFixTranscript,
  } = useSpeechRecognition('en-IN');

  useEffect(() => {
    setItems(drafts);
    const firstWithMissing = drafts.findIndex((d) => d.missingFields.length > 0);
    setActiveIndex(firstWithMissing >= 0 ? firstWithMissing : 0);
    setEditingIndex(firstWithMissing >= 0 ? firstWithMissing : null);
    resetFixTranscript();
  }, [drafts, resetFixTranscript]);

  // Apply voice-spoken corrections to the active draft when mic finishes
  useEffect(() => {
    if (isFixingByVoice || isFixingTranscribing) return;
    const spoken = fixTranscript.trim();
    if (!spoken || items.length === 0) return;

    const current = items[activeIndex];
    if (!current) return;

    const parsed = parseTranscriptToDrafts(spoken, suppliers)[0];
    const patch: Partial<CommitmentDraft> = {};
    if (!current.supplierName && parsed?.supplierName) {
      patch.supplierName = parsed.supplierName;
      patch.supplierId = parsed.supplierId;
    }
    if (!current.amountPromised && parsed?.amountPromised) {
      patch.amountPromised = parsed.amountPromised;
    }
    if (!current.quantity && parsed?.quantity) {
      patch.quantity = parsed.quantity;
    }
    if (!current.productOrIssue && parsed?.productOrIssue) {
      patch.productOrIssue = parsed.productOrIssue;
    }
    if (!current.commitmentText && parsed?.commitmentText) {
      patch.commitmentText = parsed.commitmentText;
    }
    if (Object.keys(patch).length > 0) {
      updateDraft(activeIndex, patch);
    }
    resetFixTranscript();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFixingByVoice, isFixingTranscribing, fixTranscript]);

  if (items.length === 0) return null;

  const updateDraft = (index: number, patch: Partial<CommitmentDraft>) => {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;
        const next = { ...item, ...patch };
        const missing = next.missingFields.filter((key) => {
          if (key === 'supplierName') return !next.supplierName.trim();
          if (key === 'productOrIssue') return !next.productOrIssue.trim();
          if (key === 'commitmentText') return !next.commitmentText.trim();
          if (key === 'valueOrQuantity') {
            return (
              !next.amountPromised.trim() && !(next.type === 'free_scheme' && next.quantity.trim())
            );
          }
          return true;
        });
        return { ...next, missingFields: missing };
      })
    );
  };

  const canSave = items.every(
    (item) => item.supplierName.trim().length > 0 && item.commitmentText.trim().length > 0
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-on-paper/45 backdrop-blur-md p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Confirm extracted commitment"
    >
      <section className="animate-apple-sheet w-full max-w-lg rounded-t-3xl sm:rounded-2xl bg-paper-elevated border border-paper-border shadow-2xl max-h-[92vh] overflow-y-auto">
        <ParcheeStepper activeStep={2} />
        <div className="p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-paper text-on-paper border border-paper-border text-[11px] font-semibold">
              <AudioLines className="h-3.5 w-3.5 text-paper-accent" />
              {items.length > 1 ? `${items.length} Parchees` : t.newParchee}
            </span>
            <button
              type="button"
              onClick={onCancel}
              aria-label="Close confirmation dialog"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-paper text-on-paper border border-paper-border hover:border-on-paper"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {items.length > 1 && (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-paper border border-paper-border p-2">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {items.map((d, idx) => {
                  const isActive = idx === activeIndex;
                  const hasIssues = d.missingFields.length > 0;
                  return (
                    <button
                      key={d.draftId}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                        isActive
                          ? 'bg-on-paper text-paper'
                          : 'bg-paper-elevated text-on-paper-muted hover:text-on-paper'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          hasIssues ? 'bg-amber-accent' : 'bg-emerald-confirm'
                        }`}
                      />
                      <span>
                        {idx + 1}. {d.supplierName || `Parchee ${idx + 1}`}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  disabled={activeIndex === 0}
                  onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                  aria-label="Previous Parchee"
                  className="h-7 w-7 rounded-lg bg-paper-elevated border border-paper-border flex items-center justify-center text-on-paper disabled:opacity-35"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={activeIndex >= items.length - 1}
                  onClick={() => setActiveIndex((i) => Math.min(items.length - 1, i + 1))}
                  aria-label="Next Parchee"
                  className="h-7 w-7 rounded-lg bg-paper-elevated border border-paper-border flex items-center justify-center text-on-paper disabled:opacity-35"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {items.map((item, idx) => {
            if (idx !== activeIndex) return null;
            const isEditing = editingIndex === idx;
            const amountNum = Number(item.amountPromised);
            const hasAmount =
              item.amountPromised.trim() !== '' && Number.isFinite(amountNum) && amountNum > 0;
            const headline = hasAmount
              ? `${formatINR(amountNum)} ${t.dueLabel} — ${item.supplierName || 'Supplier'}`
              : `${item.quantity || 'Adjustment'} — ${item.supplierName || 'Supplier'}`;

            return (
              <div key={item.draftId} className="space-y-4">
                <header className="space-y-1.5">
                  <h2 className="font-headline text-2xl sm:text-[30px] sm:leading-[36px] font-bold text-on-paper tabular-nums text-balance">
                    {headline}
                  </h2>
                  <p className="text-[15px] leading-[22px] text-on-paper-muted text-pretty">
                    {item.productOrIssue || 'Product / issue needs confirmation'} —{' '}
                    {item.salespersonName ? `${item.salespersonName} · ` : ''}
                    {item.commitmentText || 'Confirmation needed'}
                  </p>
                </header>

                <div className="px-3.5 py-3 rounded-xl bg-paper border border-paper-border flex items-start gap-2.5">
                  <Mic className="h-4 w-4 text-paper-accent mt-0.5 shrink-0" />
                  <p className="text-xs sm:text-sm text-on-paper-muted text-pretty">
                    {t.heardLabel}: “{item.sourceTranscript}”
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-paper border border-paper-border">
                  <div>
                    <span className="block text-[11px] font-semibold text-on-paper-muted">
                      {t.distributorLabel}
                    </span>
                    <span className="block text-sm sm:text-base font-semibold text-on-paper mt-0.5">
                      {item.supplierName || 'Needs confirmation'}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] font-semibold text-on-paper-muted">
                      {t.settlementLabel}
                    </span>
                    <span className="block text-sm sm:text-base font-semibold text-paper-accent mt-0.5">
                      {item.expectedSettlement || 'Next order'}
                    </span>
                  </div>
                </div>

                {item.missingFields.length > 0 && (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                        <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                        <span>Requires Confirmation (Not Guessed)</span>
                      </div>
                      <button
                        type="button"
                        disabled={isFixingTranscribing}
                        onClick={() => {
                          if (isFixingByVoice) {
                            stopFixListening();
                          } else {
                            resetFixTranscript();
                            startFixListening();
                          }
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold transition ${
                          isFixingByVoice
                            ? 'bg-action-orange text-white animate-pulse'
                            : 'bg-paper-accent text-on-paper-accent hover:opacity-95'
                        }`}
                      >
                        {isFixingTranscribing ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : isFixingByVoice ? (
                          <Square className="h-3 w-3 fill-white" />
                        ) : (
                          <Mic className="h-3 w-3" />
                        )}
                        <span>
                          {isFixingTranscribing
                            ? 'Applying…'
                            : isFixingByVoice
                              ? 'Stop Mic'
                              : 'Tap Mic to Fill by Voice'}
                        </span>
                      </button>
                    </div>
                    <ul className="list-disc list-inside text-xs text-amber-800 space-y-0.5">
                      {item.missingFields.map((field) => (
                        <li key={field}>{MISSING_LABELS[field]}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {item.photoDataUrl && (
                  <div className="flex items-center gap-3">
                    <img
                      src={item.photoDataUrl}
                      alt="Proof preview"
                      className="h-14 w-14 rounded-xl object-cover border border-paper-border"
                    />
                    <span className="text-xs font-semibold text-on-paper-muted">
                      {t.photoReady}
                    </span>
                  </div>
                )}

                {isEditing && (
                  <div className="pt-3 border-t border-paper-border grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-on-paper-muted mb-1">
                        Supplier Name *
                      </label>
                      <input
                        list="saathi-suppliers-list"
                        value={item.supplierName}
                        onChange={(e) => {
                          const match = suppliers.find(
                            (s) => s.name.toLowerCase() === e.target.value.trim().toLowerCase()
                          );
                          updateDraft(idx, {
                            supplierName: e.target.value,
                            supplierId: match?.id,
                            salespersonName: item.salespersonName || match?.contactName || '',
                          });
                        }}
                        placeholder="e.g. Sharma Distributor"
                        className="w-full rounded-xl border border-paper-border bg-paper px-3 py-2 text-sm text-on-paper focus:border-on-paper focus:outline-none"
                      />
                      <datalist id="saathi-suppliers-list">
                        {suppliers.map((s) => (
                          <option key={s.id} value={s.name} />
                        ))}
                      </datalist>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-on-paper-muted mb-1">
                        Salesperson / Contact
                      </label>
                      <input
                        value={item.salespersonName}
                        onChange={(e) => updateDraft(idx, { salespersonName: e.target.value })}
                        placeholder="e.g. Ramesh"
                        className="w-full rounded-xl border border-paper-border bg-paper px-3 py-2 text-sm text-on-paper focus:border-on-paper focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-on-paper-muted mb-1">
                        Product or Issue *
                      </label>
                      <input
                        value={item.productOrIssue}
                        onChange={(e) => updateDraft(idx, { productOrIssue: e.target.value })}
                        placeholder="e.g. 2 Parle-G cartons damaged"
                        className="w-full rounded-xl border border-paper-border bg-paper px-3 py-2 text-sm text-on-paper focus:border-on-paper focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-on-paper-muted mb-1">
                        Quantity
                      </label>
                      <input
                        value={item.quantity}
                        onChange={(e) => updateDraft(idx, { quantity: e.target.value })}
                        placeholder="e.g. 2 cartons"
                        className="w-full rounded-xl border border-paper-border bg-paper px-3 py-2 text-sm text-on-paper focus:border-on-paper focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-on-paper-muted mb-1">
                        Amount / Est. Value (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={item.amountPromised}
                        onChange={(e) => updateDraft(idx, { amountPromised: e.target.value })}
                        placeholder="Leave blank if free stock"
                        className="w-full rounded-xl border border-paper-border bg-paper px-3 py-2 text-sm text-on-paper focus:border-on-paper focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-on-paper-muted mb-1">
                        Promised Adjustment *
                      </label>
                      <input
                        value={item.commitmentText}
                        onChange={(e) => updateDraft(idx, { commitmentText: e.target.value })}
                        placeholder="e.g. Adjust ₹850 in next order"
                        className="w-full rounded-xl border border-paper-border bg-paper px-3 py-2 text-sm text-on-paper focus:border-on-paper focus:outline-none"
                      />
                    </div>

                    <div className="relative">
                      <label className="block text-xs font-semibold text-on-paper-muted mb-1">
                        Expected Settlement
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          value={item.expectedSettlement}
                          onChange={(e) => updateDraft(idx, { expectedSettlement: e.target.value })}
                          placeholder="e.g. Next order"
                          className="w-full rounded-xl border border-paper-border bg-paper px-3 py-2 text-sm text-on-paper focus:border-on-paper focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setCalendarIndex(calendarIndex === idx ? null : idx)}
                          aria-label="Pick settlement date"
                          className="h-[38px] w-[38px] shrink-0 rounded-xl border border-paper-border bg-paper flex items-center justify-center text-on-paper hover:border-on-paper"
                        >
                          <Calendar className="h-4 w-4" />
                        </button>
                      </div>
                      {calendarIndex === idx && (
                        <div className="absolute left-0 bottom-11 z-30">
                          <DueDateCalendar
                            onSelectDate={(dateKey) => {
                              const formatted = new Date(`${dateKey}T00:00:00`).toLocaleDateString(
                                'en-IN',
                                { day: 'numeric', month: 'short' }
                              );
                              updateDraft(idx, { expectedSettlement: `By ${formatted}` });
                              setCalendarIndex(null);
                            }}
                          />
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-on-paper-muted mb-1">
                        Category
                      </label>
                      <select
                        value={item.type}
                        onChange={(e) =>
                          updateDraft(idx, { type: e.target.value as CommitmentType })
                        }
                        className="w-full rounded-xl border border-paper-border bg-paper px-3 py-2 text-sm text-on-paper focus:border-on-paper focus:outline-none"
                      >
                        {COMMITMENT_TYPES.map((ct) => (
                          <option key={ct.value} value={ct.value}>
                            {ct.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          <footer className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center justify-center min-h-11 px-4 rounded-xl bg-paper text-on-paper-muted border border-paper-border hover:text-on-paper text-sm font-semibold"
            >
              {t.cancel}
            </button>

            <button
              type="button"
              onClick={() => setEditingIndex(editingIndex === activeIndex ? null : activeIndex)}
              className="inline-flex items-center justify-center min-h-11 px-4 rounded-xl bg-paper text-on-paper border border-paper-border hover:border-on-paper text-sm font-semibold"
            >
              {editingIndex === activeIndex ? t.preview : t.edit}
            </button>

            <button
              type="button"
              disabled={!canSave}
              onClick={() => onConfirm(items)}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 min-h-11 px-5 rounded-xl bg-emerald-confirm text-white text-sm font-semibold hover:opacity-95 active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed transition"
            >
              <CheckCircle2 className="h-4 w-4" />
              {items.length > 1 ? `Confirm & Save All (${items.length})` : t.confirmSave}
            </button>
          </footer>
        </div>
      </section>
    </div>
  );
}
