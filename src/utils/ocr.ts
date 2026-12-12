export function cleanOcrText(rawText: string, preserveNewlines = false): string {
  const sep = preserveNewlines ? '\n' : ', ';
  return rawText
    .replace(/\r?\n+/g, sep)
    .replace(/(\d+)\s*\/-/g, '$1 rupees')
    .replace(/\bRs\.?\s*(\d+)/gi, '₹$1')
    .replace(/\bctn\b/gi, 'cartons')
    .replace(/\bdmg\b/gi, 'damaged')
    .replace(/[ \t]+/g, ' ')
    .replace(/(?:,\s*){2,}/g, ', ')
    .replace(/^,\s*|,\s*$/g, '')
    .trim();
}

async function tryGeminiOcrApi(imageDataUrl: string): Promise<string | null> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return null;
  }
  try {
    const res = await fetch('/api/ocr', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageDataUrl }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { available?: boolean; text?: string };
    if (data.available && data.text?.trim()) {
      return cleanOcrText(data.text, true);
    }
    return null;
  } catch {
    return null;
  }
}

async function preprocessForOcr(imageDataUrl: string): Promise<string> {
  if (typeof document === 'undefined') return imageDataUrl;
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(2, Math.max(1, 1400 / Math.max(img.width, img.height)));
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(imageDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      const imgData = ctx.getImageData(0, 0, w, h);
      const data = imgData.data;
      for (let i = 0; i < data.length; i += 4) {
        const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        // Boost contrast gently for printed bills/invoices
        const contrasted = Math.min(255, Math.max(0, (gray - 128) * 1.45 + 128));
        data[i] = contrasted;
        data[i + 1] = contrasted;
        data[i + 2] = contrasted;
      }
      ctx.putImageData(imgData, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(imageDataUrl);
    img.src = imageDataUrl;
  });
}

export async function extractTextFromImage(
  imageDataUrl: string,
  onProgress?: (pct: number) => void
): Promise<string> {
  if (onProgress) onProgress(15);
  const geminiText = await tryGeminiOcrApi(imageDataUrl);
  if (geminiText) {
    if (onProgress) onProgress(100);
    return geminiText;
  }

  const preparedUrl = await preprocessForOcr(imageDataUrl);
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng', 1, {
    logger: (msg: { status?: string; progress?: number }) => {
      if (msg.status === 'recognizing text' && typeof msg.progress === 'number' && onProgress) {
        onProgress(Math.round(msg.progress * 100));
      }
    },
  });

  try {
    const {
      data: { text },
    } = await worker.recognize(preparedUrl);
    return cleanOcrText(text || '', false);
  } finally {
    await worker.terminate();
  }
}
