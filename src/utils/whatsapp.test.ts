import { describe, expect, it } from 'vitest';
import {
  buildWhatsappConfirmationMessage,
  buildWhatsAppUrl,
  normalizeIndianPhone,
} from './whatsapp';

describe('whatsapp utilities', () => {
  it('normalizes 10-digit Indian phone numbers with 91 prefix', () => {
    expect(normalizeIndianPhone('98765 43210')).toBe('919876543210');
    expect(normalizeIndianPhone('+91 98111-22334')).toBe('919811122334');
    expect(normalizeIndianPhone('')).toBeNull();
  });

  it('generates polite confirmation message and valid wa.me URL', () => {
    const msg = buildWhatsappConfirmationMessage({
      supplierName: 'Sharma Distributor',
      salespersonName: 'Ramesh',
      productOrIssue: '2 Parle-G cartons damaged',
      quantity: '2 cartons',
      amountPromised: 850,
      commitmentText: 'Adjust ₹850 in the next order',
      expectedSettlement: 'Next order',
      type: 'damage_adjustment',
    });

    expect(msg).toContain('Ramesh bhai');
    expect(msg).toContain('₹850');
    expect(msg).toContain('Sharing this message for confirmation.');

    const withPhone = buildWhatsAppUrl(msg, '9876543210');
    expect(withPhone.startsWith('https://wa.me/919876543210?text=')).toBe(true);

    const withoutPhone = buildWhatsAppUrl(msg, '');
    expect(withoutPhone.startsWith('https://wa.me/?text=')).toBe(true);
  });
});
