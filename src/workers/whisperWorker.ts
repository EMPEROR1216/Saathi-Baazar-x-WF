import { env, pipeline } from '@huggingface/transformers';

env.allowLocalModels = false;

type AsrPipeline = (
  audio: Float32Array,
  options?: Record<string, unknown>
) => Promise<{ text?: string }>;

let transcriberPromise: Promise<AsrPipeline> | null = null;

async function pickBestDevice(): Promise<'webgpu' | 'wasm'> {
  try {
    const nav = navigator as unknown as { gpu?: { requestAdapter: () => Promise<unknown> } };
    if (nav.gpu) {
      const adapter = await nav.gpu.requestAdapter();
      if (adapter) return 'webgpu';
    }
  } catch {
    // Fall back to WASM if WebGPU adapter is unavailable.
  }
  return 'wasm';
}

async function getTranscriber(): Promise<AsrPipeline> {
  if (!transcriberPromise) {
    transcriberPromise = (async () => {
      const device = await pickBestDevice();
      const load = (targetDevice: 'webgpu' | 'wasm') =>
        pipeline('automatic-speech-recognition', 'onnx-community/whisper-small', {
          dtype: targetDevice === 'webgpu' ? 'fp16' : 'q8',
          device: targetDevice,
          progress_callback: (info: { status?: string; progress?: number; file?: string }) => {
            if (info.status === 'progress' && typeof info.progress === 'number') {
              self.postMessage({
                type: 'progress',
                progress: Math.round(info.progress),
                file: info.file || 'model',
              });
            }
          },
        }) as unknown as Promise<AsrPipeline>;

      try {
        return await load(device);
      } catch {
        // Retry on WASM if WebGPU shader compilation fails on a driver.
        return await load('wasm');
      }
    })();
  }
  return transcriberPromise;
}

function hasNonLatinScript(text: string): boolean {
  // Devanagari, Tamil, Kannada Unicode ranges
  return /[\u0900-\u097F\u0B80-\u0BFF\u0C80-\u0CFF]/.test(text);
}

function cleanHinglishTranscript(text: string): string {
  return text
    .replace(/\b(?:parle\s*ji|parli\s*ji|paale\s*ji|pale\s*ji|pali\s*ji|parle\s*g|parli\s*g|paale\s*g|parlis\s*giga?)(?:'s)?\b/gi, 'Parle-G')
    .replace(/\b(?:kattan|kathan|kaaton|kaatun|karton|curtain)s?\b/gi, (m) =>
      m.toLowerCase().endsWith('s') ? 'cartons' : 'carton'
    )
    .replace(/\b(?:doh)\b/gi, 'do')
    .replace(/\s+/g, ' ')
    .trim();
}

self.addEventListener('message', async (event: MessageEvent) => {
  const { id, action, audio, language, dualOutput } = event.data as {
    id: number;
    action?: 'preload';
    audio: Float32Array;
    language?: string;
    dualOutput?: boolean;
  };

  try {
    self.postMessage({ type: 'status', status: 'Loading Whisper Small AI...' });
    const transcriber = await getTranscriber();

    if (action === 'preload') {
      self.postMessage({ type: 'preloaded', id });
      return;
    }

    self.postMessage({ type: 'status', status: 'Transcribing voice...' });
    const nativeOptions: Record<string, unknown> = { task: 'transcribe' };
    if (language) nativeOptions.language = language;
    const nativeRes = await transcriber(audio, nativeOptions);
    const rawNative = (nativeRes?.text ?? '').trim();
    const cleanedNative = cleanHinglishTranscript(rawNative);

    // Only run a second Whisper pass when the spoken transcript is in non-Latin script
    // (Devanagari/Tamil/Kannada). For Hinglish/English, skipping the 2nd pass doubles speed
    // and avoids mangling Hinglish brand/product words.
    let englishText = cleanedNative;
    if (dualOutput && hasNonLatinScript(rawNative)) {
      self.postMessage({ type: 'status', status: 'Translating to English...' });
      const englishOptions: Record<string, unknown> = { task: 'translate' };
      if (language) englishOptions.language = language;
      const englishRes = await transcriber(audio, englishOptions);
      const translated = cleanHinglishTranscript((englishRes?.text ?? '').trim());
      if (translated) englishText = translated;
    }

    self.postMessage({
      type: 'result',
      id,
      nativeText: cleanedNative,
      englishText,
    });
  } catch (err) {
    self.postMessage({
      type: 'error',
      id,
      error: err instanceof Error ? err.message : 'Local Whisper transcription failed',
    });
  }
});
