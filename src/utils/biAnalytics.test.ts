import { describe, expect, it } from 'vitest';
import { DEMO_COMMITMENTS, DEMO_SUPPLIERS } from '../data/demoData';
import { computeShopBiSummary } from './biAnalytics';

describe('biAnalytics', () => {
  it('computes recovery rate, leakage breakdown, top risk, slowest, and most reliable supplier', () => {
    const pending = DEMO_COMMITMENTS.filter((c) => c.status === 'pending');
    const settled = DEMO_COMMITMENTS.filter((c) => c.status === 'settled');
    const summary = computeShopBiSummary(DEMO_SUPPLIERS, pending, settled);

    // 350 / (420 + 350) = 45%
    expect(summary.recoveryRatePct).toBe(45);
    expect(summary.leakage.topCategoryLabel).toBe('Damaged Stock');
    expect(summary.topRiskSupplier?.supplierName).toBe('Sharma Distributor');
    expect(summary.slowestSupplier?.supplierName).toBe('Sharma Distributor');
    expect(summary.mostReliableSupplier?.supplierName).toBe('Balaji Distributors');
    expect(summary.mostReliableSupplier?.health).toBe('Strong');
  });
});
