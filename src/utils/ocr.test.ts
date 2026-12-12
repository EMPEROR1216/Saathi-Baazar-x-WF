import { describe, expect, it } from 'vitest';
import { cleanOcrText } from './ocr';

describe('ocr helpers', () => {
  it('cleans multi-line parchee OCR output for parser extraction', () => {
    const raw = `Sharma Dist - Ramesh\n1) 2 Parle G ctn dmg - 850/-\n2) 1 Fortune oil short - Rs. 350\nAdjust 1200/- next order`;
    const cleaned = cleanOcrText(raw);
    expect(cleaned).toContain('Sharma Dist - Ramesh');
    expect(cleaned).toContain('2 Parle G cartons damaged');
    expect(cleaned).toContain('850 rupees');
    expect(cleaned).toContain('₹350');
    expect(cleaned).toContain('1200 rupees');
  });
});
