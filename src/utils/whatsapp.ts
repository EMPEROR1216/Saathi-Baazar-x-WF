import { Commitment, CommitmentDraft } from '../types';
import { detectSpokenLanguage, getPersistedSpokenLang, SpokenLangCode } from './spokenLanguages';

export function normalizeIndianPhone(rawPhone?: string): string | null {
  if (!rawPhone) return null;
  const digits = rawPhone.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return digits;
  if (digits.length >= 10 && digits.length <= 15) return digits;
  return null;
}

function getTimeGreeting(now: Date = new Date()): string {
  const h = now.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function greetingName(salesperson?: string, supplierName?: string): string {
  const cleanSalesperson = salesperson?.trim();
  if (
    cleanSalesperson &&
    cleanSalesperson.toLowerCase() !== 'sales representative' &&
    cleanSalesperson.toLowerCase() !== 'salesman'
  ) {
    return /\b(bhai|ji|sir|bhau)\b/i.test(cleanSalesperson)
      ? cleanSalesperson
      : `${cleanSalesperson} ji`;
  }
  return supplierName?.trim() ? `${supplierName.trim()} ji` : 'ji';
}

export type WhatsAppMessageInput = Pick<
  Commitment | CommitmentDraft,
  | 'supplierName'
  | 'salespersonName'
  | 'productOrIssue'
  | 'quantity'
  | 'amountPromised'
  | 'commitmentText'
  | 'expectedSettlement'
  | 'type'
> & { sourceTranscript?: string };

export function buildWhatsappConfirmationMessage(
  item: WhatsAppMessageInput,
  explicitLang?: SpokenLangCode
): string {
  const lang =
    explicitLang ??
    detectSpokenLanguage(item.sourceTranscript || '', getPersistedSpokenLang('en-IN'));
  const name = greetingName(item.salespersonName, item.supplierName);
  const amountStr =
    item.amountPromised !== undefined && item.amountPromised !== ''
      ? `₹${Number(item.amountPromised)}`
      : '';
  const when = (item.expectedSettlement || 'next order').toLowerCase();
  const detail = item.productOrIssue || item.quantity || 'order adjustment';

  if (lang === 'mr-IN') {
    const val = amountStr || item.quantity || item.commitmentText || 'अॅडजस्टमेंट';
    return `नमस्कार ${name}, आजच्या मालातील ${detail} (${val}) पुढच्या ऑर्डरमध्ये अॅडजस्ट करावेत ही विनंती. धन्यवाद!`;
  }

  if (lang === 'hi-IN' || lang === 'mwr-IN') {
    const val = amountStr || item.quantity || item.commitmentText || 'एडजस्टमेंट';
    return `नमस्ते ${name}, आज के माल में ${detail} (${val}) अगले ऑर्डर में एडजस्ट कर दीजिएगा। धन्यवाद!`;
  }

  if (lang === 'kn-IN') {
    const val = amountStr || item.quantity || item.commitmentText || 'ಅಡ್ಜಸ್ಟ್‌ಮೆಂಟ್';
    return `ನಮಸ್ಕಾರ ${name}, ಇಂದಿನ ಸರಕಿನ ${detail} (${val}) ಮುಂದಿನ ಆರ್ಡರ್‌ನಲ್ಲಿ ಅಡ್ಜಸ್ಟ್ ಮಾಡಿ. ಧನ್ಯವಾದಗಳು!`;
  }

  if (lang === 'ta-IN') {
    const val = amountStr || item.quantity || item.commitmentText || '';
    return `வணக்கம் ${name}, இன்றைய ஆர்டரில் ${detail}${val ? ` (${val})` : ''} அடுத்த ஆர்டரில் சரிசெய்யவும். நன்றி!`;
  }

  if (lang === 'te-IN') {
    const val = amountStr || item.quantity || item.commitmentText || '';
    return `నమస్కారం ${name}, ఈరోజు ఆర్డర్‌లో ${detail}${val ? ` (${val})` : ''} తర్వాతి ఆర్డర్‌లో అడ్జస్ట్ చేయండి. ధన్యవాదాలు!`;
  }

  if (lang === 'gu-IN') {
    const val = amountStr || item.quantity || item.commitmentText || '';
    return `નમસ્તે ${name}, આજના માલમાં ${detail}${val ? ` (${val})` : ''} આવતા ઓર્ડરમાં એડજસ્ટ કરશો. આભાર!`;
  }

  const timeGreeting = getTimeGreeting();

  if (item.type === 'damage_adjustment' && amountStr) {
    return `${timeGreeting} ${name}, quick note: ${detail} (${amountStr}) to be adjusted in the ${when}. Thank you, looking forward to continuing our business together!`;
  }

  if (item.type === 'shortage_credit' && amountStr) {
    return `${timeGreeting} ${name}, quick note: ${detail} was short in today's delivery (${amountStr}), to be adjusted in the ${when}. Thank you, looking forward to continuing our business together!`;
  }

  if (item.type === 'free_scheme') {
    const qty = item.quantity || item.productOrIssue || 'free stock';
    return `${timeGreeting} ${name}, quick note: please include ${qty} with the ${when}. Thank you, looking forward to continuing our business together!`;
  }

  const promise =
    item.commitmentText || (amountStr ? `adjust ${amountStr} in ${when}` : `adjust in ${when}`);
  return `${timeGreeting} ${name}, quick note for ${detail}: ${promise.toLowerCase()}. Thank you, looking forward to continuing our business together!`;
}

export function buildWhatsappReminderMessage(
  commitment: Commitment,
  explicitLang?: SpokenLangCode
): string {
  const lang =
    explicitLang ??
    detectSpokenLanguage(commitment.sourceTranscript || '', getPersistedSpokenLang('en-IN'));
  const name = greetingName(commitment.salespersonName, commitment.supplierName);
  const timeGreeting = getTimeGreeting();
  const valuePart = commitment.amountPromised
    ? `₹${commitment.amountPromised}`
    : commitment.quantity || commitment.commitmentText;

  if (lang === 'mr-IN') {
    return `${timeGreeting} ${name}, कृपया आजच्या बिलात ${commitment.productOrIssue} चे ${valuePart} वजा करावेत. धन्यवाद, आपले सहकार्य असेच राहो!`;
  }
  if (lang === 'hi-IN' || lang === 'mwr-IN') {
    return `${timeGreeting} ${name}, कृपया आज के बिल में ${valuePart} (${commitment.productOrIssue}) एडजस्ट कर दीजिएगा। धन्यवाद, उम्मीद है हमारा साथ ऐसे ही बना रहेगा!`;
  }
  if (lang === 'kn-IN') {
    return `${timeGreeting} ${name}, ದಯವಿಟ್ಟು ಇಂದಿನ ಬಿಲ್‌ನಲ್ಲಿ ${valuePart} (${commitment.productOrIssue}) ಅಡ್ಜಸ್ಟ್ ಮಾಡಿ. ಧನ್ಯವಾದಗಳು!`;
  }

  return `${timeGreeting} ${name}, gentle reminder to adjust ${valuePart} (${commitment.productOrIssue}) in today's bill. Thank you, looking forward to continuing our business together!`;
}

export function buildWhatsAppUrl(message: string, rawPhone?: string): string {
  const phone = normalizeIndianPhone(rawPhone);
  const encodedText = encodeURIComponent(message);
  if (phone) {
    return `https://wa.me/${phone}?text=${encodedText}`;
  }
  return `https://wa.me/?text=${encodedText}`;
}
