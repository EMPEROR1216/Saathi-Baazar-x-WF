import { useCallback, useEffect, useRef, useState } from 'react';
import { decodeAudioTo16kMono } from '../utils/audio';
import {
  getPersistedSpokenLang,
  getSpokenLanguageMeta,
  setPersistedSpokenLang,
  SpokenLangCode,
} from '../utils/spokenLanguages';

export type SpeechLang = SpokenLangCode;
export type VoiceEngine = 'whisper' | 'browser';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onaudiostart: (() => void) | null;
  onsoundstart: (() => void) | null;
  onspeechstart: (() => void) | null;
  onspeechend: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

function getSpeechConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function toWhisperConfig(lang: SpeechLang): {
  language?: string;
  dualOutput: boolean;
} {
  const meta = getSpokenLanguageMeta(lang);
  if (meta.whisperName) {
    return { language: meta.whisperName, dualOutput: true };
  }
  // For Hinglish / English, transcribe spoken words + translate to clean English.
  return { dualOutput: true };
}

function resolveAutoEngine(_lang: SpeechLang): VoiceEngine {
  const online = typeof navigator === 'undefined' || navigator.onLine !== false;
  const hasBrowserSpeech = getSpeechConstructor() !== null;
  if (hasBrowserSpeech && online) {
    return 'browser';
  }
  return 'whisper';
}

const ERROR_MESSAGES: Record<string, string> = {
  'not-allowed':
    'Microphone permission denied. Allow mic access in your browser address bar, or tap a Demo Scenario below.',
  'service-not-allowed':
    'Browser voice service is blocked here. Switched to Local Whisper AI or use Demo Scenarios below.',
  'no-speech':
    'No voice heard on the selected microphone. Check your mic input, or switch to Local Whisper AI.',
  'audio-capture':
    'No microphone device found. Connect a mic or tap a Demo Scenario below.',
  network:
    'Cloud speech-to-text is blocked in this browser. Use Local Whisper AI or tap a Demo Scenario below.',
};

export function useSpeechRecognition(defaultLang: SpeechLang = 'en-IN') {
  const [language, setLanguageState] = useState<SpeechLang>(() =>
    getPersistedSpokenLang(defaultLang)
  );
  const [engine, setEngine] = useState<VoiceEngine>(() =>
    resolveAutoEngine(getPersistedSpokenLang(defaultLang))
  );
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isWhisperReady, setIsWhisperReady] = useState<boolean>(() => {
    try {
      return localStorage.getItem('saathi_parchee_whisper_ready') === 'true';
    } catch {
      return false;
    }
  });
  const [modelProgress, setModelProgress] = useState<number | null>(null);
  const [micLevel, setMicLevel] = useState(0);
  const [speechStatus, setSpeechStatus] = useState<string>('Ready');
  const [audioInputs, setAudioInputs] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>(() => {
    try {
      return localStorage.getItem('saathi_parchee_mic_id') || '';
    } catch {
      return '';
    }
  });
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [nativeTranscript, setNativeTranscript] = useState('');
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const restartTimerRef = useRef<number | null>(null);
  const browserSilenceTimerRef = useRef<number | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const jobIdRef = useRef(0);
  const userStoppedRef = useRef(false);
  const noSpeechRetriesRef = useRef(0);
  const speechStartedAtRef = useRef<number | null>(null);
  const lastVoiceAtRef = useRef<number>(0);
  const isBrowserSupported = getSpeechConstructor() !== null;

  const setLanguage = useCallback((nextLang: SpeechLang) => {
    setLanguageState(nextLang);
    setPersistedSpokenLang(nextLang);
    setEngine(resolveAutoEngine(nextLang));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('saathi_parchee_mic_id', selectedDeviceId);
    } catch {
      // Ignore storage errors.
    }
  }, [selectedDeviceId]);

  const refreshDevices = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) return;
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      setAudioInputs(list.filter((d) => d.kind === 'audioinput'));
    } catch {
      // Ignore device enumeration errors.
    }
  }, []);

  useEffect(() => {
    refreshDevices();
  }, [refreshDevices]);

  const getWorker = useCallback(() => {
    if (!workerRef.current) {
      workerRef.current = new Worker(new URL('../workers/whisperWorker.ts', import.meta.url), {
        type: 'module',
      });
    }
    return workerRef.current;
  }, []);

  const transcribeWithWhisper = useCallback(
    async (blob: Blob) => {
      setIsTranscribing(true);
      setSpeechStatus('Preparing audio...');
      setError(null);
      try {
        const audio16k = await decodeAudioTo16kMono(blob);
        const worker = getWorker();
        const currentJob = ++jobIdRef.current;

        const result = await new Promise<{ nativeText: string; englishText: string }>(
          (resolve, reject) => {
            const handleMessage = (event: MessageEvent) => {
              const msg = event.data as {
                type: string;
                id?: number;
                nativeText?: string;
                englishText?: string;
                error?: string;
                status?: string;
                progress?: number;
              };
              if (msg.type === 'progress' && typeof msg.progress === 'number') {
                const pct = Math.min(100, Math.max(0, msg.progress));
                setModelProgress((prev) => (prev === null ? pct : Math.max(prev, pct)));
                setSpeechStatus(`Loading Offline Whisper...`);
              } else if (msg.type === 'status' && msg.status) {
                setModelProgress(null);
                setSpeechStatus(msg.status);
              } else if (msg.type === 'result' && msg.id === currentJob) {
                worker.removeEventListener('message', handleMessage);
                resolve({
                  nativeText: msg.nativeText || '',
                  englishText: msg.englishText || '',
                });
              } else if (msg.type === 'error' && msg.id === currentJob) {
                worker.removeEventListener('message', handleMessage);
                reject(new Error(msg.error || 'Whisper transcription failed'));
              }
            };
            worker.addEventListener('message', handleMessage);
            const whisperCfg = toWhisperConfig(language);
            worker.postMessage(
              {
                id: currentJob,
                audio: audio16k,
                language: whisperCfg.language,
                dualOutput: whisperCfg.dualOutput,
              },
              [audio16k.buffer]
            );
          }
        );

        setModelProgress(null);
        if (result.englishText || result.nativeText) {
          if (result.nativeText) {
            setNativeTranscript((prev) =>
              `${prev} ${result.nativeText}`.replace(/\s+/g, ' ').trim()
            );
          }
          const eng = result.englishText || result.nativeText;
          setTranscript((prev) => `${prev} ${eng}`.replace(/\s+/g, ' ').trim());
          setSpeechStatus('Transcribed & translated');
        } else {
          setSpeechStatus('No speech heard in clip');
          setError('No clear speech detected in recording. Speak closer to mic or pick a Demo Scenario.');
        }
      } catch (err) {
        setModelProgress(null);
        setSpeechStatus('Transcription failed');
        setError(
          err instanceof Error
            ? `Whisper AI error: ${err.message}. You can still use Demo Scenarios or type below.`
            : 'Whisper AI could not transcribe audio.'
        );
      } finally {
        setIsTranscribing(false);
      }
    },
    [getWorker, language]
  );

  const preloadWhisper = useCallback(async () => {
    if (isTranscribing) return;
    setError(null);
    setIsTranscribing(true);
    setModelProgress(5);
    setSpeechStatus('Downloading Offline Whisper...');
    try {
      const worker = getWorker();
      const currentJob = ++jobIdRef.current;
      await new Promise<void>((resolve, reject) => {
        const handleMessage = (event: MessageEvent) => {
          const msg = event.data as { type: string; id?: number; progress?: number; error?: string };
          if (msg.type === 'progress' && typeof msg.progress === 'number') {
            const pct = Math.min(100, Math.max(0, msg.progress));
            setModelProgress((prev) => (prev === null ? pct : Math.max(prev, pct)));
          } else if (msg.type === 'preloaded' && msg.id === currentJob) {
            worker.removeEventListener('message', handleMessage);
            resolve();
          } else if (msg.type === 'error' && msg.id === currentJob) {
            worker.removeEventListener('message', handleMessage);
            reject(new Error(msg.error || 'Preload failed'));
          }
        };
        worker.addEventListener('message', handleMessage);
        worker.postMessage({ id: currentJob, action: 'preload' });
      });
      setIsWhisperReady(true);
      try {
        localStorage.setItem('saathi_parchee_whisper_ready', 'true');
      } catch {
        // Ignore storage errors.
      }
      setSpeechStatus('Offline Whisper Ready');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not preload Offline Whisper.');
    } finally {
      setModelProgress(null);
      setIsTranscribing(false);
    }
  }, [getWorker, isTranscribing]);

  const stopAudioMeterAndStream = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore stop errors.
      }
    }
    mediaRecorderRef.current = null;
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    setMicLevel(0);
  }, []);

  const startWhisperRecording = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setError('Microphone access is unavailable in this browser.');
      return false;
    }
    try {
      const audioConstraint: MediaTrackConstraints = {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        ...(selectedDeviceId ? { deviceId: { exact: selectedDeviceId } } : {}),
      };
      const stream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraint });
      if (userStoppedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return false;
      }
      mediaStreamRef.current = stream;
      refreshDevices();
      setSpeechStatus('Recording — speak now, tap Stop to transcribe');

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        if (ctx.state === 'suspended') {
          await ctx.resume().catch(() => {});
        }
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        source.connect(analyser);
        audioCtxRef.current = ctx;

        const data = new Uint8Array(analyser.fftSize);
        speechStartedAtRef.current = null;
        lastVoiceAtRef.current = performance.now();

        const tick = () => {
          if (!audioCtxRef.current || userStoppedRef.current) return;
          analyser.getByteTimeDomainData(data);
          let sumSq = 0;
          for (let i = 0; i < data.length; i += 1) {
            const norm = (data[i] - 128) / 128;
            sumSq += norm * norm;
          }
          const rms = Math.sqrt(sumSq / data.length);
          const level = Math.min(100, Math.round(rms * 450));
          setMicLevel(level);

          const now = performance.now();
          if (level >= 12) {
            if (speechStartedAtRef.current === null) {
              speechStartedAtRef.current = now;
            }
            lastVoiceAtRef.current = now;
          } else if (
            speechStartedAtRef.current !== null &&
            now - speechStartedAtRef.current > 250 &&
            now - lastVoiceAtRef.current >= 1600
          ) {
            // Auto-stop after 1.6s of silence following speech so user doesn't have to tap Stop.
            userStoppedRef.current = true;
            setSpeechStatus('Pause detected — transcribing...');
            stopAudioMeterAndStream();
            setIsListening(false);
            return;
          }

          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      }

      if (typeof MediaRecorder !== 'undefined') {
        const chunks: BlobPart[] = [];
        const recorder = new MediaRecorder(stream);
        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunks.push(e.data);
        };
        recorder.onstop = () => {
          if (chunks.length > 0) {
            const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
            const nextUrl = URL.createObjectURL(blob);
            setAudioUrl((prev) => {
              if (prev) URL.revokeObjectURL(prev);
              return nextUrl;
            });
            transcribeWithWhisper(blob);
          }
        };
        mediaRecorderRef.current = recorder;
        recorder.start();
      }
      return true;
    } catch {
      setError('Microphone permission denied or no mic found. Allow mic access or pick a Demo Scenario.');
      return false;
    }
  }, [selectedDeviceId, refreshDevices, transcribeWithWhisper]);

  const stopListening = useCallback(() => {
    userStoppedRef.current = true;
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (browserSilenceTimerRef.current !== null) {
      window.clearTimeout(browserSilenceTimerRef.current);
      browserSilenceTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors.
      }
      recognitionRef.current = null;
    }
    stopAudioMeterAndStream();
    setIsListening(false);
    setInterimTranscript('');
  }, [stopAudioMeterAndStream]);

  const startListening = useCallback(() => {
    userStoppedRef.current = false;
    noSpeechRetriesRef.current = 0;
    setError(null);

    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }

    if (engine === 'whisper') {
      startWhisperRecording().then((started) => {
        setIsListening(started);
      });
      return;
    }

    const SpeechCtor = getSpeechConstructor();
    const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
    if (!SpeechCtor || isOffline) {
      setEngine('whisper');
      startWhisperRecording().then((started) => {
        setIsListening(started);
      });
      return;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore cleanup error.
      }
      recognitionRef.current = null;
    }

    stopAudioMeterAndStream();

    const recognition = new SpeechCtor();
    const speechCode = getSpokenLanguageMeta(language).speechCode;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = speechCode;
    setSpeechStatus(`Starting (${speechCode})...`);

    recognition.onaudiostart = () => {
      setSpeechStatus(`Mic open (${speechCode}) — speak now`);
    };

    recognition.onsoundstart = () => {
      setMicLevel((prev) => Math.max(prev, 40));
      setSpeechStatus('Sound detected...');
    };

    recognition.onspeechstart = () => {
      setMicLevel(75);
      setSpeechStatus('Speech detected — transcribing...');
    };

    recognition.onspeechend = () => {
      setMicLevel(15);
      setSpeechStatus(`Mic open (${speechCode}) — speak now`);
    };

    recognition.onresult = (event) => {
      noSpeechRetriesRef.current = 0;
      setMicLevel(85);
      let finalChunk = '';
      let interimChunk = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const text = result[0]?.transcript ?? '';
        if (result.isFinal) {
          finalChunk += text + ' ';
        } else {
          interimChunk += text;
        }
      }
      if (finalChunk.trim()) {
        setTranscript((prev) => `${prev} ${finalChunk}`.replace(/\s+/g, ' ').trim());
      }
      setInterimTranscript(interimChunk.trim());

      if (browserSilenceTimerRef.current !== null) {
        window.clearTimeout(browserSilenceTimerRef.current);
      }
      browserSilenceTimerRef.current = window.setTimeout(() => {
        if (!userStoppedRef.current) {
          stopListening();
        }
      }, 2200);
    };

    recognition.onerror = (event) => {
      const code = event.error;
      setInterimTranscript('');
      setSpeechStatus(`Error: ${code}`);

      if (code === 'aborted') {
        recognitionRef.current = null;
        setIsListening(false);
        return;
      }

      if (code === 'no-speech' && !userStoppedRef.current && noSpeechRetriesRef.current < 2) {
        noSpeechRetriesRef.current += 1;
        return;
      }

      if (code === 'network' || code === 'service-not-allowed') {
        recognitionRef.current = null;
        setEngine('whisper');
        setSpeechStatus('Network speech unavailable — switched to Offline Whisper');
        startWhisperRecording().then((started) => {
          setIsListening(started);
          if (!started) {
            setError(ERROR_MESSAGES[code]);
          }
        });
        return;
      }

      recognitionRef.current = null;
      setIsListening(false);
      setError(
        ERROR_MESSAGES[code] ||
          'Browser speech encountered an issue. Switch to Local Whisper AI or use Demo Scenarios.'
      );
    };

    recognition.onend = () => {
      if (!userStoppedRef.current && recognitionRef.current === recognition) {
        restartTimerRef.current = window.setTimeout(() => {
          if (userStoppedRef.current || recognitionRef.current !== recognition) return;
          try {
            recognition.start();
          } catch {
            recognitionRef.current = null;
            setIsListening(false);
          }
        }, 120);
        return;
      }
      setIsListening(false);
      setInterimTranscript('');
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setIsListening(true);
    } catch {
      recognitionRef.current = null;
      setError('Could not start microphone. Try Local Whisper AI or pick a Demo Scenario.');
      setIsListening(false);
    }
  }, [engine, language, startWhisperRecording, stopAudioMeterAndStream]);

  const resetTranscript = useCallback(() => {
    setNativeTranscript('');
    setTranscript('');
    setInterimTranscript('');
    setError(null);
    setSpeechStatus('Ready');
    setAudioUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  }, []);

  useEffect(() => {
    return () => {
      userStoppedRef.current = true;
      if (restartTimerRef.current !== null) {
        window.clearTimeout(restartTimerRef.current);
      }
      if (browserSilenceTimerRef.current !== null) {
        window.clearTimeout(browserSilenceTimerRef.current);
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore unmount cleanup errors.
        }
      }
      stopAudioMeterAndStream();
      if (workerRef.current) {
        workerRef.current.terminate();
        workerRef.current = null;
      }
    };
  }, [stopAudioMeterAndStream]);

  return {
    engine,
    setEngine,
    isSupported: engine === 'whisper' || isBrowserSupported,
    isListening,
    isTranscribing,
    isWhisperReady,
    preloadWhisper,
    modelProgress,
    micLevel,
    speechStatus,
    audioInputs,
    selectedDeviceId,
    setSelectedDeviceId,
    audioUrl,
    nativeTranscript,
    setNativeTranscript,
    transcript,
    interimTranscript,
    language,
    setLanguage,
    error,
    setError,
    setTranscript,
    startListening,
    stopListening,
    resetTranscript,
  };
}
