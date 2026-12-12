export type SpokenLangCode =
  | 'en-IN'
  | 'hi-IN'
  | 'mr-IN'
  | 'mwr-IN'
  | 'gu-IN'
  | 'kn-IN'
  | 'ta-IN'
  | 'te-IN'
  | 'ml-IN'
  | 'bn-IN'
  | 'or-IN';

export interface SpokenLanguageMeta {
  code: SpokenLangCode;
  label: string;
  nativeLabel: string;
  speechCode: string;
  whisperName?: string;
}

export const SPOKEN_LANGUAGES: SpokenLanguageMeta[] = [
  { code: 'en-IN', label: 'EN / Hinglish', nativeLabel: 'EN / Hinglish', speechCode: 'en-IN' },
  { code: 'hi-IN', label: 'Hindi', nativeLabel: 'हिन्दी', speechCode: 'hi-IN', whisperName: 'hindi' },
  { code: 'mr-IN', label: 'Marathi', nativeLabel: 'मराठी', speechCode: 'mr-IN', whisperName: 'marathi' },
  {
    code: 'mwr-IN',
    label: 'Marwadi',
    nativeLabel: 'मारवाड़ी',
    speechCode: 'hi-IN',
    whisperName: 'hindi',
  },
  { code: 'gu-IN', label: 'Gujarati', nativeLabel: 'ગુજરાતી', speechCode: 'gu-IN', whisperName: 'gujarati' },
  { code: 'kn-IN', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ', speechCode: 'kn-IN', whisperName: 'kannada' },
  { code: 'ta-IN', label: 'Tamil', nativeLabel: 'தமிழ்', speechCode: 'ta-IN', whisperName: 'tamil' },
  { code: 'te-IN', label: 'Telugu', nativeLabel: 'తెలుగు', speechCode: 'te-IN', whisperName: 'telugu' },
  { code: 'ml-IN', label: 'Malayalam', nativeLabel: 'മലയാളം', speechCode: 'ml-IN', whisperName: 'malayalam' },
  { code: 'bn-IN', label: 'Bengali', nativeLabel: 'বাংলা', speechCode: 'bn-IN', whisperName: 'bengali' },
  { code: 'or-IN', label: 'Odia', nativeLabel: 'ଓଡ଼ିଆ', speechCode: 'or-IN' },
];

const STORAGE_KEY = 'saathi_parchee_spoken_lang';

export function getSpokenLanguageMeta(code: SpokenLangCode): SpokenLanguageMeta {
  return SPOKEN_LANGUAGES.find((l) => l.code === code) ?? SPOKEN_LANGUAGES[0];
}

export function getPersistedSpokenLang(fallback: SpokenLangCode = 'en-IN'): SpokenLangCode {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) as SpokenLangCode | null;
    if (saved && SPOKEN_LANGUAGES.some((l) => l.code === saved)) {
      return saved;
    }
  } catch {
    // Ignore storage errors.
  }
  return fallback;
}

export function setPersistedSpokenLang(code: SpokenLangCode): void {
  try {
    localStorage.setItem(STORAGE_KEY, code);
  } catch {
    // Ignore storage errors.
  }
}

export function detectSpokenLanguage(
  text: string,
  selectedLang: SpokenLangCode = 'en-IN'
): SpokenLangCode {
  const sample = text.trim();
  if (!sample) return selectedLang;

  if (/[\u0A80-\u0AFF]/.test(sample)) return 'gu-IN';
  if (/[\u0C80-\u0CFF]/.test(sample)) return 'kn-IN';
  if (/[\u0B80-\u0BFF]/.test(sample)) return 'ta-IN';
  if (/[\u0C00-\u0C7F]/.test(sample)) return 'te-IN';
  if (/[\u0D00-\u0D7F]/.test(sample)) return 'ml-IN';
  if (/[\u0980-\u09FF]/.test(sample)) return 'bn-IN';
  if (/[\u0B00-\u0B7F]/.test(sample)) return 'or-IN';

  // Devanagari: distinguish Marathi / Marwadi / Hindi
  if (/[\u0900-\u097F]/.test(sample)) {
    if (selectedLang === 'mr-IN' || selectedLang === 'mwr-IN' || selectedLang === 'hi-IN') {
      return selectedLang;
    }
    if (/(किती|झाली|झाले|बाकी आहे|आहेत|कधी|मिळाले)/.test(sample)) return 'mr-IN';
    if (/(कतरो|कितनो|आजो|थारो|म्हारो|हुई)/.test(sample)) return 'mwr-IN';
    return 'hi-IN';
  }

  // Romanized clues
  const lower = sample.toLowerCase();
  if (/\b(kiti|jhali|zhali|zhala|aahe|aahet|aaj vasuli)\b/.test(lower)) return 'mr-IN';
  if (/\b(katro|kitno|aajo|mharo|tharo)\b/.test(lower)) return 'mwr-IN';

  return selectedLang;
}
