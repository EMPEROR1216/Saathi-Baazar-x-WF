import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  Image as ImageIcon,
  MessageCircle,
  Mic,
  Phone,
  Share2,
  Square,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { TranslationStrings } from '../i18n/translations';
import { Commitment, Supplier } from '../types';
import {
  buildParcheeSlipFilename,
  dataUrlToPngFile,
  renderParcheeSlipDataUrl,
} from '../utils/parcheeSlip';
import {
  detectSpokenLanguage,
  getPersistedSpokenLang,
  SpokenLangCode,
} from '../utils/spokenLanguages';
import {
  buildWhatsappConfirmationMessage,
  buildWhatsappReminderMessage,
  buildWhatsAppUrl,
  normalizeIndianPhone,
} from '../utils/whatsapp';
import { ParcheeStepper } from './ParcheeStepper';

interface WhatsAppShareModalProps {
  t: TranslationStrings;
  commitments: Commitment[];
  suppliers: Supplier[];
  mode: 'confirm' | 'reminder';
  onClose: () => void;
  onSavePhone?: (supplierId: string, phone: string) => void;
  onSent?: (commitmentId: string) => void;
}

export function WhatsAppShareModal({
  t,
  commitments,
  suppliers,
  mode,
  onClose,
  onSavePhone,
  onSent,
}: WhatsAppShareModalProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [sentIds, setSentIds] = useState<string[]>([]);
  const [msgLang, setMsgLang] = useState<SpokenLangCode>(() => getPersistedSpokenLang('en-IN'));
  const [message, setMessage] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [slipDataUrl, setSlipDataUrl] = useState<string | null>(null);
  const [slipShared, setSlipShared] = useState(false);
  const [batchSharing, setBatchSharing] = useState(false);

  const {
    isListening: isListeningPhone,
    transcript: phoneTranscript,
    startListening: startPhoneListening,
    stopListening: stopPhoneListening,
    resetTranscript: resetPhoneTranscript,
  } = useSpeechRecognition('en-IN');

  useEffect(() => {
    const digits = phoneTranscript.replace(/\D/g, '');
    if (digits.length >= 6) {
      setPhoneInput(digits.slice(-10));
    }
  }, [phoneTranscript]);

  const commitmentsKey = commitments.map((c) => c.id).join('|');

  useEffect(() => {
    setActiveIndex(0);
    setSentIds([]);
  }, [commitmentsKey]);

  const activeCommitment = commitments[activeIndex] ?? commitments[0] ?? null;
  const activeSupplier = activeCommitment
    ? suppliers.find(
        (s) =>
          s.id === activeCommitment.supplierId ||
          s.name.toLowerCase() === activeCommitment.supplierName.toLowerCase()
      )
    : undefined;

  useEffect(() => {
    if (!activeCommitment) return;
    const detected = detectSpokenLanguage(
      activeCommitment.sourceTranscript || '',
      getPersistedSpokenLang('en-IN')
    );
    setMsgLang(detected);
    setMessage(
      mode === 'reminder'
        ? buildWhatsappReminderMessage(activeCommitment, detected)
        : buildWhatsappConfirmationMessage(activeCommitment, detected)
    );
    setPhoneInput(activeSupplier?.phone || '');
    setCopied(false);
    setSlipShared(false);
    setSlipDataUrl(null);

    let cancelled = false;
    renderParcheeSlipDataUrl(activeCommitment)
      .then((url) => {
        if (!cancelled) setSlipDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setSlipDataUrl(null);
      });

    return () => {
      cancelled = true;
    };
  }, [activeCommitment, activeSupplier?.phone, mode]);

  if (!activeCommitment) return null;

  const activePhone = phoneInput.trim() || activeSupplier?.phone || '';
  const normalizedPhone = normalizeIndianPhone(activePhone);
  const waUrl = buildWhatsAppUrl(message, activePhone);

  const advanceToNextUnsent = (justSentId: string) => {
    const nextSent = sentIds.includes(justSentId) ? sentIds : [...sentIds, justSentId];
    setSentIds(nextSent);
    const nextIdx = commitments.findIndex(
      (c, idx) => idx > activeIndex && !nextSent.includes(c.id)
    );
    if (nextIdx >= 0) {
      setActiveIndex(nextIdx);
    } else {
      const anyUnsent = commitments.findIndex((c) => !nextSent.includes(c.id));
      if (anyUnsent >= 0) setActiveIndex(anyUnsent);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored silently if blocked.
    }
  };

  const handleDownloadSlip = () => {
    if (!slipDataUrl || !activeCommitment) return;
    const link = document.createElement('a');
    link.href = slipDataUrl;
    link.download = buildParcheeSlipFilename(activeCommitment);
    link.click();
  };

  const handleShareSlip = async () => {
    if (!slipDataUrl || !activeCommitment) return;
    const filename = buildParcheeSlipFilename(activeCommitment);
    try {
      const file = await dataUrlToPngFile(slipDataUrl, filename);
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `Saathi Parchee · ${activeCommitment.supplierName}`,
          text: message,
          files: [file],
        });
        setSlipShared(true);
        if (onSent) onSent(activeCommitment.id);
        advanceToNextUnsent(activeCommitment.id);
        return;
      }
    } catch {
      // Fall back to direct PNG download if Web Share is cancelled or unsupported.
    }
    handleDownloadSlip();
  };

  const handleShareOrDownloadAllSlips = async () => {
    if (commitments.length <= 1 || batchSharing) return;
    setBatchSharing(true);
    try {
      const entries = await Promise.all(
        commitments.map(async (c) => {
          const dataUrl = await renderParcheeSlipDataUrl(c);
          const filename = buildParcheeSlipFilename(c);
          const file = await dataUrlToPngFile(dataUrl, filename);
          return { dataUrl, filename, file };
        })
      );

      const files = entries.map((e) => e.file);
      if (navigator.canShare && navigator.canShare({ files })) {
        await navigator.share({
          title: `Saathi Parchee (${commitments.length} slips)`,
          text: commitments.map((c) => buildWhatsappConfirmationMessage(c)).join('\n\n'),
          files,
        });
        return;
      }

      for (const entry of entries) {
        const link = document.createElement('a');
        link.href = entry.dataUrl;
        link.download = entry.filename;
        link.click();
      }
    } catch {
      // Ignore user-cancelled share sheet.
    } finally {
      setBatchSharing(false);
    }
  };

  const handleSendClick = () => {
    if (
      activeSupplier?.id &&
      phoneInput.trim() &&
      phoneInput.trim() !== (activeSupplier.phone || '') &&
      onSavePhone
    ) {
      onSavePhone(activeSupplier.id, phoneInput.trim());
    }
    if (onSent) onSent(activeCommitment.id);
    advanceToNextUnsent(activeCommitment.id);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-on-paper/45 backdrop-blur-md p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="WhatsApp confirmation"
    >
      <div className="animate-apple-sheet w-full max-w-lg rounded-t-3xl sm:rounded-2xl bg-paper shadow-2xl border border-paper-border max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-paper-border bg-paper-elevated rounded-t-3xl sm:rounded-t-2xl">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-full bg-whatsapp-green text-white flex items-center justify-center">
              <MessageCircle className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-confirm">
                {commitments.length > 1
                  ? `${commitments.length} Parchees · ${sentIds.length}/${commitments.length} Sent`
                  : mode === 'reminder'
                    ? t.remindWhatsapp
                    : t.newParchee}
              </p>
              <h2 className="font-headline text-base font-bold text-on-paper">
                WhatsApp · {activeCommitment.supplierName}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-full flex items-center justify-center bg-paper border border-paper-border text-on-paper hover:border-on-paper"
            aria-label="Close WhatsApp modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ParcheeStepper activeStep={3} />

        <div className="p-5 space-y-4">
          {/* Batch Supplier Tabs when 2+ Parchees confirmed */}
          {commitments.length > 1 && (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-paper-elevated border border-paper-border p-2">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {commitments.map((c, idx) => {
                  const isActive = idx === activeIndex;
                  const isSent = sentIds.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                        isActive
                          ? 'bg-on-paper text-paper'
                          : 'bg-paper text-on-paper-muted hover:text-on-paper'
                      }`}
                    >
                      {isSent ? (
                        <Check className="h-3 w-3 text-emerald-confirm shrink-0" />
                      ) : (
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-accent shrink-0" />
                      )}
                      <span>
                        {idx + 1}. {c.supplierName}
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
                  aria-label="Previous supplier"
                  className="h-7 w-7 rounded-lg bg-paper border border-paper-border flex items-center justify-center text-on-paper disabled:opacity-35"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={activeIndex >= commitments.length - 1}
                  onClick={() => setActiveIndex((i) => Math.min(commitments.length - 1, i + 1))}
                  aria-label="Next supplier"
                  className="h-7 w-7 rounded-lg bg-paper border border-paper-border flex items-center justify-center text-on-paper disabled:opacity-35"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          <div className="rounded-xl bg-paper-elevated border border-paper-border p-4 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label
                htmlFor="wa-phone-input"
                className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-on-paper-muted"
              >
                <Phone className="h-3.5 w-3.5 text-paper-accent" />
                Supplier WhatsApp Number
              </label>
              {normalizedPhone ? (
                <span className="text-xs font-semibold text-emerald-confirm">
                  +{normalizedPhone} ready
                </span>
              ) : (
                <span className="text-xs font-semibold text-amber-700">
                  No number saved — enter 10-digit mobile &amp; Save
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <input
                id="wa-phone-input"
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="e.g. 9876543210 (or tap mic to speak digits)"
                className="flex-1 rounded-xl border border-paper-border bg-paper px-3.5 py-2.5 text-sm text-on-paper focus:border-on-paper focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (isListeningPhone) {
                    stopPhoneListening();
                  } else {
                    resetPhoneTranscript();
                    startPhoneListening();
                  }
                }}
                aria-label={isListeningPhone ? 'Stop speaking number' : 'Speak WhatsApp number'}
                title="Speak 10-digit WhatsApp number"
                className={`inline-flex items-center justify-center h-10 w-10 rounded-xl border transition ${
                  isListeningPhone
                    ? 'bg-action-orange text-white border-action-orange animate-pulse'
                    : 'bg-paper text-on-paper border-paper-border hover:border-on-paper'
                }`}
              >
                {isListeningPhone ? <Square className="h-4 w-4 fill-white" /> : <Mic className="h-4 w-4" />}
              </button>
              {activeSupplier?.id &&
                phoneInput.trim() &&
                phoneInput.trim() !== (activeSupplier.phone || '') &&
                onSavePhone && (
                  <button
                    type="button"
                    onClick={() => onSavePhone(activeSupplier.id, phoneInput.trim())}
                    className="rounded-xl bg-on-paper px-3.5 py-2 text-xs font-semibold text-paper hover:opacity-90"
                  >
                    Save
                  </button>
                )}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
              <label
                htmlFor="wa-message-box"
                className="block text-xs font-semibold uppercase tracking-wide text-on-paper-muted"
              >
                WhatsApp Message (Editable)
              </label>
              <div className="flex items-center gap-1">
                {(
                  [
                    { code: 'en-IN', label: 'EN' },
                    { code: 'hi-IN', label: 'हिन्दी' },
                    { code: 'mr-IN', label: 'मराठी' },
                    { code: 'kn-IN', label: 'ಕನ್ನಡ' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => {
                      setMsgLang(opt.code);
                      setMessage(
                        mode === 'reminder'
                          ? buildWhatsappReminderMessage(activeCommitment, opt.code)
                          : buildWhatsappConfirmationMessage(activeCommitment, opt.code)
                      );
                    }}
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold border transition-colors ${
                      msgLang === opt.code
                        ? 'bg-paper-accent text-on-paper-accent border-paper-accent'
                        : 'bg-paper text-on-paper-muted border-paper-border hover:text-on-paper'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              id="wa-message-box"
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-xl border border-paper-border bg-paper-elevated/60 px-4 py-3 text-sm text-on-paper leading-relaxed focus:border-on-paper focus:outline-none"
            />
          </div>

          {/* Shareable Visual Parchee Slip */}
          <div className="rounded-xl bg-paper-elevated border border-paper-border p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-on-paper-muted">
                <ImageIcon className="h-3.5 w-3.5 text-paper-accent" />
                <span>Visual Parchee Slip (PNG)</span>
              </div>
              <div className="flex items-center gap-2">
                {slipShared && (
                  <span className="text-[11px] font-bold text-emerald-confirm">Shared ✓</span>
                )}
                {commitments.length > 1 && (
                  <button
                    type="button"
                    disabled={batchSharing}
                    onClick={handleShareOrDownloadAllSlips}
                    className="text-[11px] font-bold text-paper-accent hover:underline disabled:opacity-50"
                  >
                    {batchSharing ? 'Preparing…' : `All ${commitments.length} Slips (PNG)`}
                  </button>
                )}
              </div>
            </div>

            {slipDataUrl ? (
              <div className="space-y-2.5">
                <img
                  src={slipDataUrl}
                  alt={`Visual Parchee slip for ${activeCommitment.supplierName}`}
                  className="w-full rounded-xl border border-paper-border shadow-sm object-contain bg-paper"
                />
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadSlip}
                    className="inline-flex items-center justify-center gap-1.5 min-h-10 px-3 rounded-xl border border-paper-border bg-paper text-xs font-bold text-on-paper hover:border-on-paper transition"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download PNG</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleShareSlip}
                    className="inline-flex items-center justify-center gap-1.5 min-h-10 px-3 rounded-xl bg-paper-accent text-on-paper-accent text-xs font-bold hover:opacity-95 transition"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span>Share Slip</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="h-24 rounded-xl bg-paper border border-paper-border flex items-center justify-center text-xs text-on-paper-muted">
                Generating Parchee slip…
              </div>
            )}
          </div>
        </div>

        <div className="sticky bottom-0 bg-paper-elevated border-t border-paper-border px-5 py-4 flex flex-col sm:flex-row gap-2.5 rounded-b-2xl">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-paper-border bg-paper text-sm font-semibold text-on-paper hover:border-on-paper"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-confirm" />
                {t.copied}
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                {t.copyMessage}
              </>
            )}
          </button>

          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleSendClick}
            className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-whatsapp-green text-white text-sm font-semibold hover:opacity-95 transition"
          >
            <MessageCircle className="h-4 w-4" />
            {commitments.length > 1
              ? `Send #${activeIndex + 1} (${activeCommitment.supplierName})`
              : t.whatsappSendBtn}
            <ExternalLink className="h-3.5 w-3.5 opacity-80" />
          </a>
        </div>
      </div>
    </div>
  );
}
