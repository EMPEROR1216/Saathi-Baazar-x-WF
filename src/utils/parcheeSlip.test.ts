import { describe, expect, it } from 'vitest';
import { Commitment } from '../types';
import { buildParcheeSlipFilename, getParcheeSlipData } from './parcheeSlip';

function makeCommitment(overrides: Partial<Commitment> = {}): Commitment {
  return {
    id: 'c1',
    supplierName: 'Sharma Agencies',
    productOrIssue: '2 damaged oil tins',
    commitmentText: 'Will deduct ₹600 on next bill',
    expectedSettlement: 'Next Bill',
    amountPromised: 600,
    type: 'damage_adjustment',
    dateRecorded: '2026-12-06T10:00:00.000Z',
    status: 'pending',
    ...overrides,
  };
}

describe('parcheeSlip helpers', () => {
  it('builds a clean PNG filename from supplier and date', () => {
    const filename = buildParcheeSlipFilename(makeCommitment());
    expect(filename).toBe('saathi-parchee-sharma-agencies-2026-12-06.png');
  });

  it('formats pending monetary slip data accurately', () => {
    const data = getParcheeSlipData(makeCommitment({ salespersonName: 'Ramesh' }));
    expect(data.statusLabel).toBe('PENDING');
    expect(data.amountHighlight).toContain('600');
    expect(data.rows.some((r) => r.label === 'Salesperson' && r.value === 'Ramesh')).toBe(true);
  });

  it('falls back to quantity highlight for free-scheme commitments', () => {
    const data = getParcheeSlipData(
      makeCommitment({
        amountPromised: undefined,
        quantity: '2 free jars',
        status: 'settled',
      })
    );
    expect(data.statusLabel).toBe('SETTLED');
    expect(data.amountHighlight).toBe('2 free jars');
  });
});
