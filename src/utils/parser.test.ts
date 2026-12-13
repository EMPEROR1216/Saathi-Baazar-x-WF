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

  it('matches fuzzy supplier names and expanded kirana units (peti, bori, dabba)', () => {
    const text =
      'Balajee distributor se 3 peti Maggie short aayi hai, 450 rupaye agle bill mein adjust karenge.';
    const drafts = parseTranscriptToDrafts(text, DEMO_SUPPLIERS);
    expect(drafts).toHaveLength(1);
    expect(drafts[0].supplierName).toBe('Balaji Distributors');
    expect(drafts[0].amountPromised).toBe('450');
    expect(drafts[0].productOrIssue.toLowerCase()).toContain('maggi');
    expect(drafts[0].type).toBe('shortage_credit');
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

  it('extracts Marathi Devanagari supplier, quantity, and Next order settlement', () => {
    const text =
      'मला सांग आज परत शर्माचे आले होते त्यांचा माल आला होता अजून दोन कॉटन खराब आले होते तर ते म्हणाले की नेक्स्ट ऑर्डर मध्ये ते करणार आजच आलो होतो ते';
    const drafts = parseTranscriptToDrafts(text, DEMO_SUPPLIERS);
    expect(drafts).toHaveLength(1);
    expect(drafts[0].supplierName).toBe('Sharma Distributor');
    expect(drafts[0].quantity).toBe('2 cartons');
    expect(drafts[0].expectedSettlement).toBe('Next order');
    expect(drafts[0].type).toBe('damage_adjustment');
    expect(drafts[0].commitmentText).toContain('2 cartons');
  });

  it('extracts Marathi hundreds (आठशे रुपये) and stock adjustment in Next order', () => {
    const text =
      'शर्माजीचा आता एक माला आलो होतो त्याने म्हणले की ते आठशे रुपये नेक्स्ट ऑर्डर मध्ये देणार आहे';
    const drafts = parseTranscriptToDrafts(text, DEMO_SUPPLIERS);
    expect(drafts).toHaveLength(1);
    expect(drafts[0].supplierName).toBe('Sharma Distributor');
    expect(drafts[0].amountPromised).toBe('800');
    expect(drafts[0].expectedSettlement).toBe('Next order');
    expect(drafts[0].productOrIssue).toBe('Stock / bill adjustment');
    expect(drafts[0].commitmentText).toBe('Adjust ₹800 in next order');
    expect(drafts[0].missingFields).toHaveLength(0);
  });

  it('extracts Marathi and Hindi spoken amounts up to 50,000', () => {
    const d1 = parseTranscriptToDrafts(
      'शर्माजीचा पंचवीस हजार पाचशे रुपये नेक्स्ट ऑर्डर मध्ये देणार आहे',
      DEMO_SUPPLIERS
    );
    expect(d1[0].amountPromised).toBe('25500');

    const d2 = parseTranscriptToDrafts(
      'Sharma distributor पन्नास हजार रुपये next bill mein adjust karenge',
      DEMO_SUPPLIERS
    );
    expect(d2[0].amountPromised).toBe('50000');
  });

  it('splits two different suppliers in one sentence into two distinct Parchees', () => {
    const drafts = parseTranscriptToDrafts(
      'Sharma ji will adjust ₹500 next order and Gupta Traders will give 2 free Maggi cartons tomorrow',
      DEMO_SUPPLIERS
    );
    expect(drafts).toHaveLength(2);
    expect(drafts[0].supplierName).toBe('Sharma Distributor');
    expect(drafts[0].amountPromised).toBe('500');
    expect(drafts[1].supplierName).toBe('Gupta Wholesale');
    expect(drafts[1].type).toBe('free_scheme');
    expect(drafts[1].expectedSettlement).toContain('Tomorrow');
  });

  it('does not flag missing amount when damaged stock is adjusted by extra/replacement cartons', () => {
    const drafts = parseTranscriptToDrafts(
      'Sharma ji 2 damaged cartons will be adjusted by giving 2 extra cartons in the next order',
      DEMO_SUPPLIERS
    );
    expect(drafts).toHaveLength(1);
    expect(drafts[0].missingFields).not.toContain('valueOrQuantity');

    const hindiDrafts = parseTranscriptToDrafts(
      'साथी अभी शर्मा जी का दो कॉटन डैमेज निकला है तो उन्होंने बोला कि नेक्स्ट आर्डर में वह दो, कॉटन ऐड करके एडजस्ट कर देंगे',
      DEMO_SUPPLIERS
    );
    expect(hindiDrafts).toHaveLength(1);
    expect(hindiDrafts[0].supplierName).toBe('Sharma Distributor');
    expect(hindiDrafts[0].quantity).toContain('2 cartons');
    expect(hindiDrafts[0].expectedSettlement).toBe('Next order');
    expect(hindiDrafts[0].missingFields).toHaveLength(0);
    expect(hindiDrafts[0].commitmentText.toLowerCase()).toContain('next order');
  });

  it('extracts unlimited (4+) suppliers on separate lines and bare numbers like 350/850/1120', () => {
    const batch = [
      'Sharma - Marie Gold 850',
      'Gupta - Campa Cola 1120',
      'Agarwal - Fortune oil 1130',
      'Dua - chips 350',
    ].join('\n');
    const drafts = parseTranscriptToDrafts(batch, DEMO_SUPPLIERS);
    expect(drafts).toHaveLength(4);
    expect(drafts[0].supplierName).toBe('Sharma Distributor');
    expect(drafts[0].amountPromised).toBe('850');
    expect(drafts[1].supplierName).toBe('Gupta Wholesale');
    expect(drafts[1].amountPromised).toBe('1120');
    expect(drafts[2].supplierName).toBe('Agarwal');
    expect(drafts[2].amountPromised).toBe('1130');
    expect(drafts[3].supplierName).toBe('Dua');
    expect(drafts[3].amountPromised).toBe('350');
  });

  it('extracts Dua new orders line and does not leak Sharma salesperson Ramesh to Dua', () => {
    const ocrText = [
      'Sharma - Marie Gold ₹850',
      'Gupta - Campa cola ₹1120',
      'Agarwal - Fortune oil ₹1130',
      'Dua - chips (Lays orange) 2 new orders',
    ].join('\n');
    const drafts = parseTranscriptToDrafts(ocrText, DEMO_SUPPLIERS);
    expect(drafts).toHaveLength(4);
    expect(drafts[3].supplierName).toBe('Dua');
    expect(drafts[3].salespersonName).toBe('');
    expect(drafts[3].quantity).toContain('2');
    expect(drafts[3].commitmentText).toContain('2');
    expect(drafts[3].missingFields).toHaveLength(0);
  });

  it('handles self-corrections (nahi) and distinguishes order qty from damaged qty', () => {
    const drafts = parseTranscriptToDrafts(
      'Sharma ji ka 20 carton order aaya, 2 carton damaged hai, ₹500 nahi ₹850 adjust karenge next order mein',
      DEMO_SUPPLIERS
    );
    expect(drafts).toHaveLength(1);
    expect(drafts[0].supplierName).toBe('Sharma Distributor');
    expect(drafts[0].amountPromised).toBe('850');
    expect(drafts[0].quantity).toBe('2 cartons');
  });

  it('strips leading filler words before distributor names and handles Devanagari Distributor suffix', () => {
    const drafts = parseTranscriptToDrafts(
      'About Verma distributors they have to pay ₹3,000 next order',
      DEMO_SUPPLIERS
    );
    expect(drafts).toHaveLength(1);
    expect(drafts[0].supplierName).toBe('Verma Distributors');
    expect(drafts[0].amountPromised).toBe('3000');
  });

  it('splits comma-separated Devanagari Ramesh and Suresh clauses into 2 supplier drafts', () => {
    const drafts = parseTranscriptToDrafts(
      'रमेश भाई का आर्डर आया था ₹400 नहीं ₹600 नेक्स्ट आर्डर में जस्ट करने वाले हैं, सुरेश भाई का आर्डर आया था वह ₹600 एडजस्ट करने वाले हैं',
      DEMO_SUPPLIERS
    );
    expect(drafts).toHaveLength(2);
    expect(drafts[0].supplierName).toBe('Sharma Distributor');
    expect(drafts[0].amountPromised).toBe('600');
    expect(drafts[1].supplierName).toBe('Balaji Distributors');
    expect(drafts[1].amountPromised).toBe('600');
  });

  it('splits multi-supplier clauses across Kannada and Gujarati transcripts', () => {
    const knDrafts = parseTranscriptToDrafts(
      'ರಮೇಶ್ ₹500 ಅಡ್ಜಸ್ಟ್ ಮತ್ತು ಸುರೇಶ್ ₹700 ಅಡ್ಜಸ್ಟ್',
      DEMO_SUPPLIERS
    );
    expect(knDrafts).toHaveLength(2);
    expect(knDrafts[0].supplierName).toBe('Sharma Distributor');
    expect(knDrafts[0].amountPromised).toBe('500');
    expect(knDrafts[1].supplierName).toBe('Balaji Distributors');
    expect(knDrafts[1].amountPromised).toBe('700');

    const guDrafts = parseTranscriptToDrafts(
      'રમેશ ₹400 એડજસ્ટ, સુરેશ ₹900 એડજસ્ટ',
      DEMO_SUPPLIERS
    );
    expect(guDrafts).toHaveLength(2);
    expect(guDrafts[0].supplierName).toBe('Sharma Distributor');
    expect(guDrafts[0].amountPromised).toBe('400');
    expect(guDrafts[1].supplierName).toBe('Balaji Distributors');
    expect(guDrafts[1].amountPromised).toBe('900');
  });

  it('splits Hindi voice transcripts joined by प्लस (plus) into 2 supplier drafts', () => {
    const drafts = parseTranscriptToDrafts(
      'रमेश डिस्ट्रीब्यूटर का माल आया था उसमें से तीन कॉटन डैमेज निकले हैं ओरियो के तो वह ₹400 नहीं नहीं ₹800 नेक्स्ट आर्डर में एडजस्ट करने वाले हैं प्लस सुरेश भाई का भी सामान आया था तो कर प्लेस की पैकेट मिसिंग है तो उन्होंने बोला है नेक्स्ट आर्डर में एडजस्ट कर देंगे',
      DEMO_SUPPLIERS
    );
    expect(drafts).toHaveLength(2);
    expect(drafts[0].supplierName).toBe('Sharma Distributor');
    expect(drafts[0].amountPromised).toBe('800');
    expect(drafts[1].supplierName).toBe('Balaji Distributors');
  });
});
