import { describe, expect, it } from 'vitest';
import { DEMO_COMMITMENTS, DEMO_SUPPLIERS } from '../data/demoData';
import {
  answerShopQuestion,
  isMemoryQuestion,
  parseVoiceCommand,
  stripQuestionClauses,
} from './voiceAssistant';
import { parseTranscriptToDrafts } from './parser';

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

  it('parses voice action commands (navigate, remind, settle, before you pay)', () => {
    const nav = parseVoiceCommand('Open pending ledger', snapshot);
    expect(nav).toEqual({
      type: 'navigate',
      tab: 'pending',
      spokenReply: 'Opening Pending ledger.',
    });

    const remind = parseVoiceCommand('Remind Sharma on WhatsApp', snapshot);
    expect(remind?.type).toBe('remind_supplier');
    if (remind?.type === 'remind_supplier') {
      expect(remind.supplierName).toBe('Sharma Distributor');
    }

    const byp = parseVoiceCommand('Sharma ka bill aaya hai', snapshot);
    expect(byp?.type).toBe('before_you_pay');
    expect(byp?.spokenReply).toContain('₹420');
  });

  it('replies warmly to greetings and uses clean English for pure English questions', () => {
    const greet = answerShopQuestion('Hello Saathi', snapshot, 'en-IN');
    expect(greet?.headline).toBe('Saathi Counter Assistant');
    expect(greet?.spokenText).toContain('Hello!');

    const mrGreet = answerShopQuestion('हॅलो साथी', snapshot, 'mr-IN');
    expect(mrGreet?.headline).toBe('Saathi Counter Assistant');
    expect(mrGreet?.answerLang).toBe('mr-IN');

    const enRes = answerShopQuestion('How much is pending?', snapshot, 'en-IN');
    expect(enRes?.spokenText).toContain('You have 1 open promise totaling ₹420');
  });

  it('matches Kannada supplier names like ಶರ್ಮಾ ಡಿಸ್ಟ್ರಿಬ್ಯೂಟರ್ದು', () => {
    const knSup = answerShopQuestion(
      'ಇದು ಶರ್ಮಾ ಡಿಸ್ಟ್ರಿಬ್ಯೂಟರ್ದು ಎಷ್ಟು ಕಾಸ್ಮಿಕೈತೆ',
      snapshot,
      'kn-IN'
    );
    expect(knSup).not.toBeNull();
    expect(knSup?.answerLang).toBe('kn-IN');
    expect(knSup?.headline).toContain('Sharma Distributor');
    expect(knSup?.headline).toContain('₹420');
  });

  it('adds pending balances when asking about multiple suppliers together', () => {
    const multiSnapshot = {
      ...snapshot,
      pendingCommitments: [
        ...snapshot.pendingCommitments,
        {
          ...snapshot.pendingCommitments[0],
          id: 'com-gupta-1',
          supplierId: 'sup-gupta',
          supplierName: 'Gupta Wholesale',
          amountPromised: 300,
        },
      ],
    };
    const res = answerShopQuestion(
      'Give me details of Sharma Distributor and Gupta Wholesale',
      multiSnapshot,
      'en-IN'
    );
    expect(res).not.toBeNull();
    expect(res?.headline).toContain('₹420');
    expect(res?.headline).toContain('₹300');
    expect(res?.headline).toContain('₹720');

    const mrMulti = answerShopQuestion(
      'साठी हे रमेश डिस्ट्रीब्यूटर आणि शर्मा डिस्ट्रीब्यूटर चे किती पैसे बाकी आहे',
      multiSnapshot,
      'mr-IN'
    );
    expect(mrMulti).not.toBeNull();
    expect(mrMulti?.headline).toContain('Ramesh Distributor');
    expect(mrMulti?.headline).toContain('Sharma Distributor');

    const moneyQuery = answerShopQuestion('Suresh bhai ka money', snapshot, 'en-IN');
    expect(moneyQuery).not.toBeNull();
    expect(moneyQuery?.headline).toContain('Balaji Distributors');

    const compound =
      'Ramesh distributors, they have to pay ₹3,000 or ₹4,000. Also what is the Suresh money left?';
    const ans = answerShopQuestion(compound, snapshot, 'en-IN');
    expect(ans).not.toBeNull();
    expect(ans?.headline).toContain('Balaji Distributors');
    expect(ans?.headline).not.toContain('Ramesh Distributor');
    expect(ans?.hasFollowUpPromise).toBe(true);

    const stripped = stripQuestionClauses(compound);
    const drafts = parseTranscriptToDrafts(stripped, DEMO_SUPPLIERS);
    expect(drafts).toHaveLength(1);
    expect(drafts[0].supplierName).toBe('Sharma Distributor');
    expect(drafts[0].salespersonName).toBe('Ramesh');
    expect(drafts[0].amountPromised).toBe('3000');

    const freeSnapshot = {
      ...snapshot,
      pendingCommitments: [
        ...snapshot.pendingCommitments,
        {
          ...snapshot.pendingCommitments[0],
          id: 'com-balaji-free',
          supplierId: 'sup-balaji',
          supplierName: 'Balaji Distributors',
          salespersonName: 'Suresh',
          productOrIssue: 'Maggi cartons',
          quantity: '2 free cartons',
          amountPromised: 0,
          commitmentText: '2 free cartons in next order',
        },
      ],
    };
    const sureshFree = answerShopQuestion('What is the Suresh money remaining?', freeSnapshot, 'en-IN');
    expect(sureshFree).not.toBeNull();
    expect(sureshFree?.headline).toContain('Balaji Distributors');
    expect(sureshFree?.spokenText).toContain('2 free cartons');

    const hindiCompound = answerShopQuestion(
      'सूरज भाई का कितना वसूल पैसा बाकी है और रमेश भाई का ₹600 ऐड करो कॉटन डैमेज आया है',
      freeSnapshot,
      'hi-IN'
    );
    expect(hindiCompound).not.toBeNull();
    expect(hindiCompound?.headline).toContain('Balaji Distributors');
    expect(hindiCompound?.hasFollowUpPromise).toBe(true);
  });

  it('answers Conversational BI queries and includes relationship health', () => {
    const dmg = answerShopQuestion('Which distributor gives me the most damages?', snapshot, 'en-IN');
    expect(dmg?.headline).toContain('Sharma Distributor');

    const slow = answerShopQuestion('Who is my slowest supplier?', snapshot, 'en-IN');
    expect(slow?.headline).toContain('Sharma Distributor');

    const rel = answerShopQuestion('Who is my most reliable supplier?', snapshot, 'en-IN');
    expect(rel?.headline).toContain('Balaji Distributors');

    const rate = answerShopQuestion('Show my recovery rate', snapshot, 'en-IN');
    expect(rate?.headline).toContain('45%');

    const bond = answerShopQuestion('How is my relationship with Sharma?', snapshot, 'en-IN');
    expect(bond?.headline).toContain('Sharma Distributor');
    expect(bond?.spokenText.toLowerCase()).toContain('relationship');

    const hinglishBond = answerShopQuestion(
      'mera Ramesh bhai ke saath kaisa rishta hai',
      snapshot,
      'en-IN'
    );
    expect(hinglishBond?.headline).toContain('Sharma Distributor');
    expect(hinglishBond?.spokenText).toContain('रिश्ता');

    const goodHinglish = answerShopQuestion(
      'mere kaun se distributor acche hain',
      snapshot,
      'en-IN'
    );
    expect(goodHinglish?.headline).toContain('Balaji Distributors');
    expect(goodHinglish?.headline).not.toContain('Acche Distributor');

    const highestGot = answerShopQuestion(
      'What is the highest money that I have got?',
      snapshot,
      'en-IN'
    );
    expect(highestGot?.headline).toContain('Balaji Distributors');
    expect(highestGot?.headline).toContain('₹350');

    const hindiHighest = answerShopQuestion('sabse zyada paisa kisne diya', snapshot, 'hi-IN');
    expect(hindiHighest?.headline).toContain('Balaji Distributors');

    const owesMost = answerShopQuestion('who owes me the most?', snapshot, 'en-IN');
    expect(owesMost?.headline).toContain('Sharma Distributor');
  });
});
