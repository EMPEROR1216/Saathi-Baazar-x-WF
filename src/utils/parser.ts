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
};

const UNIT_PATTERN =
  'cartons?|carton|boxes?|box|packets?|packet|packs?|pack|pcs|pieces?|piece|bottles?|bottle|pouches?|pouch|cases?|case|bags?|bag|jars?|jar|petis?|peti|kg|kgs|litres?|liters?|ltr';

function normalizeNumbers(text: string): string {
  const phoneticFixed = text
    .replace(/\b(?:parle\s*ji|parli\s*ji|paale\s*ji|pale\s*ji|pali\s*ji|parle\s*g|parli\s*g|paale\s*g|parlis\s*giga?)(?:'s)?\b/gi, 'Parle-G')
    .replace(/\b(?:kattan|kathan|kaaton|kaatun|karton|curtain)s?\b/gi, (m) =>
      m.toLowerCase().endsWith('s') ? 'cartons' : 'carton'
    )
    .replace(/\b(?:rupee)\b/gi, 'rupees');

  return phoneticFixed.replace(
    new RegExp(`\\b(${Object.keys(HINDI_NUMBER_WORDS).join('|')})\\b`, 'gi'),
    (match) => HINDI_NUMBER_WORDS[match.toLowerCase()] ?? match
  );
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

  return undefined;
}

function extractSupplierName(text: string, matchedSupplier?: Supplier): string {
  if (matchedSupplier) return matchedSupplier.name;

  const patterns = [
    /\b([a-z][a-z.'-]*(?:\s+[a-z][a-z.'-]*)?)\s+(distributors?|wholesale|wholesalers?|traders?|agencies|agency|enterprises?|suppliers?)\b/i,
    /\b([a-z][a-z.'-]*(?:\s+[a-z][a-z.'-]*)?)\s+(?:se|ke)\s+(?:maal|order|bill)\b/i,
  ];

  for (const pattern of patterns) {
    const m = text.match(pattern);
    if (m) {
      const candidate = m[2] ? `${m[1]} ${m[2]}` : m[1];
      if (!/^(unhone|salesman|bhai|aaj|kal|maine|hamne|next|agle)$/i.test(m[1])) {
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
  const patterns = [
    /(?:₹|rs\.?|inr)\s*(\d+(?:\.\d{1,2})?)/i,
    /(\d+(?:\.\d{1,2})?)\s*(?:rupaye|rupees?|rs\.?|\/-)/i,
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[1]) {
      return match[1];
    }
  }
  return '';
}

function detectType(text: string): CommitmentType {
  if (/\bfree\b|\bmuft\b|\bscheme\b|\bextra\b|\bbonus\b/i.test(text)) {
    return 'free_scheme';
  }
  if (/\bdamaged?\b|\btut|toot|\bphat|\bleak|\bkharaab|\bkharab|\bexpired|\bspoiled/i.test(text)) {
    return 'damage_adjustment';
  }
  if (/\bkam\b|\bshort(?:age)?\b|\bmissing\b|\bnahi\s+aay|\bnahin\s+aay/i.test(text)) {
    return 'shortage_credit';
  }
  if (/\bdiscount\b|\bchhoot\b|\bless\b|\bdeduct/i.test(text)) {
    return 'discount';
  }
  return 'other';
}

function extractExpectedSettlement(text: string): string {
  if (/\bnext\s+order\b|\bagle\s+order\b/i.test(text)) return 'Next order';
  if (/\bnext\s+delivery\b|\bagli\s+delivery\b/i.test(text)) return 'Next delivery';
  if (/\bnext\s+bill\b|\bagle\s+bill\b/i.test(text)) return 'Next bill';
  if (/\bnext\s+week\b|\bagle\s+hafte\b/i.test(text)) return 'Next week';
  if (/\bkal\b|\btomorrow\b/i.test(text)) return 'Tomorrow';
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
  return { quantity: '', productOrIssue: '' };
}

function buildCommitmentSummary(
  type: CommitmentType,
  amount: string,
  quantity: string,
  expectedSettlement: string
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
    return `Adjust damaged stock (${quantity})${when}`;
  }
  if (type === 'shortage_credit' && quantity) {
    return `Credit/replace shortage (${quantity})${when}`;
  }
  return '';
}

function hasCommitmentSignal(clause: string): boolean {
  return (
    /(?:₹|rs\.?|rupaye|rupees?|free|damaged?|kam|short|adjust|discount|credit)/i.test(clause) ||
    new RegExp(`\\d+\\s+(?:${UNIT_PATTERN})`, 'i').test(clause)
  );
}

function splitClauses(normalizedText: string): string[] {
  const roughParts = normalizedText
    .split(/\s*(?:\baur\b|\band\b|;)\s*/i)
    .map((p) => p.trim())
    .filter(Boolean);

  if (roughParts.length <= 1) return [normalizedText];

  const validSeparate = roughParts.filter(hasCommitmentSignal);
  if (validSeparate.length >= 2) {
    return validSeparate;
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

  const clauses = splitClauses(normalizedFull);

  return clauses.map((clause, index) => {
    const clauseSupplier = findMatchedSupplier(clause, suppliers) ?? rootSupplier;
    const supplierName = extractSupplierName(clause, clauseSupplier) || rootSupplierName;
    const salespersonName = extractSalesperson(clause, clauseSupplier) || rootSalesperson;
    const type = detectType(clause);
    const amountPromised = extractAmount(clause);
    const expectedSettlement = extractExpectedSettlement(clause) || rootExpected || 'Next order';
    const { quantity, productOrIssue } = extractQuantityAndIssue(clause, type);
    const commitmentText = buildCommitmentSummary(
      type,
      amountPromised,
      quantity,
      expectedSettlement
    );

    const missingFields: MissingFieldKey[] = [];
    if (!supplierName) missingFields.push('supplierName');
    if (!productOrIssue) missingFields.push('productOrIssue');
    if (!commitmentText) missingFields.push('commitmentText');
    if (!amountPromised && !(type === 'free_scheme' && quantity)) {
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
