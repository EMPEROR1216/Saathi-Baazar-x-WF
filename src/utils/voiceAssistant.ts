import { Commitment, CommitmentDraft, Supplier } from '../types';
import { computeShopBiSummary, RelationshipHealth } from './biAnalytics';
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
  /\?|kitna|kitne|kitni|kiska|kiski|kaun|kaunsa|kaunse|kisse|kisne|batao|batayein|how\s+much|how\s+many|how\s+good|how\s+is|kaisa\s+(?:hai|rishta)|kaisi\s+hai|what\s+is|what\s+can\s+you|who\s+owes|who\s+gave|who\s+paid|which\s+(?:distributor|supplier)|who\s+is\s+(?:my|the)|slowest|delayed|reliable|trustworthy|top\s+risk|highest|most\s+(?:damag|money|pending|recovered)|acch[ae]\b|achh[ae]\b|recovery\s+rate|leakage|analytics|bi\s+insight|relationship|rishta|bharosa|give\s+me\s+details|details\s+of|tell\s+me|balance|summary|hisab|status|baaki|pending|remaining|left|owe|owes|money|amount|dues|recovered\s+hai|vasooli|kiti|jhali|zhali|zhala|aahe|aahet|katro|kitno|किती|कधी|कोणाचे|कोणाचा|बाकी|वसुली|झाली|झाले|सांगा|कितना|कितने|कितनी|किसका|किसकी|कौन|कौनसा|कौनसे|किससे|किसने|बताओ|बताइए|वसूली|कुल|हिसाब|कतरो|कितनो|किसको|हुई|रिश्ता|भरोसा|अच्छे|अच्छा|कैसा\s+है|काय करू|કહી|કેટલા|કેટલું|વસૂલી|કોનું|ಎಷ್ಟು|ಬಾಕಿ|ಒಟ್ಟು|ವಸೂಲಿ|ಯಾರು|எவ்வளவு|பாக்கி|மொத்தம்|வசூல்|யார்|ఎంత|బాకీ|మొత్తం|వసూలు|ఎవరు|എത്ര|ബാക്കി|ആകെ|কত|বাকি|মোট|আদায়|କେତେ|ବାକି|ମୋଟ/i;

const GREETING_CUES =
  /^(?:hello|hi|hey|good\s+(?:morning|afternoon|evening)|namaste|namaskar|हॅलो|हेलो|नमस्कार|नमस्ते|हाय|ಹಲೋ|ನಮಸ್ಕಾರ)(?:\s+(?:saathi|sathi|saadi|sadi|साथी|ಸಾಥಿ))?[\s!.,?।]*$/i;

const HINGLISH_QUERY_CUES =
  /\b(kitna|kitne|kitni|kiska|kiski|kaun|kaunsa|kaunse|kisse|kisne|batao|batayein|hisab|baaki|baki|vasooli|vasuli|hai|hain|hua|hui|abhi|mera|mere|meri|rishta|kaisa|kaisi|accha|acche|achha|achhe|sabse|zyada)\b/i;

const HELP_CUES =
  /\b(what\s+can\s+you\s+do|what\s+all\s+can\s+you|how\s+to\s+use|help\s+me|capabilities|kya\s+kar\s+sakt|kaise\s+use)\b|काय\s+करू\s+शकतो|कसे\s+वापरायचे/i;

const RECOVERED_CUES =
  /\b(recover|recovered|vasooli|vasuli|mila|settled|jhali|zhali)\b|वसुली|वसूली|झाली|झाले|मिळाले|મળ્યા|ವಸೂಲಿ|வசூல்|వసూలు|ആകെ|আদায়|ଆଦାୟ/i;

const INCIDENT_DECLARATION =
  /\b(damaged?|kharab|kharaab|toot|tut|kam\s+aay|shortage|adjust\s+kar\s+deng|free\s+mileng|bhej\s+dega|pallets?|cartons?|peti|bori|maal|aala\s+hota|kaatla|spending|next\s+month)\b|खराब|फुटल|नुकसान|कमी|माला|देणार|नेक्स्ट\s*ऑर्डर|रुपये|आठशे|हजार|शंभर/i;

const CLAUSE_SPLIT =
  /(?<!\d)\.(?!\d)|[?!।;]+|\r?\n+|\b(?:and|aani|aur|also)\b|आणि|और|ಮತ್ತು|மற்றும்/i;

export function isRepeatRequest(rawText: string): boolean {
  return /\b(repeat|say\s+again|pardon|wapas\s+bolo|phir\s+se|parat\s+bola)\b|पुन्हा\s*सांगा|परत\s*बोला|फिर\s*से\s*बोलो|ಮತ್ತೊಮ್ಮೆ\s*ಹೇಳಿ/i.test(
    rawText.trim()
  );
}

export function isMemoryQuestion(rawText: string): boolean {
  const text = rawText.trim();
  if (!text) return false;
  if (GREETING_CUES.test(text)) return true;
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

function findSuppliersInQuery(text: string, suppliers: Supplier[]): Supplier[] {
  const normalized = text
    .replace(/(?:रमेश)\s*(?:डिस्ट्रीब्यूटर|डिस्टीब्यूटर)/g, 'Ramesh Distributor')
    .replace(/(?:रमेश)(?:चे|जी|ला|चा|ची|कडे|कडून|से|का|की|के)?/g, 'Ramesh')
    .replace(/(?:सुरेश|सूरज)(?:चे|जी|ला|चा|ची|कडे|कडून|से|का|की|के)?/g, 'Suresh')
    .replace(/\bsuraj\b/gi, 'Suresh')
    .replace(/(?:शर्मा|शर्माजी)(?:चे|जी|ला|चा|ची|कडे|कडून|से|का|की|के)?/g, 'Sharma')
    .replace(/(?:गुप्ता|गुप्ताजी)(?:चे|जी|ला|चा|ची|कडे|कडून|से|का|की|के)?/g, 'Gupta')
    .replace(/(?:बालाजी)(?:चे|जी|ला|चा|ची|कडे|कडून|से|का|की|के)?/g, 'Balaji')
    .replace(/(?:पटेल)(?:चे|जी|ला|चा|ची|कडे|कडून|से|का|की|के)?/g, 'Patel')
    .replace(/ಶರ್ಮಾ(?:ಜಿ|ದು|ರವರ)?/g, 'Sharma')
    .replace(/(?:ಗುಪ್ತಾ|ಕುಪ್ತ)(?:ಜಿ|ದು|ರವರ)?/g, 'Gupta')
    .replace(/ಬಾಲಾಜಿ(?:ದು|ರವರ)?/g, 'Balaji')
    .replace(/ಪಟೇಲ್/g, 'Patel')
    .replace(/சர்மா/g, 'Sharma')
    .replace(/குப்தா/g, 'Gupta')
    .replace(/பாலாஜி/g, 'Balaji')
    .replace(/శర్మ/g, 'Sharma')
    .replace(/గుప్తా/g, 'Gupta')
    .replace(/బాలాజీ/g, 'Balaji')
    .replace(/શર્મા/g, 'Sharma')
    .replace(/ગુપ્તા/g, 'Gupta')
    .replace(/બાલાજી/g, 'Balaji');
  const lower = normalized.toLowerCase();
  const found: Supplier[] = [];
  for (const sup of suppliers) {
    const stem = sup.name
      .toLowerCase()
      .replace(/\b(distributors?|wholesalers?|wholesale|traders?|agencies|agency)\b/g, '')
      .trim();
    const contact = sup.contactName.toLowerCase().trim();
    const isContactUsedAsOwnDistributor =
      contact && new RegExp(`\\b${contact}\\s+(?:distributors?|traders?|wholesale)\\b`, 'i').test(lower);
    const matched =
      lower.includes(sup.name.toLowerCase()) ||
      (stem.length >= 3 && lower.includes(stem)) ||
      (contact &&
        contact !== 'sales representative' &&
        !isContactUsedAsOwnDistributor &&
        lower.includes(contact));
    if (matched && !found.some((s) => s.id === sup.id)) {
      found.push(sup);
    }
  }

  // Also detect any explicitly named "<Name> Distributor/Traders/Wholesale" not yet in suppliers
  const NON_SUPPLIER_STEMS = new Set([
    'acche', 'accha', 'achhe', 'achha', 'good', 'best', 'bad', 'worst', 'slow', 'slowest',
    'fast', 'fastest', 'reliable', 'trusted', 'trustworthy', 'top', 'kaun', 'kaunsa', 'kaunse',
    'kaunsi', 'which', 'what', 'who', 'mera', 'mere', 'meri', 'hamara', 'our', 'your', 'any',
    'all', 'sab', 'sabhi', 'sabse', 'kisi', 'the', 'this', 'that', 'these', 'those', 'woh', 'yeh',
    'about', 'from', 'with', 'for', 'one', 'two',
  ]);
  const explicitMatches = normalized.matchAll(
    /\b([a-z][a-z.'-]{2,})\s+(distributors?|wholesalers?|wholesale|traders?|agencies|agency)\b/gi
  );
  for (const m of explicitMatches) {
    const full = `${m[1]} ${m[2]}`;
    const stem = m[1].toLowerCase();
    if (!NON_SUPPLIER_STEMS.has(stem) && !found.some((s) => s.name.toLowerCase().includes(stem))) {
      found.push({
        id: `query-${stem}`,
        name: full.replace(/\b\w/g, (c) => c.toUpperCase()),
        contactName: '',
        createdAt: '',
      });
    }
  }
  return found;
}

function findSupplierInQuery(text: string, suppliers: Supplier[]): Supplier | undefined {
  return findSuppliersInQuery(text, suppliers)[0];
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
    case 'kn-IN':
      return `${supplierName} ಕಡೆ ಯಾವುದೇ ಬಾಕಿ ಇಲ್ಲ. ಇದುವರೆಗೆ ${amt} ವಸೂಲಿ ಆಗಿದೆ.`;
    default:
      return `${supplierName} ka koi pending hisab nahi hai. Ab tak ${amt} recover ho chuka hai.`;
  }
}

function formatSupplierPendingReply(
  lang: SpokenLangCode,
  supplierName: string,
  count: number,
  pendingSum: number,
  first: Commitment,
  unitNote = ''
): string {
  const amt = pendingSum > 0 ? formatINR(pendingSum) : '';
  const extra = [amt, unitNote].filter(Boolean).join(' + ');
  switch (lang) {
    case 'mr-IN':
      return `${supplierName} चे ${count} काम बाकी आहे${
        extra ? `, एकूण ${extra}` : ''
      }. ${first.productOrIssue}.`;
    case 'hi-IN':
      return `${supplierName} के ${count} वादे बाकी हैं${
        extra ? `, कुल ${extra}` : ''
      }. ${first.productOrIssue}.`;
    case 'mwr-IN':
      return `${supplierName} रा ${count} हिसाब बाकी है${
        extra ? `, कुल ${extra}` : ''
      }. ${first.productOrIssue}.`;
    case 'kn-IN':
      return `${supplierName} ರವರ ${count} ಬಾಕಿ ಇದೆ${
        extra ? `, ಒಟ್ಟು ${extra}` : ''
      }. ${first.productOrIssue}.`;
    default:
      return `${supplierName} ke ${count} ${count === 1 ? 'promise' : 'promises'} pending hain${
        extra ? `, total ${extra}` : ''
      }. ${first.productOrIssue}, due ${first.expectedSettlement.toLowerCase()}.`;
  }
}

function formatGreetingReply(lang: SpokenLangCode): string {
  switch (lang) {
    case 'mr-IN':
      return 'नमस्कार! आज दुकानाचे काय काम करायचे? तुम्ही नवीन वचन नोंदवू शकता किंवा बाकी हिशोब विचारू शकता.';
    case 'hi-IN':
    case 'mwr-IN':
      return 'नमस्ते! बताइए आज दुकान का क्या काम करना है? आप नया वादा लिखवा सकते हैं या बाकी हिसाब पूछ सकते हैं।';
    default:
      return 'Hello! How can I help at the counter today? You can log a supplier promise, check pending balances, or ask total recovery.';
  }
}
function formatHelpReply(lang: SpokenLangCode): string {
  switch (lang) {
    case 'mr-IN':
      return 'मी ३ कामे करू शकतो: १) सप्लायरचे बाकी किंवा वसुली सांगणे, २) नवीन उधार/नुकसान पर्ची नोंदवणे, आणि ३) दोन्ही एकाच वेळी करणे.';
    case 'hi-IN':
      return 'मैं 3 काम कर सकता हूँ: 1) बाकी या वसूली बताना, 2) नया वादा रिकॉर्ड करना, और 3) दोनों एक साथ करना।';
    default:
      return 'I can do 3 things: 1) Tell you pending balances or total recovery, 2) Log a new supplier promise, or 3) Do both in one sentence.';
  }
}

const BI_DAMAGE_CUES =
  /(?:most|highest|zyada|jyada|jaast|sabse\s+zyada)\s+(?:damag|kharab|nuksan)|damag\w*\s+(?:kaun|kiska|kisne|which|most)|(?:kaun|which)\b.*\bdamag/i;
const BI_SLOWEST_CUES =
  /(?:slowest|most\s+delay|delayed|late|top\s+risk|riskiest|sabse\s+slow|highest\s+pending|who\s+owes\s+(?:me\s+)?the\s+most|sabse\s+zyada\s+(?:baaki|baki|pending|paisa\s+lena)|weakest\s+relationship|needs?\s+(?:a\s+)?reminder|worst\s+(?:supplier|distributor))/i;
const BI_RELIABLE_CUES =
  /(?:most\s+reliable|most\s+trusted|best\s+(?:supplier|distributor)|fastest\s+(?:supplier|settling)|sabse\s+acch|kaun\s*s[ae]\s+(?:distributor|supplier)s?\s+acch|acch[ae]\s+(?:distributor|supplier)|bharosemand|who\s+pays\s+on\s+time)/i;
const BI_HIGHEST_RECOVERED_CUES =
  /(?:highest\s+(?:money|amount|recovered|recovery|payout)|most\s+money\s+(?:received|got|recovered)|who\s+(?:gave|paid)\s+(?:me\s+)?the\s+most|top\s+paying|sabse\s+zyada\s+(?:paisa|paise|vasooli|vasuli|mila|diya)|kisse\s+sabse\s+zyada\s+(?:mila|vasooli))/i;
const BI_SUMMARY_CUES =
  /(?:recovery\s+rate|recovery\s+percent|bi\s+insight|analytics|business\s+summary|leakage\s+breakdown|show\s+my\s+recovery|how\s+is\s+my\s+business|dukaan\s+ka\s+hisab|sabhi\s+distributor|all\s+suppliers?\s+relationship)/i;
const RELATIONSHIP_CUES =
  /\b(?:relationship|relation|rishta|trust|trustworthy|bharosa|bharosemand|how\s+good|kaisa\s+hai|kaisi\s+hai|accha\s+hai)\b|रिश्ता|भरोसा|संबंध|कैसा\s+है/i;

function formatSupplierRelationshipReply(
  lang: SpokenLangCode,
  supplierName: string,
  health: RelationshipHealth,
  pendingSum: number,
  recoveredSum: number,
  unitNote = ''
): string {
  const pendingTxt = [pendingSum > 0 ? formatINR(pendingSum) : '', unitNote].filter(Boolean).join(' + ');
  const recTxt = formatINR(recoveredSum);
  if (lang === 'mr-IN') {
    return health === 'Strong'
      ? `${supplierName} सोबत तुमचे नाते मजबूत आहे. आतापर्यंत ${recTxt} वसुली वेळेवर झाली आहे${pendingTxt ? ` आणि फक्त ${pendingTxt} बाकी आहे.` : '.'}`
      : health === 'Needs Follow-up'
        ? `${supplierName} सोबत थोड्या फॉलो-अपची गरज आहे — ${pendingTxt || 'हिशोब'} बाकी आहे. प्रेमाने WhatsApp रिमाइंडर पाठवा.`
        : `${supplierName} सोबत संबंध चांगले आहेत. ${pendingTxt || 'सक्रिय नोंद'} बाकी आहे, पुढच्या बिलाआधी खात्री करा.`;
  }
  return health === 'Strong'
    ? `${supplierName} के साथ आपका रिश्ता मजबूत है। अब तक ${recTxt} समय पर वसूली हो चुकी है${pendingTxt ? `, और अभी ${pendingTxt} बाकी है।` : '।'}`
    : health === 'Needs Follow-up'
      ? `${supplierName} के साथ प्यार से फॉलो-अप की ज़रूरत है — अभी ${pendingTxt || 'हिसाब'} बाकी है। एक WhatsApp रिमाइंडर भेज दें।`
      : `${supplierName} के साथ आपका रिश्ता ठीक है। अभी ${pendingTxt || 'एक वादा'} बाकी है, अगले बिल से पहले एक बार याद दिला दें।`;
}

function formatRelationshipCue(
  lang: SpokenLangCode,
  health: RelationshipHealth,
  isEnglishOnly: boolean
): string {
  if (isEnglishOnly) {
    if (health === 'Strong') {
      return 'Relationship is Strong — past dues settled smoothly.';
    }
    if (health === 'Needs Follow-up') {
      return 'Needs gentle follow-up — send a polite WhatsApp reminder before it slips.';
    }
    return 'Relationship is steady — confirm politely before clearing the next bill.';
  }
  switch (lang) {
    case 'mr-IN':
      return health === 'Strong'
        ? 'नाते मजबूत आहे — मागील हिशोब वेळेवर झाला आहे.'
        : health === 'Needs Follow-up'
          ? 'थोड्या आठवणीची गरज आहे — प्रेमाने WhatsApp रिमाइंडर पाठवा.'
          : 'संबंध चांगले आहेत — पुढच्या बिलाआधी खात्री करा.';
    case 'hi-IN':
    case 'mwr-IN':
      return health === 'Strong'
        ? 'रिश्ता मजबूत है — पिछला हिसाब समय पर साफ हुआ है।'
        : health === 'Needs Follow-up'
          ? 'प्यार से एक WhatsApp रिमाइंडर भेज दें ताकि हिसाब साफ रहे।'
          : 'रिश्ता अच्छा है — अगले बिल से पहले एक बार याद दिला दें।';
    default:
      return health === 'Strong'
        ? 'Rishta strong hai — pichla hisab time pe clear hua hai.'
        : health === 'Needs Follow-up'
          ? 'Pyaar se ek WhatsApp reminder bhej dein — thoda follow-up zaroori hai.'
          : 'Rishta accha hai — next bill se pehle ek baar confirm kar lein.';
  }
}

export function answerShopQuestion(
  rawText: string,
  snapshot: ShopMemorySnapshot,
  selectedLang: SpokenLangCode = 'en-IN'
): VoiceAnswer | null {
  if (!isMemoryQuestion(rawText)) return null;

  const answerLang = detectSpokenLanguage(rawText, selectedLang);
  const isEnglishOnly = answerLang === 'en-IN' && !HINGLISH_QUERY_CUES.test(rawText);
  const clauses = rawText
    .split(CLAUSE_SPLIT)
    .map((c) => c.trim())
    .filter(Boolean);
  const questionClause = clauses.find((c) => QUESTION_CUES.test(c) || GREETING_CUES.test(c)) ?? rawText;
  const hasFollowUpPromise = clauses.some(
    (c) => c !== questionClause && (INCIDENT_DECLARATION.test(c) || /\d{2,}/.test(c))
  );

  if (GREETING_CUES.test(questionClause)) {
    return {
      headline: 'Saathi Counter Assistant',
      spokenText: formatGreetingReply(answerLang),
      spokenFallback: formatGreetingReply('en-IN'),
      answerLang,
      hasFollowUpPromise,
    };
  }

  if (HELP_CUES.test(questionClause)) {
    return {
      headline: 'What Saathi Can Do',
      spokenText: formatHelpReply(answerLang),
      spokenFallback: formatHelpReply('en-IN'),
      answerLang,
      hasFollowUpPromise,
    };
  }

  const matchedSuppliers = findSuppliersInQuery(
    hasFollowUpPromise ? questionClause : rawText,
    snapshot.suppliers
  );
  const resolvedSuppliers =
    matchedSuppliers.length > 0
      ? matchedSuppliers
      : !RECOVERED_CUES.test(questionClause)
        ? findSuppliersInQuery(rawText, snapshot.suppliers)
        : [];

  if (resolvedSuppliers.length >= 2) {
    const breakdown = resolvedSuppliers.map((sup) => {
      const pendingSum = snapshot.pendingCommitments
        .filter(
          (c) =>
            c.supplierId === sup.id || c.supplierName.toLowerCase() === sup.name.toLowerCase()
        )
        .reduce((s, c) => s + (c.amountPromised ?? 0), 0);
      return { name: sup.name, pendingSum };
    });
    const combinedTotal = breakdown.reduce((s, b) => s + b.pendingSum, 0);
    const partsText = breakdown.map((b) => `${b.name} ${formatINR(b.pendingSum)}`).join(', ');
    const englishMulti = `${partsText}. Combined pending total is ${formatINR(combinedTotal)}.`;
    const localizedMulti =
      answerLang === 'mr-IN'
        ? `${partsText}. एकूण बाकी ${formatINR(combinedTotal)} आहे.`
        : answerLang === 'hi-IN'
          ? `${partsText}। कुल बाकी ${formatINR(combinedTotal)} है।`
          : answerLang === 'kn-IN'
            ? `${partsText}. ಒಟ್ಟು ಬಾಕಿ ${formatINR(combinedTotal)}.`
            : englishMulti;
    return {
      headline: `${breakdown.map((b) => `${b.name} (${formatINR(b.pendingSum)})`).join(' + ')} = ${formatINR(
        combinedTotal
      )}`,
      spokenText: isEnglishOnly ? englishMulti : localizedMulti,
      spokenFallback: englishMulti,
      answerLang,
      hasFollowUpPromise,
    };
  }

  const bi = computeShopBiSummary(
    snapshot.suppliers,
    snapshot.pendingCommitments,
    snapshot.settledCommitments
  );

  if (BI_DAMAGE_CUES.test(questionClause)) {
    const top = bi.mostDamagesSupplier;
    const englishReply = top
      ? `${top.supplierName} has the most damage claims (${top.damageCount}, ${formatINR(
          top.damageAmount
        )}). ${top.healthReason}.`
      : 'No damage claims recorded yet.';
    const hindiReply = top
      ? `सबसे ज़्यादा डैमेज क्लेम ${top.supplierName} के हैं (${top.damageCount} मामले, ${formatINR(
          top.damageAmount
        )})। अगले बिल पर ध्यान रखें।`
      : 'अभी तक कोई डैमेज क्लेम दर्ज नहीं है।';
    return {
      headline: top
        ? `Most Damages: ${top.supplierName} (${formatINR(top.damageAmount)})`
        : 'Most Damages: None yet',
      spokenText: isEnglishOnly ? englishReply : hindiReply,
      spokenFallback: englishReply,
      answerLang,
      hasFollowUpPromise,
      matchedSupplierName: top?.supplierName,
    };
  }

  if (BI_HIGHEST_RECOVERED_CUES.test(questionClause)) {
    const topRec = bi.highestRecoveredSupplier;
    const englishReply = topRec
      ? `The highest money you have recovered is ${formatINR(topRec.recoveredAmount)} from ${
          topRec.supplierName
        } (${topRec.settledCount} settled). Relationship is ${topRec.health}.`
      : 'No recovered payments recorded yet.';
    const hindiReply = topRec
      ? `सबसे ज़्यादा वसूली ${topRec.supplierName} से ${formatINR(
          topRec.recoveredAmount
        )} की हुई है (${topRec.settledCount} हिसाब पूरे)। इनके साथ आपका रिश्ता ${
          topRec.health === 'Strong' ? 'मजबूत' : 'अच्छा'
        } है।`
      : 'अभी तक कोई वसूली दर्ज नहीं हुई है।';
    return {
      headline: topRec
        ? `Highest Recovered: ${topRec.supplierName} (${formatINR(topRec.recoveredAmount)})`
        : 'Highest Recovered: ₹0',
      spokenText: isEnglishOnly ? englishReply : hindiReply,
      spokenFallback: englishReply,
      answerLang,
      hasFollowUpPromise,
      matchedSupplierName: topRec?.supplierName,
    };
  }

  if (BI_SLOWEST_CUES.test(questionClause)) {
    const slow = bi.slowestSupplier ?? bi.topRiskSupplier;
    const englishReply = slow
      ? `${slow.supplierName} is your slowest pending account — ${formatINR(
          slow.pendingAmount
        )} open for ${slow.oldestPendingDays} days. ${slow.healthReason}.`
      : 'All supplier accounts are clear right now.';
    const hindiReply = slow
      ? `सबसे ज़्यादा देर से बाकी ${slow.supplierName} का है — ${formatINR(
          slow.pendingAmount
        )} पिछले ${slow.oldestPendingDays} दिनों से बाकी है। प्यार से एक रिमाइंडर भेज दें।`
      : 'अभी किसी भी सप्लायर का हिसाब अटका नहीं है।';
    return {
      headline: slow
        ? `Slowest / Top Risk: ${slow.supplierName} (${formatINR(slow.pendingAmount)}, ${slow.oldestPendingDays}d)`
        : 'Slowest Supplier: None',
      spokenText: isEnglishOnly ? englishReply : hindiReply,
      spokenFallback: englishReply,
      answerLang,
      hasFollowUpPromise,
      matchedSupplierName: slow?.supplierName,
    };
  }

  if (BI_RELIABLE_CUES.test(questionClause)) {
    const rel = bi.mostReliableSupplier;
    const englishReply = rel
      ? `${rel.supplierName} is your most reliable distributor — ${rel.settledCount} settled (${formatINR(
          rel.recoveredAmount
        )} recovered), relationship is ${rel.health}.`
      : 'No settled supplier history yet.';
    const hindiReply = rel
      ? `आपके सबसे अच्छे और भरोसेमंद डिस्ट्रीब्यूटर ${rel.supplierName} हैं — उन्होंने ${formatINR(
          rel.recoveredAmount
        )} के ${rel.settledCount} हिसाब समय पर पूरे किए हैं, रिश्ता मजबूत है।`
      : 'अभी तक किसी डिस्ट्रीब्यूटर का पूरा हुआ हिसाब दर्ज नहीं है।';
    return {
      headline: rel
        ? `Best / Most Reliable: ${rel.supplierName} (${rel.health})`
        : 'Most Reliable: No history yet',
      spokenText: isEnglishOnly ? englishReply : hindiReply,
      spokenFallback: englishReply,
      answerLang,
      hasFollowUpPromise,
      matchedSupplierName: rel?.supplierName,
    };
  }

  if (BI_SUMMARY_CUES.test(questionClause)) {
    const riskPart = bi.topRiskSupplier
      ? `Top pending is ${bi.topRiskSupplier.supplierName} (${formatINR(
          bi.topRiskSupplier.pendingAmount
        )}).`
      : 'No pending risk right now.';
    const englishReply = `Recovery rate is ${bi.recoveryRatePct}% (${formatINR(
      bi.totalRecovered
    )} recovered vs ${formatINR(bi.totalPending)} pending). Top leakage is ${
      bi.leakage.topCategoryLabel
    }. ${riskPart}`;
    const hindiReply = `आपका रिकवरी रेट ${bi.recoveryRatePct} प्रतिशत है — ${formatINR(
      bi.totalRecovered
    )} वसूल हुए और ${formatINR(bi.totalPending)} बाकी हैं। सबसे बड़ा नुकसान ${
      bi.leakage.topCategoryLabel
    } में है।`;
    return {
      headline: `Recovery Rate: ${bi.recoveryRatePct}% · Top Leakage: ${bi.leakage.topCategoryLabel}`,
      spokenText: isEnglishOnly ? englishReply : hindiReply,
      spokenFallback: englishReply,
      answerLang,
      hasFollowUpPromise,
    };
  }

  const matchedSupplier = resolvedSuppliers[0];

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
    const supplierBi = bi.supplierStats.find(
      (s) => s.supplierName.toLowerCase() === matchedSupplier.name.toLowerCase()
    );
    const health = supplierBi?.health ?? 'Watch';
    const relCueEn = formatRelationshipCue(answerLang, health, true);
    const relCueLocal = formatRelationshipCue(answerLang, health, isEnglishOnly);

    if (supplierPending.length === 0) {
      const englishReply = `${matchedSupplier.name} has zero pending balance (${formatINR(
        recoveredSum
      )} recovered). ${relCueEn}`;
      return {
        headline: `${matchedSupplier.name}: ₹0 pending · ${health}`,
        spokenText: isEnglishOnly
          ? englishReply
          : `${formatSupplierZeroReply(answerLang, matchedSupplier.name, recoveredSum)} ${relCueLocal}`,
        spokenFallback: englishReply,
        answerLang,
        hasFollowUpPromise,
        matchedSupplierName: matchedSupplier.name,
      };
    }

    const first = supplierPending[0];
    const unitItems = supplierPending
      .filter((c) => !(c.amountPromised && c.amountPromised > 0))
      .map((c) => c.quantity || c.commitmentText)
      .filter(Boolean);
    const unitNote = unitItems.join(', ');
    const summaryParts = [pendingSum > 0 ? formatINR(pendingSum) : '', unitNote].filter(Boolean);
    const summaryLabel = summaryParts.join(' + ');
    const isRelOnly = RELATIONSHIP_CUES.test(questionClause);
    const englishReply = isRelOnly
      ? `Your relationship with ${matchedSupplier.name} is ${health}. ${
          supplierBi?.healthReason ?? ''
        } (${summaryLabel || `${supplierPending.length} open`} pending, ${formatINR(
          recoveredSum
        )} recovered).`
      : `${matchedSupplier.name} has ${supplierPending.length} open ${
          supplierPending.length === 1 ? 'promise' : 'promises'
        }${summaryLabel ? ` (${summaryLabel})` : ''}. ${
          first.productOrIssue
        }, due ${first.expectedSettlement.toLowerCase()}. ${relCueEn}`;
    return {
      headline: `${matchedSupplier.name}: ${
        summaryLabel || `${supplierPending.length} open`
      } pending · ${health}`,
      spokenText: isEnglishOnly
        ? englishReply
        : isRelOnly
          ? formatSupplierRelationshipReply(
              answerLang,
              matchedSupplier.name,
              health,
              pendingSum,
              recoveredSum,
              unitNote
            )
          : `${formatSupplierPendingReply(
              answerLang,
              matchedSupplier.name,
              supplierPending.length,
              pendingSum,
              first,
              unitNote
            )} ${relCueLocal}`,
      spokenFallback: englishReply,
      answerLang,
      hasFollowUpPromise,
      matchedSupplierName: matchedSupplier.name,
    };
  }

  if (RECOVERED_CUES.test(questionClause)) {
    const englishReply = `Total recovered so far is ${formatINR(
      snapshot.totalRecoveredAmount
    )} across ${snapshot.settledCommitments.length} settled ${
      snapshot.settledCommitments.length === 1 ? 'promise' : 'promises'
    }.`;
    return {
      headline: `Total Recovered: ${formatINR(snapshot.totalRecoveredAmount)}`,
      spokenText: isEnglishOnly
        ? englishReply
        : formatRecoveredReply(
            answerLang,
            snapshot.totalRecoveredAmount,
            snapshot.settledCommitments.length
          ),
      spokenFallback: englishReply,
      answerLang,
      hasFollowUpPromise,
    };
  }

  if (snapshot.pendingCommitments.length === 0) {
    const englishReply = 'All supplier accounts are settled. Nothing is pending right now.';
    return {
      headline: 'All Clear — ₹0 pending',
      spokenText: isEnglishOnly ? englishReply : formatAllClearReply(answerLang),
      spokenFallback: englishReply,
      answerLang,
      hasFollowUpPromise,
    };
  }

  const topNames = Array.from(
    new Set(snapshot.pendingCommitments.map((c) => c.supplierName))
  ).slice(0, 3);
  const englishTotalReply = `You have ${snapshot.pendingCommitments.length} open ${
    snapshot.pendingCommitments.length === 1 ? 'promise' : 'promises'
  } totaling ${formatINR(snapshot.totalPendingAmount)} from ${topNames.join(', ')}.`;

  return {
    headline: `Total Pending: ${formatINR(snapshot.totalPendingAmount)} (${
      snapshot.pendingCommitments.length
    } open)`,
    spokenText: isEnglishOnly
      ? englishTotalReply
      : formatTotalPendingReply(
          answerLang,
          snapshot.pendingCommitments.length,
          snapshot.totalPendingAmount,
          topNames
        ),
    spokenFallback: englishTotalReply,
    answerLang,
    hasFollowUpPromise,
  };
}

export type VoiceActionCommand =
  | { type: 'navigate'; tab: 'home' | 'pending' | 'suppliers' | 'analytics'; spokenReply: string }
  | { type: 'remind_supplier'; supplierName: string; spokenReply: string }
  | { type: 'settle_supplier'; supplierName: string; spokenReply: string }
  | { type: 'before_you_pay'; supplierName?: string; spokenReply: string };

export function parseVoiceCommand(
  rawText: string,
  snapshot: ShopMemorySnapshot
): VoiceActionCommand | null {
  const text = rawText.trim();
  if (!text || /\d{2,}/.test(text)) return null;

  const lower = text.toLowerCase();
  const matchedSupplier = findSupplierInQuery(text, snapshot.suppliers);

  if (/\b(?:remind|whatsapp|message|bhejo|yaad)\b/i.test(lower) && matchedSupplier) {
    return {
      type: 'remind_supplier',
      supplierName: matchedSupplier.name,
      spokenReply: `Opening WhatsApp reminder for ${matchedSupplier.name}.`,
    };
  }

  if (
    /\b(?:settle|clear\s+hisab|mark\s+settled|settled|hisab\s+clear)\b/i.test(lower) &&
    matchedSupplier
  ) {
    return {
      type: 'settle_supplier',
      supplierName: matchedSupplier.name,
      spokenReply: `Opening settlement for ${matchedSupplier.name}.`,
    };
  }

  if (/\b(?:before\s+you\s+pay|bill\s+aaya|counter\s+check|pay\s+check)\b/i.test(lower)) {
    const supName = matchedSupplier?.name;
    const pendingForSup = supName
      ? snapshot.pendingCommitments
          .filter((c) => c.supplierName.toLowerCase() === supName.toLowerCase())
          .reduce((s, c) => s + (c.amountPromised ?? 0), 0)
      : snapshot.totalPendingAmount;
    return {
      type: 'before_you_pay',
      supplierName: supName,
      spokenReply: supName
        ? `Deduct ${formatINR(pendingForSup)} from ${supName} before paying.`
        : `Total ${formatINR(pendingForSup)} pending across open promises before paying.`,
    };
  }

  if (/\b(?:open|show|go\s+to|dikhao)\s+(?:pending|ledger)\b/i.test(lower)) {
    return {
      type: 'navigate',
      tab: 'pending',
      spokenReply: 'Opening Pending ledger.',
    };
  }

  if (/\b(?:open|show|go\s+to|dikhao)\s+(?:suppliers?|distributors?)\b/i.test(lower)) {
    return {
      type: 'navigate',
      tab: 'suppliers',
      spokenReply: 'Opening Suppliers list.',
    };
  }

  if (/\b(?:open|show|go\s+to|dikhao)\s+(?:analytics|bi|insights?|relationships?)\b/i.test(lower)) {
    return {
      type: 'navigate',
      tab: 'analytics',
      spokenReply: 'Opening Analytics and Supplier Relationships.',
    };
  }

  return null;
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
