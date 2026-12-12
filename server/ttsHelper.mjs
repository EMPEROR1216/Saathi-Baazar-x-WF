const ALLOWED_TTS_LANGS = new Set([
  'en-IN',
  'hi-IN',
  'mr-IN',
  'kn-IN',
  'ta-IN',
  'te-IN',
  'gu-IN',
  'ml-IN',
  'bn-IN',
  'or-IN',
]);

export async function fetchNaturalTtsAudio(text, lang = 'en-IN') {
  const cleanText = String(text || '').trim().slice(0, 260);
  if (!cleanText) {
    throw new Error('Text is required');
  }
  const safeLang = ALLOWED_TTS_LANGS.has(lang) ? lang : 'en-IN';
  // Google Translate TTS uses base language codes cleanly (e.g. mr, kn, hi, en-IN)
  const tl = safeLang === 'en-IN' ? 'en-IN' : safeLang.split('-')[0];

  const url = `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(
    tl
  )}&q=${encodeURIComponent(cleanText)}`;

  const res = await fetch(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    },
  });

  if (!res.ok) {
    throw new Error(`TTS upstream ${res.status}`);
  }

  const arrayBuffer = await res.arrayBuffer();
  return Buffer.from(arrayBuffer);
}
