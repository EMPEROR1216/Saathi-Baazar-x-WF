const OCR_PROMPT = [
  'You are reading an Indian kirana shop parchee (handwritten note or printed bill).',
  'Transcribe every supplier/distributor entry cleanly, ONE entry per line.',
  'Format each line clearly like: "Sharma - Marie Gold ₹850" or "Dua - chips 2 new orders".',
  'Keep amounts, quantities, and product names accurate. Do NOT add markdown, bullets, or extra commentary.',
].join(' ');

export async function runGeminiVisionOcr(imageDataUrl, apiKey) {
  if (!apiKey || !imageDataUrl) {
    return { available: false, text: '' };
  }

  const match = imageDataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
  if (!match) {
    throw new Error('Invalid image data URL');
  }

  const mimeType = match[1];
  const base64Data = match[2];

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: OCR_PROMPT },
            { inline_data: { mime_type: mimeType, data: base64Data } },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 600,
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Gemini API ${response.status}: ${errText.slice(0, 180)}`);
  }

  const json = await response.json();
  const text = (json?.candidates?.[0]?.content?.parts || [])
    .map((p) => p?.text || '')
    .join('\n')
    .trim();

  return { available: true, text };
}
