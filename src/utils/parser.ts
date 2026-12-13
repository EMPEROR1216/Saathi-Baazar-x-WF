import { CommitmentDraft, CommitmentType, MissingFieldKey, Supplier } from '../types';

const HINDI_NUMBER_WORDS: Record<string, string> = {
  ek: '1',
  do: '2',
  doh: '2',
  teen: '3',
  char: '4',
  chaar: '4',
  paanch: '5',
  panch: '5',
  chhe: '6',
  che: '6',
  saat: '7',
  aath: '8',
  nau: '9',
  das: '10',
  gyarah: '11',
  barah: '12',
  pandrah: '15',
  bees: '20',
  pachees: '25',
  tees: '30',
  chalis: '40',
  pachaas: '50',
  sau: '100',
  one: '1',
  two: '2',
  three: '3',
  four: '4',
  five: '5',
  six: '6',
  seven: '7',
  eight: '8',
  nine: '9',
  ten: '10',
  twenty: '20',
  fifty: '50',
  एक: '1',
  दोन: '2',
  दो: '2',
  तीन: '3',
  चार: '4',
  पाच: '5',
  पाँच: '5',
  सहा: '6',
  छह: '6',
  सात: '7',
  आठ: '8',
  नऊ: '9',
  नौ: '9',
  दहा: '10',
  दस: '10',
  वीस: '20',
  पच्चीस: '25',
  पंचवीस: '25',
  तीस: '30',
  चाळीस: '40',
  चालीस: '40',
  पन्नास: '50',
  पचास: '50',
  साठ: '60',
  सत्तर: '70',
  अस्सी: '80',
  ऐंशी: '80',
  नब्बे: '90',
  नव्वद: '90',
  अकरा: '11',
  ग्यारह: '11',
  बारा: '12',
  बारह: '12',
  तेरा: '13',
  तेरह: '13',
  चौदा: '14',
  चौदह: '14',
  पंधरा: '15',
  पंद्रह: '15',
  सोळा: '16',
  सोलह: '16',
  सतरा: '17',
  सत्रह: '17',
  अठरा: '18',
  अठारह: '18',
  एकोणीस: '19',
  उन्नीस: '19',
  बावीस: '22',
  बाईस: '22',
  पस्तीस: '35',
  पैंतीस: '35',
  पंचेचाळीस: '45',
  पैंतालीस: '45',
  शंभर: '100',
  सौ: '100',
  दोनशे: '200',
  तीनशे: '300',
  चारशे: '400',
  पाचशे: '500',
  सहाशे: '600',
  सातशे: '700',
  आठशे: '800',
  नऊशे: '900',
  हजार: '1000',
};

const UNIT_PATTERN =
  'cartons?|carton|boxes?|box|packets?|packet|packs?|pack|pcs|pieces?|piece|bottles?|bottle|pouches?|pouch|cases?|case|bags?|bag|jars?|jar|petis?|peti|boris?|bori|dabbas?|dabba|tins?|tin|crates?|crate|kg|kgs|kilos?|kilo|litres?|liters?|ltr';

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i += 1) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j += 1) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

function normalizeNumbers(text: string): string {
  const phoneticFixed = text
    .replace(/(?:शर्मा|शर्माजी)(?:चे|जी|ला|चा|ची|कडे|कडून|से|का|की|के)?/g, 'Sharma')
    .replace(/(?:गुप्ता|गुप्ताजी)(?:चे|जी|ला|चा|ची|कडे|कडून|से|का|की|के)?/g, 'Gupta')
    .replace(/(?:बालाजी)(?:चे|जी|ला|चा|ची|कडे|कडून|से|का|की|के)?/g, 'Balaji')
    .replace(/(?:पटेल)(?:चे|जी|ला|चा|ची|कडे|कडून|से|का|की|के)?/g, 'Patel')
    .replace(/(?:अग्रवाल)(?:चे|जी|ला|चा|ची|कडे|कडून|से|का|की|के)?/g, 'Agrawal')
    .replace(/(?:पाटील)(?:चे|जी|ला|चा|ची|कडे|कडून|से|का|की|के)?/g, 'Patil')
    .replace(/(?:रमेश)(?:चे|जी|ला|चा|ची|कडे|कडून|से|का|की|के)?/g, 'Ramesh')
    .replace(/(?:सुरेश|सूरज)(?:चे|जी|ला|चा|ची|कडे|कडून|से|का|की|के)?/g, 'Suresh')
    .replace(/\bsuraj\b/gi, 'Suresh')
    .replace(/ಶರ್ಮಾ(?:ಜಿ|ದು|ರವರ)?/g, 'Sharma')
    .replace(/(?:ಗುಪ್ತಾ|ಕುಪ್ತ)(?:ಜಿ|ದು|ರವರ)?/g, 'Gupta')
    .replace(/ಬಾಲಾಜಿ(?:ದು|ರವರ)?/g, 'Balaji')
    .replace(/ಪಟೇಲ್(?:ದು|ರವರ)?/g, 'Patel')
    .replace(/ರಮೇಶ್(?:ಜಿ|ದು|ರವರ)?/g, 'Ramesh')
    .replace(/ಸುರೇಶ್(?:ಜಿ|ದು|ರವರ)?/g, 'Suresh')
    .replace(/શર્મા(?:જી|ના|ની|નું)?/g, 'Sharma')
    .replace(/ગુપ્તા(?:જી|ના|ની|નું)?/g, 'Gupta')
    .replace(/બાલાજી(?:ના|ની|નું)?/g, 'Balaji')
    .replace(/પટેલ(?:ના|ની|નું)?/g, 'Patel')
    .replace(/રમેશ(?:ભાઈ|જી|ના)?/g, 'Ramesh')
    .replace(/સુરેશ(?:ભાઈ|જી|ના)?/g, 'Suresh')
    .replace(/சர்மா/g, 'Sharma')
    .replace(/குப்தா/g, 'Gupta')
    .replace(/பாலாஜி/g, 'Balaji')
    .replace(/ரமேஷ்/g, 'Ramesh')
    .replace(/சுரேஷ்/g, 'Suresh')
    .replace(/శర్మ/g, 'Sharma')
    .replace(/గుప్తా/g, 'Gupta')
    .replace(/బాలాజీ/g, 'Balaji')
    .replace(/రమేష్/g, 'Ramesh')
    .replace(/సురేష్/g, 'Suresh')
    .replace(/ശർമ്മ/g, 'Sharma')
    .replace(/ഗുപ്ത/g, 'Gupta')
    .replace(/ബാലാജി/g, 'Balaji')
    .replace(/രമേഷ്/g, 'Ramesh')
    .replace(/സുരേഷ്/g, 'Suresh')
    .replace(/শর্মা/g, 'Sharma')
    .replace(/গুপ্তা/g, 'Gupta')
    .replace(/বালাজি/g, 'Balaji')
    .replace(/রমেশ/g, 'Ramesh')
    .replace(/সুরেশ/g, 'Suresh')
    .replace(/ଶର୍ମା/g, 'Sharma')
    .replace(/ଗୁପ୍ତା/g, 'Gupta')
    .replace(/ବାଲାଜୀ/g, 'Balaji')
    .replace(/ରମେଶ/g, 'Ramesh')
    .replace(/ସୁରେଶ/g, 'Suresh')
    .replace(
      /डिस्ट्रीब्यूटर|डिस्टीब्यूटर|ಡಿಸ್ಟ್ರಿಬ್ಯೂಟರ್|ડિસ્ટ્રિબ્યુટર|டிஸ்ட்ரிபியூட்டர்|డిస్ట్రిబ్యూటర్|ഡിസ്ട്രിബ്യൂട്ടർ|ডিস্ট্রিবিউটর/g,
      'Distributor'
    )
    .replace(/होलसेल|ಹೋಲ್‌ಸೇಲ್|હોલસેલ/g, 'Wholesale')
    .replace(/ट्रेडर्स|ಟ್ರೇಡರ್ಸ್|ટ્રેડર્સ/g, 'Traders')
    .replace(/नेक्स्ट\s*(?:ऑर्डर|आर्डर)/g, 'next order')
    .replace(/ಮುಂದಿನ\s*ಆರ್ಡರ್/g, 'next order')
    .replace(/नेक्स्ट\s*बिल/g, 'next bill')
    .replace(/नेक्स्ट\s*मंथ/g, 'next month')
    .replace(/(?:डैमेज|डैमेज्ड)|ಡ್ಯಾಮೇಜ್|ಹಾನಿ/g, 'damaged')
    .replace(/(?:ऐड|एक्स्ट्रा|जास्त)/g, 'extra')
    .replace(/ಉಚಿತ|ಫ್ರೀ/g, 'free')
    .replace(/ಕಡಿಮೆ/g, 'short')
    .replace(/मिसिंग/g, 'missing')
    .replace(/(?:कॉटन|कार्टन|कॉर्टन)|ಕಾರ್ಟನ್|ಪೆಟ್ಟಿಗೆ/g, 'cartons')
    .replace(/(?:पॅकेट|पैकेट)/g, 'packets')
    .replace(/(?:पेटी|पेट्या)/g, 'peti')
    .replace(/(?:डब्बा|डब्बे)/g, 'dabba')
    .replace(/(?:बोरी|बोऱ्या)/g, 'bori')
    .replace(/टिन/g, 'tin')
    .replace(/(?:रुपये|रुपया)|ರೂಪಾಯಿ/g, 'rupees')
    .replace(
      /देणार\s*आहे|देतील|करणार\s*आहे|कर\s*देंगे|दे\s*देंगे|एडजस्ट|एडजेस्ट|ಕೊಡುತ್ತೇನೆ|ಅಡ್ಜಸ್ಟ್|એડજસ્ટ|அட்ஜஸ்ட்|అడ్జస్ట్/g,
      'adjust'
    )
    .replace(/(?:दीड|डेढ़)\s*हजार/g, '1500')
    .replace(/(?:अडीच|ढाई)\s*हजार/g, '2500')
    .replace(/साडे\s*(तीन|चार|पाच|पाँच|सहा|सात|आठ|नऊ|दहा)\s*हजार/g, (_, w) => {
      const base = Number(HINDI_NUMBER_WORDS[w] ?? 0);
      return base > 0 ? String(base * 1000 + 500) : _;
    })
    .replace(/(?:दोन|दो)\s*सौ/g, '200')
    .replace(/तीन\s*सौ/g, '300')
    .replace(/चार\s*सौ/g, '400')
    .replace(/(?:पाच|पाँच)\s*सौ/g, '500')
    .replace(/(?:सहा|छह)\s*सौ/g, '600')
    .replace(/सात\s*सौ/g, '700')
    .replace(/आठ\s*सौ/g, '800')
    .replace(/नौ\s*सौ/g, '900')
    .replace(/\b(?:parle\s*ji|parli\s*ji|paale\s*ji|pale\s*ji|pali\s*ji|parle\s*g|parli\s*g|paale\s*g|parley\s*g|parlis\s*giga?)(?:'s)?\b/gi, 'Parle-G')
    .replace(/\b(?:britania|britaniya)\b/gi, 'Britannia')
    .replace(/\b(?:maggie|maagi|magi)\b/gi, 'Maggi')
    .replace(/\b(?:forchun|forchune)\b/gi, 'Fortune')
    .replace(/\btata\s+namak\b/gi, 'Tata Salt')
    .replace(/\b(?:kattan|kathan|kaaton|kaatun|karton|curtain)s?\b/gi, (m) =>
      m.toLowerCase().endsWith('s') ? 'cartons' : 'carton'
    )
    .replace(/\b(?:rupee|rupaiye)\b/gi, 'rupees');

  const wordsNormalized = phoneticFixed.replace(
    new RegExp(`(^|\\s)(${Object.keys(HINDI_NUMBER_WORDS).join('|')})(?=\\s|$)`, 'gi'),
    (match, prefix, word) => {
      const mapped = HINDI_NUMBER_WORDS[word.toLowerCase()] ?? HINDI_NUMBER_WORDS[word];
      return mapped ? `${prefix}${mapped}` : match;
    }
  );

  // Combine `<1..50> हजार` (up to 50,000), strip thousands commas (`3,000` -> `3000`), and strip commas before units (`2, cartons` -> `2 cartons`)
  return wordsNormalized
    .replace(/(\d),(?=\d{3}\b)/g, '$1')
    .replace(/\b([1-9]|[1-4]\d|50)\s+1000(?:\s+([1-9]00))?\b/g, (_, k, h) =>
      String(Number(k) * 1000 + (h ? Number(h) : 0))
    )
    .replace(/\b([1-9]\d{3,4})\s+([1-9]00)\b/g, (_, k, h) => String(Number(k) + Number(h)))
    .replace(new RegExp(`(\\d+)\\s*,\\s*(${UNIT_PATTERN})`, 'gi'), '$1 $2');
}

function titleCase(value: string): string {
  return value
    .trim()
    .split(/\s+/)
    .map((word) => {
      if (word.includes('-')) {
        return word
          .split('-')
          .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : part))
          .join('-');
      }
      return word ? word[0].toUpperCase() + word.slice(1) : word;
    })
    .join(' ');
}

function findMatchedSupplier(normalizedText: string, suppliers: Supplier[]): Supplier | undefined {
  const lower = normalizedText.toLowerCase();
  const direct = suppliers.find((s) => lower.includes(s.name.toLowerCase()));
  if (direct) return direct;

  // Match core name without trailing Distributor(s)/Wholesale/Agency/Traders
  for (const supplier of suppliers) {
    const stem = supplier.name
      .toLowerCase()
      .replace(/\b(distributors?|wholesalers?|wholesale|traders?|agencies|agency)\b/g, '')
      .trim();
    if (stem.length >= 3 && lower.includes(stem)) {
      return supplier;
    }
  }

  // Match by known salesperson name if unique
  for (const supplier of suppliers) {
    const contact = supplier.contactName.toLowerCase().trim();
    if (
      contact &&
      contact !== 'sales representative' &&
      contact.length >= 3 &&
      new RegExp(`\\b${contact.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(lower)
    ) {
      return supplier;
    }
  }

  // Fuzzy phonetic match against supplier stems (e.g. "Shrama", "Balajee", "Guptha")
  const tokens = lower.split(/[^a-z0-9]+/).filter((w) => w.length >= 5);
  for (const supplier of suppliers) {
    const stem = supplier.name
      .toLowerCase()
      .replace(/\b(distributors?|wholesalers?|wholesale|traders?|agencies|agency)\b/g, '')
      .trim();
    if (stem.length < 4) continue;
    for (const token of tokens) {
      const dist = levenshtein(token, stem);
      if (dist <= 2 && dist / Math.max(token.length, stem.length) <= 0.34) {
        return supplier;
      }
    }
  }

  return undefined;
}

function extractSupplierName(text: string, matchedSupplier?: Supplier): string {
  if (matchedSupplier) return matchedSupplier.name;

  const patterns = [
    /\b([a-z][a-z.'-]*(?:\s+[a-z][a-z.'-]*)?)\s+(distributors?|wholesale|wholesalers?|traders?|agencies|agency|enterprises?|suppliers?)\b/i,
    /\b([a-z][a-z.'-]*(?:\s+[a-z][a-z.'-]*)?)\s+(?:se|ke|ka|ki)\s+(?:maal|order|bill)\b/i,
    /^([a-z][a-z.'-]{2,}(?:\s+[a-z][a-z.'-]{2,})?)\s*[-–—:]/i,
  ];

  for (const pattern of patterns) {
    const m = text.match(pattern);
    if (m) {
      const cleanedName = m[1]
        .replace(/^(?:about|for|from|to|the|my|of|regarding|example|like|and|aur|also|aani|ke|ka|ki|se|ne)\s+/i, '')
        .trim();
      if (!cleanedName) continue;
      const candidate = m[2] ? `${cleanedName} ${m[2]}` : cleanedName;
      if (!/^(unhone|salesman|bhai|aaj|kal|maine|hamne|next|agle|they|he|she)$/i.test(cleanedName)) {
        return titleCase(candidate);
      }
    }
  }

  return '';
}

function extractSalesperson(text: string, matchedSupplier?: Supplier): string {
  const bhaiMatch = text.match(/\b([a-z]{3,})\s+(?:bhai|ji|sir|sahab)\b/i);
  if (bhaiMatch) {
    const candidate = titleCase(bhaiMatch[1]);
    if (!/^(Aaj|Kal|Mera|Hamara|Koi)$/i.test(candidate)) {
      return candidate;
    }
  }

  if (/\bsalesman\b|\bsales\s*rep(?:resentative)?\b/i.test(text)) {
    return matchedSupplier?.contactName || 'Sales representative';
  }

  if (
    matchedSupplier?.contactName &&
    matchedSupplier.contactName.toLowerCase() !== 'sales representative'
  ) {
    return matchedSupplier.contactName;
  }

  return '';
}

function extractAmount(text: string): string {
  const hasCorrection = /\b(?:nahi|nahin|not|sorry|actually|matlab)\b|नहीं/i.test(text);
  const patterns = [
    /(?:₹|rs\.?|inr)\s*(\d+(?:\.\d{1,2})?)/gi,
    /(\d+(?:\.\d{1,2})?)\s*(?:rupaye|rupees?|rs\.?|\/-)/gi,
  ];
  for (const pattern of patterns) {
    const matches = [...text.matchAll(pattern)];
    if (matches.length > 0) {
      const picked = hasCorrection ? matches[matches.length - 1] : matches[0];
      if (picked?.[1]) return picked[1];
    }
  }

  // Bare 2–5 digit amount (10..50000) not followed by a stock unit or part of a date like 7/12
  const unitAfterRegex = new RegExp(`^\\s*(?:${UNIT_PATTERN})\\b`, 'i');
  const bareMatches = [...text.matchAll(/(?<![/-])\b(\d{2,5})\b(?![/-])/g)].filter((m) => {
    const val = Number(m[1]);
    if (val < 10 || val > 50000) return false;
    const after = text.slice((m.index ?? 0) + m[0].length);
    return !unitAfterRegex.test(after);
  });
  if (bareMatches.length > 0) {
    const picked = hasCorrection ? bareMatches[bareMatches.length - 1] : bareMatches[0];
    if (picked?.[1]) return picked[1];
  }

  return '';
}

function detectType(text: string): CommitmentType {
  if (/\bfree\b|\bmuft\b|\bscheme\b|\bextra\b|\bbonus\b|मोफत/i.test(text)) {
    return 'free_scheme';
  }
  if (
    /\bdamaged?\b|\btut|toot|\bphat|\bleak|\bkharaab|\bkharab|\bexpired|\bspoiled|\bkaatla\b|खराब|फुटल|तुटल|नुकसान/i.test(
      text
    )
  ) {
    return 'damage_adjustment';
  }
  if (/\bkam\b|\bshort(?:age)?\b|\bmissing\b|\bnahi\s+aay|\bnahin\s+aay|कमी/i.test(text)) {
    return 'shortage_credit';
  }
  if (/\bdiscount\b|\bchhoot\b|\bless\b|\bdeduct|वजा|कापले|सूट/i.test(text)) {
    return 'discount';
  }
  return 'other';
}

function extractExpectedSettlement(text: string, now: Date = new Date()): string {
  if (/\bnext\s+order\b|\bagle\s+order\b|\bpudhchya\s+order\b|पुढच्या\s+ऑर्डर/i.test(text)) {
    return 'Next order';
  }
  if (/\bnext\s+delivery\b|\bagli\s+delivery\b/i.test(text)) return 'Next delivery';
  if (/\bnext\s+bill\b|\bagle\s+bill\b|पुढच्या\s+बिलात/i.test(text)) return 'Next bill';
  if (/\bnext\s+month\b|\bagle\s+mahine\b|\bpudhcya\s+mahinyat\b|पुढच्या\s+महिन्यात/i.test(text)) {
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    return nextMonth.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
  }
  if (/\bnext\s+week\b|\bagle\s+hafte\b|पुढच्या\s+आठवड्यात/i.test(text)) return 'Next week';
  if (/\bkal\b|\btomorrow\b|\budya\b|उद्या/i.test(text)) {
    const tmr = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    return `Tomorrow (${tmr.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })})`;
  }
  if (/\baaj\b|\btoday\b|\bhour\s+ago\b|\bghante\s+pehle\b|आज/i.test(text)) {
    return `Today (${now.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })})`;
  }
  if (/\bagli\s+baar\b|\bnext\s+time\b/i.test(text)) return 'Next visit';
  return '';
}

function extractQuantityAndIssue(
  text: string,
  type: CommitmentType
): { quantity: string; productOrIssue: string } {
  const qtyProductRegex = new RegExp(
    `(\\d+)\\s+([a-z0-9-]+(?:\\s+[a-z0-9-]+){0,2}?)\\s+(?:ke\\s+)?(${UNIT_PATTERN})`,
    'i'
  );
  const qtyUnitFirstRegex = new RegExp(
    `(\\d+)\\s+(${UNIT_PATTERN})\\s+([a-z0-9-]+(?:\\s+[a-z0-9-]+){0,2})`,
    'i'
  );
  const qtySimpleRegex = new RegExp(`(\\d+)\\s+(${UNIT_PATTERN})`, 'i');

  const stopWords = new Set(['se', 'ke', 'ka', 'ki', 'mein', 'me', 'par', 'pe', 'hai', 'hain', 'order']);

  // Prefer quantity explicitly tied to damaged/shortage keywords (e.g. "20 carton order, 2 carton damaged")
  if (type === 'damage_adjustment' || type === 'shortage_credit') {
    const issueQtyRegex = new RegExp(
      `(\\d+)\\s+(${UNIT_PATTERN})\\s+(?:damaged?|kharab|kharaab|toot|tut|short|kam)\\b`,
      'i'
    );
    const issueMatch = text.match(issueQtyRegex);
    if (issueMatch) {
      const count = issueMatch[1];
      const rawUnit = issueMatch[2];
      const unit = Number(count) > 1 && !rawUnit.endsWith('s') ? `${rawUnit}s` : rawUnit;
      const suffix = type === 'damage_adjustment' ? 'damaged' : 'short';
      return { quantity: `${count} ${unit}`, productOrIssue: `${count} ${unit} ${suffix}` };
    }
  }

  const m1 = text.match(qtyProductRegex);
  if (m1) {
    const count = m1[1];
    const rawProduct = m1[2]
      .split(/\s+/)
      .filter((w) => !stopWords.has(w.toLowerCase()))
      .join(' ');
    const unit = m1[3];
    if (rawProduct) {
      const normalizedUnit =
        Number(count) > 1 && !unit.endsWith('s') ? `${unit}s` : unit;
      const qty = `${count} ${rawProduct} ${normalizedUnit}`.replace(/\s+/g, ' ').trim();
      if (type === 'damage_adjustment') {
        return { quantity: `${count} ${normalizedUnit}`, productOrIssue: `${qty} damaged` };
      }
      if (type === 'shortage_credit') {
        return { quantity: `${count} ${normalizedUnit}`, productOrIssue: `${qty} short` };
      }
      if (type === 'free_scheme') {
        return { quantity: `${count} ${normalizedUnit}`, productOrIssue: `${qty} scheme` };
      }
      return { quantity: `${count} ${normalizedUnit}`, productOrIssue: qty };
    }
  }

  // Handle "20 carton liye ... 2 carton free"
  const allSimpleMatches = [...text.matchAll(new RegExp(`(\\d+)\\s+(${UNIT_PATTERN})(\\s+free)?`, 'gi'))];
  if (type === 'free_scheme' && allSimpleMatches.length > 0) {
    const freeMatch = allSimpleMatches.find((m) => Boolean(m[3])) || allSimpleMatches[allSimpleMatches.length - 1];
    const orderMatch = allSimpleMatches.length > 1 ? allSimpleMatches[0] : undefined;
    const freeCount = freeMatch[1];
    const freeUnit =
      Number(freeCount) > 1 && !freeMatch[2].endsWith('s') ? `${freeMatch[2]}s` : freeMatch[2];
    const quantity = `${freeCount} ${freeUnit} free`;
    const productOrIssue = orderMatch
      ? `${orderMatch[1]} ${orderMatch[2]} order — ${quantity} scheme`
      : `Free stock scheme (${quantity})`;
    return { quantity, productOrIssue };
  }

  const m2 = text.match(qtyUnitFirstRegex);
  if (m2 && !/^(damaged|free|kam|short|liye|aaye|mile|hain|hai|adjust)$/i.test(m2[3].split(/\s+/)[0])) {
    const count = m2[1];
    const unit = m2[2];
    const product = m2[3].replace(/\b(kam|damaged|free|liye|aaye|hain|hai)\b/gi, '').trim();
    const label = `${count} ${product ? `${product} ` : ''}${unit}`.trim();
    if (type === 'damage_adjustment') {
      return { quantity: `${count} ${unit}`, productOrIssue: `${label} damaged` };
    }
    if (type === 'shortage_credit') {
      return { quantity: `${count} ${unit}`, productOrIssue: `${label} short` };
    }
    return { quantity: `${count} ${unit}`, productOrIssue: label };
  }

  const simple = text.match(qtySimpleRegex);
  if (simple) {
    const count = simple[1];
    const unit = Number(count) > 1 && !simple[2].endsWith('s') ? `${simple[2]}s` : simple[2];
    const suffix =
      type === 'damage_adjustment'
        ? 'damaged'
        : type === 'shortage_credit'
          ? 'short'
          : type === 'free_scheme'
            ? 'free'
            : '';
    return {
      quantity: `${count} ${unit}`,
      productOrIssue: suffix ? `${count} ${unit} ${suffix}` : `${count} ${unit}`,
    };
  }

  if (type === 'damage_adjustment') return { quantity: '', productOrIssue: 'Damaged stock' };
  if (type === 'shortage_credit') return { quantity: '', productOrIssue: 'Stock shortage' };
  if (type === 'free_scheme') return { quantity: '', productOrIssue: 'Free stock scheme' };
  if (type === 'discount') return { quantity: '', productOrIssue: 'Promised discount' };
  if (/\b(?:maal|maala|stock|orders?|bill)\b|माल|माला/i.test(text)) {
    const newOrderMatch = text.match(/\b(\d+)\s+(?:new\s+)?orders?\b/i);
    if (newOrderMatch) {
      const dashProduct = text.match(/^[^-–—:]+[-–—:]\s*(.+)$/);
      const itemLabel = dashProduct?.[1]
        ? dashProduct[1].replace(/\b\d+\s+(?:new\s+)?orders?\b/gi, '').trim()
        : '';
      return {
        quantity: `${newOrderMatch[1]} ${Number(newOrderMatch[1]) > 1 ? 'orders' : 'order'}`,
        productOrIssue: itemLabel || `${newOrderMatch[1]} new orders`,
      };
    }
    return { quantity: '', productOrIssue: 'Stock / bill adjustment' };
  }
  const dashProduct = text.match(/^[^-–—:]+[-–—:]\s*(.+)$/);
  if (dashProduct?.[1]) {
    const cleaned = dashProduct[1]
      .replace(/(?:₹|rs\.?|inr)\s*\d+(?:\.\d{1,2})?/gi, '')
      .replace(/\b\d+(?:\.\d{1,2})?\s*(?:rupaye|rupees?|rs\.?|\/-)?\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (cleaned.length >= 2) {
      return { quantity: '', productOrIssue: cleaned };
    }
  }
  return { quantity: '', productOrIssue: '' };
}

function buildCommitmentSummary(
  type: CommitmentType,
  amount: string,
  quantity: string,
  expectedSettlement: string,
  isReplacement = false
): string {
  const when = expectedSettlement ? ` in ${expectedSettlement.toLowerCase()}` : '';
  if (type === 'free_scheme') {
    if (quantity) return `Deliver ${quantity}${when}`;
    return expectedSettlement ? `Deliver free stock in ${expectedSettlement.toLowerCase()}` : '';
  }
  if (amount) {
    if (type === 'discount') return `Apply ₹${amount} discount${when}`;
    return `Adjust ₹${amount}${when}`;
  }
  if (type === 'damage_adjustment' && quantity) {
    return isReplacement
      ? `Replace / add ${quantity} extra${when}`
      : `Adjust damaged stock (${quantity})${when}`;
  }
  if (type === 'shortage_credit' && quantity) {
    return `Credit/replace shortage (${quantity})${when}`;
  }
  if (quantity) {
    return `Process ${quantity}${when}`;
  }
  return '';
}

function hasCommitmentSignal(clause: string): boolean {
  return (
    /(?:₹|rs\.?|rupaye|rupees?|free|damaged?|kam|short|missing|adjust|discount|credit|extra)/i.test(
      clause
    ) || new RegExp(`\\d+\\s+(?:${UNIT_PATTERN})`, 'i').test(clause)
  );
}

function splitClauses(normalizedText: string, suppliers: Supplier[]): string[] {
  const roughParts = normalizedText
    .split(
      /\s*(?:\r?\n+|\baur\b|\band\b|\baani\b|\bplus\b|\balso\b|आणि|और|प्लस|अलावा|आलावा|ಮತ್ತು|மற்றும்|మరియు|અને|এবং|ഒപ്പം|ଏବଂ|;)\s*/i
    )
    .map((p) => p.trim())
    .filter(Boolean);

  if (roughParts.length >= 2) {
    const validSeparate = roughParts.filter(
      (p) => hasCommitmentSignal(p) || /\b\d{2,5}\b/.test(p)
    );
    if (validSeparate.length >= 2) {
      return validSeparate;
    }
  }

  // Only split on commas when the following clause names its own supplier + commitment
  const commaParts = normalizedText
    .split(/\s*,\s*/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (commaParts.length >= 2) {
    const merged: string[] = [];
    for (const part of commaParts) {
      const hasOwnSupplier = Boolean(
        findMatchedSupplier(part, suppliers) || extractSupplierName(part)
      );
      if (
        merged.length > 0 &&
        hasOwnSupplier &&
        (hasCommitmentSignal(part) || /\b\d{2,5}\b/.test(part))
      ) {
        merged.push(part);
      } else if (merged.length === 0) {
        merged.push(part);
      } else {
        merged[merged.length - 1] = `${merged[merged.length - 1]}, ${part}`;
      }
    }
    if (merged.length >= 2) return merged;
  }

  return [normalizedText];
}

function makeDraftId(index: number): string {
  return `draft-${Date.now().toString(36)}-${index}`;
}

export function parseTranscriptToDrafts(
  rawTranscript: string,
  suppliers: Supplier[],
  photoDataUrl?: string
): CommitmentDraft[] {
  const trimmed = rawTranscript.trim();
  if (!trimmed) return [];

  const normalizedFull = normalizeNumbers(trimmed);
  const rootSupplier = findMatchedSupplier(normalizedFull, suppliers);
  const rootSupplierName = extractSupplierName(normalizedFull, rootSupplier);
  const rootSalesperson = extractSalesperson(normalizedFull, rootSupplier);
  const rootExpected = extractExpectedSettlement(normalizedFull);

  const clauses = splitClauses(normalizedFull, suppliers);

  return clauses.map((clause, index) => {
    const matchedInClause = findMatchedSupplier(clause, suppliers);
    const extractedInClause = extractSupplierName(clause, matchedInClause);
    const clauseSupplier = matchedInClause ?? (extractedInClause ? undefined : rootSupplier);
    const supplierName = extractedInClause || rootSupplierName;
    const salespersonName = extractedInClause
      ? extractSalesperson(clause, clauseSupplier)
      : extractSalesperson(clause, clauseSupplier) || rootSalesperson;
    const type = detectType(clause);
    const amountPromised = extractAmount(clause);
    const expectedSettlement = extractExpectedSettlement(clause) || rootExpected || 'Next order';
    const { quantity, productOrIssue } = extractQuantityAndIssue(clause, type);
    const hasReplacementQty =
      Boolean(quantity) &&
      (/\b(extra|free|replace|replacement|badle|denga|dega|degi|dene|giving)\b/i.test(clause) ||
        /\borders?\b/i.test(quantity));
    const commitmentText = buildCommitmentSummary(
      type,
      amountPromised,
      quantity,
      expectedSettlement,
      hasReplacementQty
    );

    const missingFields: MissingFieldKey[] = [];
    if (!supplierName) missingFields.push('supplierName');
    if (!productOrIssue) missingFields.push('productOrIssue');
    if (!commitmentText) missingFields.push('commitmentText');
    if (!amountPromised && !(type === 'free_scheme' && quantity) && !hasReplacementQty) {
      missingFields.push('valueOrQuantity');
    }

    return {
      draftId: makeDraftId(index),
      supplierId: clauseSupplier?.id,
      supplierName,
      salespersonName,
      productOrIssue,
      quantity,
      amountPromised,
      commitmentText,
      expectedSettlement,
      type,
      photoDataUrl,
      sourceTranscript: trimmed,
      missingFields,
    };
  });
}
