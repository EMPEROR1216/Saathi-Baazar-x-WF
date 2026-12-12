import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { runGeminiVisionOcr } from './server/geminiOcr.mjs';
import { fetchNaturalTtsAudio } from './server/ttsHelper.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));

function localGeminiOcrPlugin(): Plugin {
  return {
    name: 'local-gemini-ocr',
    configureServer(server) {
      server.middlewares.use('/api/tts', async (req, res, next) => {
        if (req.method !== 'GET') return next();
        try {
          const url = new URL(req.url || '/', 'http://localhost');
          const text = url.searchParams.get('text') || '';
          const lang = url.searchParams.get('lang') || 'en-IN';
          if (!text.trim()) {
            res.statusCode = 400;
            res.end('text query param required');
            return;
          }
          const audioBuf = await fetchNaturalTtsAudio(text, lang);
          res.statusCode = 200;
          res.setHeader('Content-Type', 'audio/mpeg');
          res.setHeader('Cache-Control', 'public, max-age=3600');
          res.end(audioBuf);
        } catch {
          res.statusCode = 502;
          res.end('TTS unavailable');
        }
      });

      server.middlewares.use('/api/ocr', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        try {
          const chunks: Buffer[] = [];
          for await (const chunk of req) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
          }
          const raw = Buffer.concat(chunks).toString('utf8').trim();
          const body = raw ? (JSON.parse(raw) as { imageDataUrl?: string }) : {};
          const imageDataUrl = body.imageDataUrl || '';
          const env = loadEnv('development', __dirname, '');
          const apiKey = env.GEMINI_API_KEY || process.env.GEMINI_API_KEY || '';

          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          if (!apiKey) {
            res.statusCode = 200;
            res.end(JSON.stringify({ available: false, text: '' }));
            return;
          }

          const result = await runGeminiVisionOcr(imageDataUrl, apiKey);
          res.statusCode = 200;
          res.end(JSON.stringify(result));
        } catch (err) {
          res.statusCode = 502;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(
            JSON.stringify({
              available: true,
              text: '',
              error: err instanceof Error ? err.message : 'Gemini OCR failed',
            })
          );
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localGeminiOcrPlugin()],
  worker: {
    format: 'es',
  },
  server: {
    port: 3000,
    host: true,
  },
});
