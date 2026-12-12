import { Commitment, CommitmentDraft, Supplier } from '../types';
import { formatINR } from './format';
import { detectSpokenLanguage, SpokenLangCode } from './spokenLanguages';

export interface ShopMemorySnapshot {
  suppliers: Supplier[];
  pendingCommitments: Commitment[];
  settledCommitments: Commitment[];
  totalPendingAmount: number;
  totalRecoveredAmount: number;
}

export interface VoiceAnswer {
  headline: string;
  spokenText: string;
  spokenFallback: string;
  answerLang: SpokenLangCode;
  hasFollowUpPromise?: boolean;
  matchedSupplierName?: string;
}

const QUESTION_CUES =
  /\?|kitna|kitne|kitni|kiska|kiski|kaun|batao|batayein|how\s+much|how\s+many|what\s+is|what\s+can\s+you|who\s+owes|hisab|status|baaki|pending\s+hai|recovered\s+hai|vasooli|kiti|jhali|zhali|zhala|aahe|aahet|katro|kitno|किती|कधी|कोणाचे|कोणाचा|बाकी|वसुली|झाली|झाले|सांगा|कितना|कितने|कितनी|किसका|किसकी|कौन|बताओ|बताइए|वसूली|कुल|हिसाब|कतरो|कितनो|किसको|हुई|काय करू|કહી|કેટલા|કેટલું|વસૂલી|કોનું|ಎಷ್ಟು|ಬಾಕಿ|ಒಟ್ಟು|ವಸೂಲಿ|ಯಾರು|எவ்வளவு|பாக்கி|மொத்தம்|வசூல்|யார்|ఎంత|బాకీ|మొత్తం|వసూలు|ఎవరు|എത്ര|ബാക്കി|ആകെ|কত|বাকি|মোট|আদায়|କେତେ|ବାକି|ମୋଟ/i;

const HELP_CUES =
  /\b(what\s+can\s+you\s+do|what\s+all\s+can\s+you|how\s+to\s+use|help\s+me|capabilities|kya\s+kar\s+sakt|kaise\s+use)\b|काय\s+करू\s+शकतो|कसे\s+वापरायचे/i;

const RECOVERED_CUES =
  /\b(recover|recovered|vasooli|vasuli|mila|settled|jhali|zhali)\b|वसुली|वसूली|झाली|झाले|मिळाले|મળ્યા|ವಸೂಲಿ|வசூல்|వసూలు|ആകെ|আদায়|ଆଦାୟ/i;

const INCIDENT_DECLARATION =
  /\b(damaged?|kharab|kharaab|toot|tut|kam\s+aay|shortage|adjust\s+kar\s+deng|free\s+mileng|bhej\s+dega|pallets?|cartons?|peti|bori|maal|aala\s+hota|kaatla|spending|next\s+month)\b|खराब|फुटल|नुकसान|कमी|माला|देणार|नेक्स्ट\s*ऑर्डर|रुपये|आठशे|हजार|शंभर/i;

const CLAUSE_SPLIT = /\b(?:and|aani|aur)\b|आणि|और|ಮತ್ತು|மற்றும்/i;

export function isMemoryQuestion(rawText: string): boolean {
  const text = rawText.trim();
  if (!text) return false;
  if (!QUESTION_CUES.test(text)) return false;
  // If the speaker is clearly logging ONLY a new damage/shortage/scheme promise, treat as a new record.
  const clauses = text.split(CLAUSE_SPLIT).map((c) => c.trim()).filter(Boolean);
  if (clauses.length === 1 && INCIDENT_DECLARATION.test(text) && /\d+/.test(text)) {
    return false;
  }
  return true;
}

export function hasPromiseClause(rawText: string): boolean {
  const clauses = rawText
    .split(CLAUSE_SPLIT)
    .map((c) => c.trim())
    .filter(Boolean);
  return clauses.some((clause) => INCIDENT_DECLARATION.test(clause) || /\d{2,}/.test(clause));
}

export function stripQuestionClauses(rawText: string): string {
  const clauses = rawText
    .split(CLAUSE_SPLIT)
    .map((c) => c.trim())
    .filter(Boolean);
  if (clauses.length <= 1) return rawText.trim();
  const nonQuestion = clauses.filter(
    (c) => !QUESTION_CUES.test(c) || INCIDENT_DECLARATION.test(c) || /\d{2,}/.test(c)
  );
  return nonQuestion.length > 0 ? nonQuestion.join(', ') : rawText.trim();
}

function findSupplierInQuery(text: string, suppliers: Supplier[]): Supplier | undefined {
  const normalized = text
    .replace(/(?:शर्मा|शर्माजी)(?:चे|जी|ला|चा|ची|कडे|कडून|से|का|की|के)?/g, 'Sharma')
    .replace(/(?:गुप्ता|गुप्ताजी)(?:चे|जी|ला|चा|ची|कडे|कडून|से|का|की|के)?/g, 'Gupta')
    .replace(/(?:बालाजी)(?:चे|जी|ला|चा|ची|कडे|कडून|से|का|की|के)?/g, 'Balaji')
    .replace(/(?:पटेल)(?:चे|जी|ला|चा|ची|कडे|कडून|से|का|की|के)?/g, 'Patel');
  const lower = normalized.toLowerCase();
  for (const sup of suppliers) {
    if (lower.includes(sup.name.toLowerCase())) return sup;
    const stem = sup.name
      .toLowerCase()
      .replace(/\b(distributors?|wholesalers?|wholesale|traders?|agencies|agency)\b/g, '')
      .trim();
    if (stem.length >= 3 && lower.includes(stem)) return sup;
    const contact = sup.contactName.toLowerCase().trim();
    if (contact && contact !== 'sales representative' && lower.includes(contact)) {
      return sup;
    }
  }
  return undefined;
}

function formatRecoveredReply(
  lang: SpokenLangCode,
  totalRecovered: number,
  settledCount: number
): string {
  const amt = formatINR(totalRecovered);
  switch (lang) {
    case 'mr-IN':
      return `आजपर्यंत एकूण ${amt} वसुली झाली आहे (${settledCount} पूर्ण झालेले).`;
    case 'hi-IN':
      return `अब तक कुल ${amt} वसूली हो चुकी है (${settledCount} पूरे हुए).`;
    case 'mwr-IN':
      return `आजो तक कुल ${amt} वसूली हुई है (${settledCount} पूरा हुआ).`;
    case 'gu-IN':
      return `અત્યાર સુધી કુલ ${amt} વસૂલી થઈ છે (${settledCount} પૂર્ણ).`;
    case 'kn-IN':
      return `ಇದುವರೆಗೆ ಒಟ್ಟು ${amt} ವಸೂಲಿ ಆಗಿದೆ (${settledCount} ಇತ್ಯರ್ಥ).`;
    case 'ta-IN':
      return `இதுவரை மொத்தம் ${amt} வசூல் ஆகியுள்ளது (${settledCount} முடிந்தது).`;
    case 'te-IN':
      return `ఇప్పటివరకు మొత్తం ${amt} వసూలు అయింది (${settledCount} పూర్తయ్యాయి).`;
    case 'ml-IN':
      return `ഇതുവരെ ആകെ ${amt} തിരിച്ചുപിടിച്ചു (${settledCount} തീർന്നു).`;
    case 'bn-IN':
      return `এখন পর্যন্ত মোট ${amt} আদায় হয়েছে (${settledCount}টি মিটেছে).`;
    case 'or-IN':
      return `ଏପର୍ଯ୍ୟନ୍ତ ମୋଟ ${amt} ଆଦାୟ ହୋଇଛି (${settledCount}ଟି ସମାଧାନ).`;
    default:
      return `Ab tak total ${amt} recover ho chuka hai across ${settledCount} settled ${
        settledCount === 1 ? 'promise' : 'promises'
      }.`;
  }
}

function formatAllClearReply(lang: SpokenLangCode): string {
  switch (lang) {
    case 'mr-IN':
      return 'सध्या कोणत्याही सप्लायरचे पैसे बाकी नाहीत. सर्व हिशोब पूर्ण आहे.';
    case 'hi-IN':
      return 'अभी किसी भी सप्लायर का कोई हिसाब बाकी नहीं है। सब क्लियर है।';
    case 'mwr-IN':
      return 'अबे कोई सप्लायर रो हिसाब बाकी कोनी। सब साफ है।';
    case 'gu-IN':
      return 'હાલ કોઈ સપ્લાયરનું બાકી નથી. બધો હિસાબ ચોખ્ખો છે.';
    case 'kn-IN':
      return 'ಈಗ ಯಾವುದೇ ಸಪ್ಲೈಯರ್ ಬಾಕಿ ಇಲ್ಲ. ಎಲ್ಲಾ ಲೆಕ್ಕ ಸರಿಯಾಗಿದೆ.';
    case 'ta-IN':
      return 'தற்போது எந்த சப்ளையர் பாக்கியும் இல்லை. எல்லாம் முடிந்துள்ளது.';
    case 'te-IN':
      return 'ప్రస్తుతం ఏ సప్లయర్ బాకీ లేదు. లెక్క అంతా క్లియర్‌గా ఉంది.';
    case 'ml-IN':
      return 'ഇപ്പോൾ ഒരു വിതരണക്കാരന്റെയും ബാക്കിയില്ല.';
    case 'bn-IN':
      return 'এখন কোনো সাপ্লায়ারের টাকা বাকি নেই। সব হিসাব পরিষ্কার।';
    case 'or-IN':
      return 'ବର୍ତ୍ତମାନ କୌଣସି ସପ୍ଲାୟର ବାକି ନାହିଁ।';
    default:
      return 'Abhi kisi bhi supplier ka koi adjustment pending nahi hai. Sab hisab clear hai.';
  }
}

function formatTotalPendingReply(
  lang: SpokenLangCode,
  pendingCount: number,
  totalPending: number,
  topNames: string[]
): string {
  const amt = formatINR(totalPending);
  const names = topNames.join(', ');
  switch (lang) {
    case 'mr-IN':
      return `सध्या ${pendingCount} नोंदी बाकी आहेत, एकूण ${amt} — ${names}.`;
    case 'hi-IN':
      return `अभी ${pendingCount} वादे बाकी हैं, कुल ${amt} — ${names}.`;
    case 'mwr-IN':
      return `अबे ${pendingCount} हिसाब बाकी है, कुल ${amt} — ${names}.`;
    case 'gu-IN':
      return `હાલ ${pendingCount} બાકી છે, કુલ ${amt} — ${names}.`;
    case 'kn-IN':
      return `ಈಗ ${pendingCount} ಬಾಕಿ ಇದೆ, ಒಟ್ಟು ${amt} — ${names}.`;
    case 'ta-IN':
      return `தற்போது ${pendingCount} பாக்கி உள்ளது, மொத்தம் ${amt} — ${names}.`;
    case 'te-IN':
      return `ప్రస్తుతం ${pendingCount} బాకీ ఉన్నాయి, మొత్తం ${amt} — ${names}.`;
    case 'ml-IN':
      return `ഇപ്പോൾ ${pendingCount} ബാക്കിയുണ്ട്, ആകെ ${amt} — ${names}.`;
    case 'bn-IN':
      return `এখন ${pendingCount}টি বাকি আছে, মোট ${amt} — ${names}.`;
    case 'or-IN':
      return `ବର୍ତ୍ତମାନ ${pendingCount}ଟି ବାକି ଅଛି, ମୋଟ ${amt} — ${names}.`;
    default:
      return `Abhi ${pendingCount} ${
        pendingCount === 1 ? 'promise' : 'promises'
      } pending hain, total ${amt} — ${names}.`;
  }
}

function formatSupplierZeroReply(
  lang: SpokenLangCode,
  supplierName: string,
  recoveredSum: number
): string {
  const amt = formatINR(recoveredSum);
  switch (lang) {
    case 'mr-IN':
      return `${supplierName} कडे कोणतीही बाकी नाही. आतापर्यंत ${amt} वसुली झाली आहे.`;
    case 'hi-IN':
      return `${supplierName} का कोई हिसाब बाकी नहीं है। अब तक ${amt} वसूली हो चुकी है।`;
    case 'mwr-IN':
      return `${supplierName} रो कोई हिसाब बाकी कोनी। अब तक ${amt} वसूली हुई है।`;
    default:
      return `${supplierName} ka koi pending hisab nahi hai. Ab tak ${amt} recover ho chuka hai.`;
  }
}

function formatSupplierPendingReply(
  lang: SpokenLangCode,
  supplierName: string,
  count: number,
  pendingSum: number,
  first: Commitment
): string {
  const amt = pendingSum > 0 ? formatINR(pendingSum) : '';
  switch (lang) {
    case 'mr-IN':
      return `${supplierName} चे ${count} काम बाकी आहे${
        amt ? `, एकूण ${amt}` : ''
      }. ${first.productOrIssue}.`;
    case 'hi-IN':
      return `${supplierName} के ${count} वादे बाकी हैं${
        amt ? `, कुल ${amt}` : ''
      }. ${first.productOrIssue}.`;
    case 'mwr-IN':
      return `${supplierName} रा ${count} हिसाब बाकी है${
        amt ? `, कुल ${amt}` : ''
      }. ${first.productOrIssue}.`;
    default:
      return `${supplierName} ke ${count} ${count === 1 ? 'promise' : 'promises'} pending hain${
        amt ? `, total ${amt}` : ''
      }. ${first.productOrIssue}, due ${first.expectedSettlement.toLowerCase()}.`;
  }
}

function formatHelpReply(lang: SpokenLangCode): string {
  switch (lang) {
    case 'mr-IN':
      return 'मी ३ कामे करू शकतो: १) सप्लायरचे बाकी किंवा वसुली सांगणे, २) नवीन उधार/नुकसान पर्ची नोंदवणे, आणि ३) दोन्ही एकाच वेळी करणे.';
    case 'hi-IN':
      return 'मैं 3 काम कर सकता हूँ: 1) बाकी या वसूली बताना, 2) नया वादा रिकॉर्ड करना, और 3) दोनों एक साथ करना।';
    default:
      return 'I can do 3 things: 1) Tell you pending balances or total vasooli, 2) Log a new supplier promise, or 3) Do both in one sentence.';
  }
}

export function answerShopQuestion(
  rawText: string,
  snapshot: ShopMemorySnapshot,
  selectedLang: SpokenLangCode = 'en-IN'
): VoiceAnswer | null {
  if (!isMemoryQuestion(rawText)) return null;

  const answerLang = detectSpokenLanguage(rawText, selectedLang);
  const clauses = rawText
    .split(CLAUSE_SPLIT)
    .map((c) => c.trim())
    .filter(Boolean);
  const questionClause = clauses.find((c) => QUESTION_CUES.test(c)) ?? rawText;
  const hasFollowUpPromise = clauses.some(
    (c) => c !== questionClause && (INCIDENT_DECLARATION.test(c) || /\d{2,}/.test(c))
  );

  if (HELP_CUES.test(questionClause)) {
    return {
      headline: 'What Saathi Can Do',
      spokenText: formatHelpReply(answerLang),
      spokenFallback: formatHelpReply('en-IN'),
      answerLang,
      hasFollowUpPromise,
    };
  }

  const matchedSupplier =
    findSupplierInQuery(questionClause, snapshot.suppliers) ??
    (!RECOVERED_CUES.test(questionClause)
      ? findSupplierInQuery(rawText, snapshot.suppliers)
      : undefined);

  if (matchedSupplier) {
    const supplierPending = snapshot.pendingCommitments.filter(
      (c) =>
        c.supplierId === matchedSupplier.id ||
        c.supplierName.toLowerCase() === matchedSupplier.name.toLowerCase()
    );
    const supplierSettled = snapshot.settledCommitments.filter(
      (c) =>
        c.supplierId === matchedSupplier.id ||
        c.supplierName.toLowerCase() === matchedSupplier.name.toLowerCase()
    );
    const pendingSum = supplierPending.reduce((s, c) => s + (c.amountPromised ?? 0), 0);
    const recoveredSum = supplierSettled.reduce((s, c) => s + (c.amountRecovered ?? 0), 0);

    if (supplierPending.length === 0) {
      return {
        headline: `${matchedSupplier.name}: ₹0 pending`,
        spokenText: formatSupplierZeroReply(answerLang, matchedSupplier.name, recoveredSum),
        spokenFallback: formatSupplierZeroReply('en-IN', matchedSupplier.name, recoveredSum),
        answerLang,
        hasFollowUpPromise,
        matchedSupplierName: matchedSupplier.name,
      };
    }

    const first = supplierPending[0];
    return {
      headline: `${matchedSupplier.name}: ${
        pendingSum > 0 ? formatINR(pendingSum) : `${supplierPending.length} open`
      } pending`,
      spokenText: formatSupplierPendingReply(
        answerLang,
        matchedSupplier.name,
        supplierPending.length,
        pendingSum,
        first
      ),
      spokenFallback: formatSupplierPendingReply(
        'en-IN',
        matchedSupplier.name,
        supplierPending.length,
        pendingSum,
        first
      ),
      answerLang,
      hasFollowUpPromise,
      matchedSupplierName: matchedSupplier.name,
    };
  }

  if (RECOVERED_CUES.test(questionClause)) {
    return {
      headline: `Total Recovered: ${formatINR(snapshot.totalRecoveredAmount)}`,
      spokenText: formatRecoveredReply(
        answerLang,
        snapshot.totalRecoveredAmount,
        snapshot.settledCommitments.length
      ),
      spokenFallback: formatRecoveredReply(
        'en-IN',
        snapshot.totalRecoveredAmount,
        snapshot.settledCommitments.length
      ),
      answerLang,
      hasFollowUpPromise,
    };
  }

  if (snapshot.pendingCommitments.length === 0) {
    return {
      headline: 'All Clear — ₹0 pending',
      spokenText: formatAllClearReply(answerLang),
      spokenFallback: formatAllClearReply('en-IN'),
      answerLang,
      hasFollowUpPromise,
    };
  }

  const topNames = Array.from(
    new Set(snapshot.pendingCommitments.map((c) => c.supplierName))
  ).slice(0, 3);

  return {
    headline: `Total Pending: ${formatINR(snapshot.totalPendingAmount)} (${
      snapshot.pendingCommitments.length
    } open)`,
    spokenText: formatTotalPendingReply(
      answerLang,
      snapshot.pendingCommitments.length,
      snapshot.totalPendingAmount,
      topNames
    ),
    spokenFallback: formatTotalPendingReply(
      'en-IN',
      snapshot.pendingCommitments.length,
      snapshot.totalPendingAmount,
      topNames
    ),
    answerLang,
    hasFollowUpPromise,
  };
}

export function getMissingFieldSpokenPrompt(drafts: CommitmentDraft[]): string | null {
  const first = drafts[0];
  if (!first || first.missingFields.length === 0) return null;
  if (first.missingFields.includes('supplierName')) {
    return 'Kaunse distributor ya supplier ka promise hai? Please confirm supplier name.';
  }
  if (first.missingFields.includes('valueOrQuantity')) {
    return 'Kitne rupaye ya kitne free cartons adjust karne hain? Please confirm.';
  }
  return 'Please review and confirm the highlighted details.';
}
