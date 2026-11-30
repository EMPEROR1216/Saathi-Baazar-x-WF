import { describe, expect, it } from 'vitest';
import { DEMO_SCENARIOS, DEMO_SUPPLIERS } from '../data/demoData';
import { parseTranscriptToDrafts } from './parser';

describe('parseTranscriptToDrafts', () => {
  it('parses Demo Scenario 1 — Damaged delivery', () => {
    const drafts = parseTranscriptToDrafts(DEMO_SCENARIOS[0].transcript, DEMO_SUPPLIERS);
    expect(drafts).toHaveLength(1);
    const d = drafts[0];
    expect(d.supplierName).toBe('Sharma Distributor');
    expect(d.salespersonName).toBe('Ramesh');
    expect(d.amountPromised).toBe('850');
    expect(d.quantity).toBe('2 cartons');
    expect(d.productOrIssue.toLowerCase()).toContain('parle-g');
    expect(d.expectedSettlement).toBe('Next order');
    expect(d.type).toBe('damage_adjustment');
    expect(d.missingFields).toEqual([]);
  });

  it('parses Demo Scenario 2 — Verbal scheme', () => {
    const drafts = parseTranscriptToDrafts(DEMO_SCENARIOS[1].transcript, DEMO_SUPPLIERS);
    expect(drafts).toHaveLength(1);
    const d = drafts[0];
    expect(d.supplierName).toBe('Gupta Wholesale');
    expect(d.type).toBe('free_scheme');
    expect(d.quantity).toBe('2 cartons free');
    expect(d.expectedSettlement).toBe('Next delivery');
    expect(d.missingFields).toEqual([]);
  });

  it('parses Demo Scenario 3 — Shortage', () => {
    const drafts = parseTranscriptToDrafts(DEMO_SCENARIOS[2].transcript, DEMO_SUPPLIERS);
    expect(drafts).toHaveLength(1);
    const d = drafts[0];
    expect(d.supplierName).toBe('Balaji Distributors');
    expect(d.salespersonName).toBe('Suresh');
    expect(d.amountPromised).toBe('300');
    expect(d.quantity).toBe('5 packets');
    expect(d.productOrIssue.toLowerCase()).toContain('oil');
    expect(d.expectedSettlement).toBe('Next bill');
    expect(d.type).toBe('shortage_credit');
    expect(d.missingFields).toEqual([]);
  });

  it('splits multi-commitment sentences and inherits supplier context', () => {
    const text =
      'Sharma distributor ke Ramesh bhai ne bola 2 Parle-G carton damaged ka 500 rupaye adjust karenge aur 1 carton free milenge next order mein.';
    const drafts = parseTranscriptToDrafts(text, DEMO_SUPPLIERS);
    expect(drafts).toHaveLength(2);
    expect(drafts[0].supplierName).toBe('Sharma Distributor');
    expect(drafts[0].amountPromised).toBe('500');
    expect(drafts[1].supplierName).toBe('Sharma Distributor');
    expect(drafts[1].type).toBe('free_scheme');
  });

  it('normalizes phonetic Hinglish ASR output cleanly', () => {
    const asrText =
      'Sharma bhai se Ramesh Jyoti buter ka maa laaya tha. Doh Parle Ji ka kattan damage hai. Next order me 850 rupee adjust kar denge.';
    const drafts = parseTranscriptToDrafts(asrText, DEMO_SUPPLIERS);
    expect(drafts).toHaveLength(1);
    expect(drafts[0].supplierName).toBe('Sharma Distributor');
    expect(drafts[0].salespersonName).toBe('Sharma');
    expect(drafts[0].amountPromised).toBe('850');
    expect(drafts[0].quantity).toBe('2 cartons');
    expect(drafts[0].productOrIssue.toLowerCase()).toContain('parle-g');
    expect(drafts[0].expectedSettlement).toBe('Next order');
  });

  it('never silently invents missing supplier or amount', () => {
    const drafts = parseTranscriptToDrafts(
      'Do carton damaged hain, next order mein adjust kar denge.',
      DEMO_SUPPLIERS
    );
    expect(drafts).toHaveLength(1);
    expect(drafts[0].supplierName).toBe('');
    expect(drafts[0].amountPromised).toBe('');
    expect(drafts[0].missingFields).toContain('supplierName');
    expect(drafts[0].missingFields).toContain('valueOrQuantity');
  });
});
