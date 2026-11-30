import { Commitment, CommitmentDraft } from '../types';

export function normalizeIndianPhone(rawPhone?: string): string | null {
  if (!rawPhone) return null;
  const digits = rawPhone.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return digits;
  if (digits.length >= 10 && digits.length <= 15) return digits;
  return null;
}

function greetingName(salesperson?: string, supplierName?: string): string {
  const cleanSalesperson = salesperson?.trim();
  if (
    cleanSalesperson &&
    cleanSalesperson.toLowerCase() !== 'sales representative' &&
    cleanSalesperson.toLowerCase() !== 'salesman'
  ) {
    return /\b(bhai|ji|sir)\b/i.test(cleanSalesperson)
      ? cleanSalesperson
      : `${cleanSalesperson} bhai`;
  }
  return supplierName?.trim() ? `${supplierName.trim()} team` : 'Bhaiya';
}

export function buildWhatsappConfirmationMessage(
  item: Pick<
    Commitment | CommitmentDraft,
    | 'supplierName'
    | 'salespersonName'
    | 'productOrIssue'
    | 'quantity'
    | 'amountPromised'
    | 'commitmentText'
    | 'expectedSettlement'
    | 'type'
  >
): string {
  const greeting = greetingName(item.salespersonName, item.supplierName);
  const amountStr =
    item.amountPromised !== undefined && item.amountPromised !== ''
      ? `₹${Number(item.amountPromised)}`
      : '';
  const when = (item.expectedSettlement || 'next order').toLowerCase();

  if (item.type === 'damage_adjustment' && amountStr) {
    const issuePart = item.productOrIssue || item.quantity || 'goods';
    const normalizedIssue = issuePart.toLowerCase().includes('damaged')
      ? issuePart.replace(/damaged/i, 'damaged mile')
      : `${issuePart} damaged mile`;
    return `${greeting}, aaj ki delivery mein ${normalizedIssue}. As discussed, please adjust ${amountStr} in the ${when}. Sharing this message for confirmation.`;
  }

  if (item.type === 'shortage_credit' && amountStr) {
    const issuePart = item.productOrIssue || item.quantity || 'items';
    const normalizedIssue = issuePart.toLowerCase().includes('short')
      ? issuePart.replace(/short/i, 'kam aaye hain')
      : `${issuePart} kam aaye hain`;
    return `${greeting}, aaj ki delivery mein ${normalizedIssue}. As discussed, please adjust ${amountStr} in the ${when}. Sharing this message for confirmation.`;
  }

  if (item.type === 'free_scheme') {
    const qty = item.quantity || item.productOrIssue || 'free stock';
    return `${greeting}, aaj ke order par as discussed ${qty} ${when} mein bhejna hai. Sharing this message for confirmation.`;
  }

  const detail = item.productOrIssue || item.quantity || 'order adjustment';
  const promise = item.commitmentText || (amountStr ? `adjust ${amountStr} in ${when}` : `adjust in ${when}`);
  return `${greeting}, aaj ke order mein ${detail} ke liye as discussed: ${promise}. Sharing this message for confirmation.`;
}

export function buildWhatsappReminderMessage(commitment: Commitment): string {
  const greeting = greetingName(commitment.salespersonName, commitment.supplierName);
  const valuePart = commitment.amountPromised
    ? `₹${commitment.amountPromised}`
    : commitment.quantity || commitment.commitmentText;
  const when = (commitment.expectedSettlement || 'next order').toLowerCase();
  return `${greeting}, gentle reminder — ${commitment.supplierName} ka ${valuePart} (${commitment.productOrIssue}) ${when} mein adjust hona pending hai. Please bill mein adjust kar dijiyega.`;
}

export function buildWhatsAppUrl(message: string, phone?: string): string {
  const normalized = normalizeIndianPhone(phone);
  const encoded = encodeURIComponent(message);
  return normalized
    ? `https://wa.me/${normalized}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}
