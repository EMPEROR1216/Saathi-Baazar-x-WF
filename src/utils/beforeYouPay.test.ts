import { describe, expect, it } from 'vitest';
import { Commitment } from '../types';
import {
  calculateCarryForward,
  calculateNetPayable,
  getDueUrgency,
  groupPendingBySupplier,
} from './beforeYouPay';

function makeCommitment(overrides: Partial<Commitment>): Commitment {
  return {
    id: 'c1',
    supplierId: 's1',
    supplierName: 'Sharma Agencies',
    type: 'damage_adjustment',
    productOrIssue: '2 damaged oil tins',
    commitmentText: 'Will deduct 600 on next bill',
    expectedSettlement: 'Next Bill',
    amountPromised: 600,
    status: 'pending',
    dateRecorded: '2026-12-01T10:00:00.000Z',
    sourceTranscript: 'Sharma ji 600 deduct karenge',
    ...overrides,
  };
}

describe('beforeYouPay helpers', () => {
  it('groups pending commitments by supplier and prioritizes urgent/higher amounts', () => {
    const now = new Date('2026-12-06T12:00:00.000Z');
    const list: Commitment[] = [
      makeCommitment({ id: 'c1', supplierName: 'Gupta Traders', amountPromised: 300 }),
      makeCommitment({
        id: 'c2',
        supplierName: 'Sharma Agencies',
        amountPromised: 400,
        expectedSettlement: '2026-12-05',
      }),
      makeCommitment({
        id: 'c3',
        supplierName: 'sharma agencies',
        amountPromised: undefined,
        quantity: '2 jars',
        productOrIssue: 'Free Bournvita jars',
      }),
    ];

    const grouped = groupPendingBySupplier(list, now);
    expect(grouped).toHaveLength(2);
    expect(grouped[0].supplierName).toBe('Sharma Agencies');
    expect(grouped[0].totalDeductible).toBe(400);
    expect(grouped[0].hasOverdueOrDueToday).toBe(true);
    expect(grouped[0].freeItemNotes).toEqual(['2 jars (Free Bournvita jars)']);
    expect(grouped[1].supplierName).toBe('Gupta Traders');
  });

  it('classifies due urgency relative to today', () => {
    const now = new Date('2026-12-06T14:00:00');
    expect(getDueUrgency('2026-12-05T10:00:00', now)).toBe('overdue');
    expect(getDueUrgency('2026-12-06T09:00:00', now)).toBe('today');
    expect(getDueUrgency('2026-12-08T09:00:00', now)).toBe('upcoming');
    expect(getDueUrgency(undefined, now)).toBe('none');
  });

  it('calculates net payable floored at zero and carry-forward balance', () => {
    expect(calculateNetPayable(5000, 1250)).toBe(3750);
    expect(calculateNetPayable(800, 1250)).toBe(0);
    expect(calculateNetPayable(0, 500)).toBe(0);
    expect(calculateCarryForward(300, 850)).toBe(550);
    expect(calculateCarryForward(1000, 850)).toBe(0);
  });
});
