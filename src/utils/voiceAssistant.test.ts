import { describe, expect, it } from 'vitest';
import { DEMO_COMMITMENTS, DEMO_SUPPLIERS } from '../data/demoData';
import {
  answerShopQuestion,
  isMemoryQuestion,
  stripQuestionClauses,
} from './voiceAssistant';

describe('voiceAssistant', () => {
  const snapshot = {
    suppliers: DEMO_SUPPLIERS,
    pendingCommitments: DEMO_COMMITMENTS.filter((c) => c.status === 'pending'),
    settledCommitments: DEMO_COMMITMENTS.filter((c) => c.status === 'settled'),
    totalPendingAmount: 420,
    totalRecoveredAmount: 350,
  };

  it('recognizes supplier memory questions vs new promise statements', () => {
    expect(isMemoryQuestion('Sharma distributor ka kitna baaki hai?')).toBe(true);
    expect(isMemoryQuestion('Total recovered kitna hua?')).toBe(true);
    expect(
      isMemoryQuestion(
        'Ramesh bhai se Sharma distributor ka maal aaya tha. 2 Parle-G carton damaged hain. 850 rupaye adjust kar denge.'
      )
    ).toBe(false);
  });

  it('answers supplier-specific pending questions accurately', () => {
    const res = answerShopQuestion('Sharma distributor ka kitna baaki hai?', snapshot);
    expect(res).not.toBeNull();
    expect(res?.headline).toContain('Sharma Distributor');
    expect(res?.headline).toContain('₹420');
    expect(res?.spokenText).toContain('₹420');
  });

  it('answers total recovered questions accurately', () => {
    const res = answerShopQuestion('Total vasooli kitni hui?', snapshot);
    expect(res).not.toBeNull();
    expect(res?.headline).toContain('₹350');
  });

  it('understands and replies in Marathi, Marwadi, Tamil, and Kannada', () => {
    const mrRes = answerShopQuestion('आज वसुली किती झाली', snapshot, 'mr-IN');
    expect(mrRes).not.toBeNull();
    expect(mrRes?.answerLang).toBe('mr-IN');
    expect(mrRes?.spokenText).toContain('₹350');
    expect(mrRes?.spokenText).toContain('वसुली');

    const mwrRes = answerShopQuestion('आजो कतरो वसूली हुई', snapshot, 'mwr-IN');
    expect(mwrRes).not.toBeNull();
    expect(mwrRes?.answerLang).toBe('mwr-IN');
    expect(mwrRes?.spokenText).toContain('₹350');

    const taRes = answerShopQuestion('எவ்வளவு பாக்கி', snapshot, 'ta-IN');
    expect(taRes).not.toBeNull();
    expect(taRes?.answerLang).toBe('ta-IN');
    expect(taRes?.spokenText).toContain('₹420');

    const knRes = answerShopQuestion('ಬಾಕಿ ಎಷ್ಟು', snapshot, 'kn-IN');
    expect(knRes).not.toBeNull();
    expect(knRes?.answerLang).toBe('kn-IN');
    expect(knRes?.spokenText).toContain('₹420');
  });

  it('supports compound 2-task queries (question + new promise)', () => {
    const res = answerShopQuestion(
      'aajchi vasuli kiti jhali aani Sharma ji cha maal aala hota, 2 pallets kaatla',
      snapshot,
      'mr-IN'
    );
    expect(res).not.toBeNull();
    expect(res?.headline).toContain('₹350');
    expect(res?.hasFollowUpPromise).toBe(true);
    expect(res?.spokenFallback).toContain('₹350');
    expect(
      stripQuestionClauses(
        'aajchi vasuli kiti jhali aani Sharma ji cha maal aala hota, 2 pallets kaatla'
      )
    ).toBe('Sharma ji cha maal aala hota, 2 pallets kaatla');
  });

  it('answers help / capabilities questions', () => {
    const res = answerShopQuestion('What can you do?', snapshot, 'en-IN');
    expect(res).not.toBeNull();
    expect(res?.headline).toBe('What Saathi Can Do');
    expect(res?.spokenText).toContain('3 things');
  });

  it('resolves supplier pronoun across clauses in compound Marathi question + promise', () => {
    const text =
      'शर्माजीचा आता एक माला आलो होतो त्याने म्हणले की ते आठशे रुपये नेक्स्ट ऑर्डर मध्ये देणार आहे आणि मला सांग तर त्यांचं अजून किती बाकी राहिले';
    const res = answerShopQuestion(text, snapshot, 'mr-IN');
    expect(res).not.toBeNull();
    expect(res?.headline).toContain('Sharma Distributor');
    expect(res?.headline).toContain('₹420');
    expect(res?.hasFollowUpPromise).toBe(true);
    expect(stripQuestionClauses(text)).toBe(
      'शर्माजीचा आता एक माला आलो होतो त्याने म्हणले की ते आठशे रुपये नेक्स्ट ऑर्डर मध्ये देणार आहे'
    );
  });
});
