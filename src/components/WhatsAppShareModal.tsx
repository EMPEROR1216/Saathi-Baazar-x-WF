import { Check, Copy, ExternalLink, MessageCircle, Phone, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { TranslationStrings } from '../i18n/translations';
import { Commitment, Supplier } from '../types';
import {
  buildWhatsappConfirmationMessage,
  buildWhatsappReminderMessage,
  buildWhatsAppUrl,
  normalizeIndianPhone,
} from '../utils/whatsapp';
import { ParcheeStepper } from './ParcheeStepper';

interface WhatsAppShareModalProps {
  t: TranslationStrings;
  commitment: Commitment | null;
  supplier?: Supplier;
  mode: 'confirm' | 'reminder';
  onClose: () => void;
  onSavePhone?: (supplierId: string, phone: string) => void;
  onSent?: (commitmentId: string) => void;
}

export function WhatsAppShareModal({
  t,
  commitment,
  supplier,
  mode,
  onClose,
  onSavePhone,
  onSent,
}: WhatsAppShareModalProps) {
  const [message, setMessage] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!commitment) return;
    setMessage(
      mode === 'reminder'
        ? buildWhatsappReminderMessage(commitment)
        : buildWhatsappConfirmationMessage(commitment)
    );
    setPhoneInput(supplier?.phone || '');
    setCopied(false);
  }, [commitment, supplier?.phone, mode]);

  if (!commitment) return null;

  const activePhone = phoneInput.trim() || supplier?.phone || '';
  const normalizedPhone = normalizeIndianPhone(activePhone);
  const waUrl = buildWhatsAppUrl(message, activePhone);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored silently if blocked.
    }
  };

  const handleSendClick = () => {
    if (
      supplier?.id &&
      phoneInput.trim() &&
      phoneInput.trim() !== (supplier.phone || '') &&
      onSavePhone
    ) {
      onSavePhone(supplier.id, phoneInput.trim());
    }
    if (onSent) onSent(commitment.id);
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
                {mode === 'reminder' ? t.remindWhatsapp : t.newParchee}
              </p>
              <h2 className="font-headline text-base font-bold text-on-paper">
                WhatsApp · {commitment.supplierName}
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
          <div className="rounded-xl bg-paper-elevated border border-paper-border p-4 space-y-2">
            <div className="flex items-center justify-between">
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
                  Optional — enter or pick in WhatsApp
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <input
                id="wa-phone-input"
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="e.g. 9876543210 (10-digit mobile)"
                className="flex-1 rounded-xl border border-paper-border bg-paper px-3.5 py-2.5 text-sm text-on-paper focus:border-on-paper focus:outline-none"
              />
              {supplier?.id &&
                phoneInput.trim() &&
                phoneInput.trim() !== (supplier.phone || '') &&
                onSavePhone && (
                  <button
                    type="button"
                    onClick={() => onSavePhone(supplier.id, phoneInput.trim())}
                    className="rounded-xl bg-on-paper px-3.5 py-2 text-xs font-semibold text-paper hover:opacity-90"
                  >
                    Save
                  </button>
                )}
            </div>
          </div>

          <div>
            <label
              htmlFor="wa-message-box"
              className="block text-xs font-semibold uppercase tracking-wide text-on-paper-muted mb-1.5"
            >
              Relationship-Safe Message (Editable)
            </label>
            <textarea
              id="wa-message-box"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-xl border border-paper-border bg-paper-elevated/60 px-4 py-3 text-sm text-on-paper leading-relaxed focus:border-on-paper focus:outline-none"
            />
          </div>

          <p className="text-[11px] text-on-paper-muted break-all bg-paper-elevated border border-paper-border rounded-xl px-3 py-2">
            Link: {waUrl}
          </p>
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
            {t.whatsappSendBtn}
            <ExternalLink className="h-3.5 w-3.5 opacity-80" />
          </a>
        </div>
      </div>
    </div>
  );
}
