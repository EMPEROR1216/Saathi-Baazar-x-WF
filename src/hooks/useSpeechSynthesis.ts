import { useCallback, useEffect, useRef, useState } from 'react';
import { getSpokenLanguageMeta, SpokenLangCode } from '../utils/spokenLanguages';

export function useSpeechSynthesis() {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState<boolean>(() => {
    try {
      return localStorage.getItem('saathi_parchee_tts_muted') === 'true';
    } catch {
      return false;
    }
  });
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playIdRef = useRef(0);

  const isSpeechSynthSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const isSupported = typeof window !== 'undefined';

  useEffect(() => {
    try {
      localStorage.setItem('saathi_parchee_tts_muted', String(isMuted));
    } catch {
      // Ignore storage errors.
    }
  }, [isMuted]);

  const stopSpeaking = useCallback(() => {
    playIdRef.current += 1;
    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      } catch {
        // Ignore audio stop errors.
      }
      audioRef.current = null;
    }
    if (isSpeechSynthSupported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore synthesis cancel errors.
      }
    }
    setIsSpeaking(false);
  }, [isSpeechSynthSupported]);

  const speakWithBrowserFallback = useCallback(
    (text: string, langCode: SpokenLangCode, fallbackText?: string) => {
      if (!isSpeechSynthSupported) {
        setIsSpeaking(false);
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const voices = window.speechSynthesis.getVoices();
        const targetCode = getSpokenLanguageMeta(langCode).speechCode.toLowerCase();
        const targetPrefix = targetCode.split('-')[0];

        const nativeVoice =
          voices.find((v) => v.lang.toLowerCase() === targetCode) ||
          voices.find((v) => v.lang.toLowerCase().startsWith(`${targetPrefix}-`)) ||
          voices.find((v) => v.lang.toLowerCase() === targetPrefix);

        const useNativeText = Boolean(nativeVoice) || targetPrefix === 'en';
        const rawText = useNativeText ? text : fallbackText || text;
        const textToSpeak = rawText.replace(/₹\s*(\d[\d,]*)/g, '$1 rupees');
        const utterance = new SpeechSynthesisUtterance(textToSpeak);

        // Lock to a consistent female voice whenever available
        const preferredFemaleVoice =
          voices.find(
            (v) =>
              v.lang.toLowerCase().startsWith('en-in') &&
              /neerja|heera|kalpana|google|natural|female/i.test(v.name)
          ) ||
          voices.find((v) => /zira|heera|neerja|google|natural/i.test(v.name) && v.lang.toLowerCase().startsWith('en')) ||
          voices.find((v) => v.lang.toLowerCase().startsWith('en-in'));

        if (nativeVoice) {
          utterance.voice = nativeVoice;
          utterance.lang = nativeVoice.lang;
        } else if (preferredFemaleVoice) {
          utterance.voice = preferredFemaleVoice;
          utterance.lang = preferredFemaleVoice.lang;
        } else {
          utterance.lang = 'en-IN';
        }
        utterance.rate = 0.96;
        utterance.pitch = 1.05;

        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);

        window.speechSynthesis.speak(utterance);
      } catch {
        setIsSpeaking(false);
      }
    },
    [isSpeechSynthSupported]
  );

  const speak = useCallback(
    (text: string, langCode: SpokenLangCode = 'en-IN', fallbackText?: string) => {
      if (!isSupported || isMuted || !text.trim()) return;
      stopSpeaking();

      const currentPlayId = ++playIdRef.current;
      const hasDevanagari = /[\u0900-\u097F]/.test(text);
      const baseSpeechCode = getSpokenLanguageMeta(langCode).speechCode;
      const speechCode = baseSpeechCode === 'en-IN' && hasDevanagari ? 'hi-IN' : baseSpeechCode;
      const ttsText = text
        .replace(/₹\s*(\d[\d,]*)/g, '$1 rupees')
        .replace(/[—–]+/g, ', ')
        .replace(/\s+/g, ' ')
        .trim();

      const online = typeof navigator === 'undefined' || navigator.onLine !== false;
      if (online && typeof Audio !== 'undefined') {
        const audioUrl = `/api/tts?lang=${encodeURIComponent(speechCode)}&text=${encodeURIComponent(
          ttsText
        )}`;
        const audio = new Audio(audioUrl);
        audio.playbackRate = 1.04;
        audioRef.current = audio;
        setIsSpeaking(true);

        audio.onended = () => {
          if (playIdRef.current === currentPlayId) {
            setIsSpeaking(false);
            audioRef.current = null;
          }
        };
        audio.onerror = () => {
          if (playIdRef.current !== currentPlayId) return;
          audioRef.current = null;
          speakWithBrowserFallback(text, langCode, fallbackText);
        };
        audio.play().catch(() => {
          if (playIdRef.current !== currentPlayId) return;
          audioRef.current = null;
          speakWithBrowserFallback(text, langCode, fallbackText);
        });
        return;
      }

      speakWithBrowserFallback(text, langCode, fallbackText);
    },
    [isSupported, isMuted, stopSpeaking, speakWithBrowserFallback]
  );

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, [stopSpeaking]);

  return {
    isSupported,
    isSpeaking,
    isMuted,
    setIsMuted,
    speak,
    stopSpeaking,
  };
}
