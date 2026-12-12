import { runGeminiVisionOcr } from '../server/geminiOcr.mjs';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY || '';
  const imageDataUrl = req.body?.imageDataUrl;
  if (!imageDataUrl) {
    res.status(400).json({ error: 'imageDataUrl is required' });
    return;
  }

  if (!apiKey) {
    res.status(200).json({ available: false, text: '' });
    return;
  }

  try {
    const result = await runGeminiVisionOcr(imageDataUrl, apiKey);
    res.status(200).json(result);
  } catch (err) {
    res.status(502).json({
      available: true,
      text: '',
      error: err instanceof Error ? err.message : 'Gemini OCR failed',
    });
  }
}
