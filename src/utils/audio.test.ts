import { describe, expect, it } from 'vitest';
import { trimSilence } from './audio';

describe('trimSilence', () => {
  it('trims leading and trailing silence while keeping 0.2s padding around speech', () => {
    const sampleRate = 1000;
    const samples = new Float32Array(3000); // 3 seconds total
    // Put speech between 1.0s (1000) and 1.5s (1500)
    for (let i = 1000; i < 1500; i += 1) {
      samples[i] = 0.4;
    }

    const trimmed = trimSilence(samples, sampleRate, 0.015, 0.2);
    // Expected slice: 800..1700 -> length 900
    expect(trimmed.length).toBe(900);
    expect(trimmed[200]).toBeCloseTo(0.4, 2);
  });

  it('returns original buffer when audio is completely silent', () => {
    const silent = new Float32Array(1000);
    const result = trimSilence(silent, 1000);
    expect(result.length).toBe(1000);
  });
});
