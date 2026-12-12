import { useCallback, useEffect, useState } from 'react';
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

  const isSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    try {
      localStorage.setItem('saathi_parchee_tts_muted', String(isMuted));
    } catch {
      // Ignore storage errors.
    }
  }, [isMuted]);

  const stopSpeaking = useCallback(() => {
    if (!isSupported) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore synthesis cancel errors.
    }
    setIsSpeaking(false);
  }, [isSupported]);

  const speak = useCallback(
    (text: string, langCode: SpokenLangCode = 'en-IN', fallbackText?: string) => {
      if (!isSupported || isMuted || !text.trim()) return;
      try {
        window.speechSynthesis.cancel();
        const voices = window.speechSynthesis.getVoices();
        const targetCode = getSpokenLanguageMeta(langCode).speechCode.toLowerCase();
        const targetPrefix = targetCode.split('-')[0];

        const nativeVoice =
          voices.find((v) => v.lang.toLowerCase() === targetCode) ||
          voices.find((v) => v.lang.toLowerCase().startsWith(`${targetPrefix}-`)) ||
          voices.find((v) => v.lang.toLowerCase() === targetPrefix);

        const indianEnglishVoice =
          voices.find((v) => v.lang.toLowerCase().startsWith('en-in')) ||
          voices.find((v) => v.lang.toLowerCase().startsWith('hi-in'));

        // Never feed non-Latin script (Devanagari/Kannada/Tamil) to an English voice.
        const useNativeText = Boolean(nativeVoice) || targetPrefix === 'en';
        const textToSpeak = useNativeText ? text : fallbackText || text;
        const utterance = new SpeechSynthesisUtterance(textToSpeak);

        if (nativeVoice) {
          utterance.voice = nativeVoice;
          utterance.lang = nativeVoice.lang;
        } else if (indianEnglishVoice) {
          utterance.voice = indianEnglishVoice;
          utterance.lang = indianEnglishVoice.lang;
        } else {
          utterance.lang = 'en-IN';
        }
        utterance.rate = 0.98;
        utterance.pitch = 1.0;

        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);

        window.speechSynthesis.speak(utterance);
      } catch {
        setIsSpeaking(false);
      }
    },
    [isSupported, isMuted]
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
