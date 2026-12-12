import { fetchNaturalTtsAudio } from '../server/ttsHelper.mjs';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const text = typeof req.query?.text === 'string' ? req.query.text : '';
  const lang = typeof req.query?.lang === 'string' ? req.query.lang : 'en-IN';
  if (!text.trim()) {
    res.status(400).json({ error: 'text query param required' });
    return;
  }

  try {
    const audioBuf = await fetchNaturalTtsAudio(text, lang);
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.status(200).send(audioBuf);
  } catch (err) {
    res.status(502).json({
      error: err instanceof Error ? err.message : 'TTS failed',
    });
  }
}
