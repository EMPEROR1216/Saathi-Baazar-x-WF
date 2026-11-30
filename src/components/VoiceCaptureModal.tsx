import { Camera, Cpu, Globe, Loader2, Mic, MicOff, Sparkles, Square, X } from 'lucide-react';
import { ChangeEvent, useEffect, useRef } from 'react';
import { DEMO_SCENARIOS } from '../data/demoData';
import { SpeechLang, useSpeechRecognition, VoiceEngine } from '../hooks/useSpeechRecognition';
import { TranslationStrings } from '../i18n/translations';
import { compressPhotoFile } from '../utils/image';
import { ParcheeStepper } from './ParcheeStepper';

interface VoiceCaptureModalProps {
  t: TranslationStrings;
  defaultSpeechLang: SpeechLang;
  isOpen: boolean;
  initialTranscript?: string;
  initialPhoto?: string;
  autoStartMic?: boolean;
  onClose: () => void;
  onPhotoChange: (photoDataUrl?: string) => void;
  onExtract: (transcript: string, photoDataUrl?: string) => void;
}

export function VoiceCaptureModal({
  t,
  defaultSpeechLang,
  isOpen,
  initialTranscript = '',
  initialPhoto,
  autoStartMic = false,
  onClose,
  onPhotoChange,
  onExtract,
}: VoiceCaptureModalProps) {
  const {
    engine,
    setEngine,
    isSupported,
    isListening,
    isTranscribing,
    modelProgress,
    micLevel,
    speechStatus,
    audioInputs,
    selectedDeviceId,
    setSelectedDeviceId,
    audioUrl,
    nativeTranscript,
    transcript,
    interimTranscript,
    error,
    setTranscript,
    startListening,
    stopListening,
    resetTranscript,
  } = useSpeechRecognition(defaultSpeechLang);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const autoStartedRef = useRef(false);

  useEffect(() => {
    if (!isOpen) {
      stopListening();
      autoStartedRef.current = false;
      return;
    }

    if (initialTranscript) {
      setTranscript(initialTranscript);
    } else {
      resetTranscript();
    }

    if (autoStartMic && !autoStartedRef.current && isSupported) {
      autoStartedRef.current = true;
      startListening();
    }
  }, [
    isOpen,
    initialTranscript,
    autoStartMic,
    isSupported,
    setTranscript,
    resetTranscript,
    startListening,
    stopListening,
  ]);

  if (!isOpen) return null;

  const combinedText = [transcript, interimTranscript].filter(Boolean).join(' ').trim();

  const handleToggleMic = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  const handleScenarioClick = (scenarioText: string) => {
    if (isListening) stopListening();
    setTranscript(scenarioText);
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressPhotoFile(file);
      onPhotoChange(compressed);
    } catch {
      // Keep UI responsive if file cannot be read.
    } finally {
      e.target.value = '';
    }
  };

  const handleExtractClick = () => {
    if (!combinedText) return;
    if (isListening) stopListening();
    onExtract(combinedText, initialPhoto);
  };

  const handleSwitchEngine = (nextEngine: VoiceEngine) => {
    if (isListening) stopListening();
    setEngine(nextEngine);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-on-paper/45 backdrop-blur-md p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.heroTitle}
    >
      <div className="animate-apple-sheet w-full max-w-lg rounded-t-3xl sm:rounded-2xl bg-paper shadow-2xl border border-paper-border max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-paper-border bg-paper-elevated rounded-t-3xl sm:rounded-t-2xl">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-paper-accent">
              {t.voiceModalTag}
            </p>
            <h2 className="font-headline text-lg font-bold text-on-paper">{t.voiceModalTitle}</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              stopListening();
              onClose();
            }}
            className="h-9 w-9 rounded-full flex items-center justify-center bg-paper border border-paper-border text-on-paper hover:border-on-paper"
            aria-label="Close voice capture"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ParcheeStepper activeStep={1} />

        <div className="p-5 space-y-5">
          {/* Voice Engine Switcher + Mic Control */}
          <div className="bg-paper-elevated rounded-2xl p-4 border border-paper-border">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wide text-on-paper-muted">
                Voice Model
              </span>
              <div className="inline-flex rounded-full bg-paper border border-paper-border p-0.5">
                <button
                  type="button"
                  onClick={() => handleSwitchEngine('whisper')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold transition ${
                    engine === 'whisper'
                      ? 'bg-on-paper text-paper'
                      : 'text-on-paper-muted hover:text-on-paper'
                  }`}
                >
                  <Cpu className="h-3 w-3" />
                  Whisper AI (Local)
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchEngine('browser')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold transition ${
                    engine === 'browser'
                      ? 'bg-on-paper text-paper'
                      : 'text-on-paper-muted hover:text-on-paper'
                  }`}
                >
                  <Globe className="h-3 w-3" />
                  Browser Speech
                </button>
              </div>
            </div>

            <div className="flex flex-col items-center py-2">
              <div className="relative">
                {isListening && (
                  <span className="absolute inset-0 rounded-full bg-action-orange/35 animate-pulse-ring" />
                )}
                <button
                  type="button"
                  disabled={isTranscribing}
                  onClick={handleToggleMic}
                  className={`relative z-10 h-20 w-20 rounded-full flex items-center justify-center transition active:scale-95 disabled:opacity-60 ${
                    isListening
                      ? 'bg-action-orange text-white'
                      : 'bg-on-paper text-paper ink-ring hover:opacity-90'
                  }`}
                  aria-label={isListening ? 'Stop recording' : 'Start recording'}
                >
                  {isTranscribing ? (
                    <Loader2 className="h-8 w-8 animate-spin" />
                  ) : isListening ? (
                    <Square className="h-7 w-7 fill-white" />
                  ) : isSupported ? (
                    <Mic className="h-8 w-8" />
                  ) : (
                    <MicOff className="h-8 w-8" />
                  )}
                </button>
              </div>
              <p className="mt-4 text-sm font-semibold text-on-paper text-center">
                {isTranscribing
                  ? modelProgress !== null
                    ? `Loading Whisper AI (${modelProgress}%)...`
                    : speechStatus || 'Transcribing your voice...'
                  : isListening
                    ? engine === 'whisper'
                      ? 'Recording... tap Stop to transcribe'
                      : t.voiceListening
                    : t.voiceTapPrompt}
              </p>

              {(isListening || isTranscribing) && (
                <div
                  className="mt-2.5 flex items-center justify-center gap-1 h-5"
                  aria-label="Live microphone level"
                >
                  {[0.4, 0.75, 1, 0.75, 0.4].map((scale, idx) => {
                    const barHeight = Math.max(
                      4,
                      Math.min(20, Math.round((micLevel / 100) * 20 * scale) + 4)
                    );
                    return (
                      <span
                        key={idx}
                        style={{ height: `${barHeight}px` }}
                        className="w-1 rounded-full bg-paper-accent transition-all duration-75"
                      />
                    );
                  })}
                  <span className="ml-2 text-[11px] font-semibold text-on-paper-muted">
                    {engine === 'whisper' && isListening
                      ? micLevel > 5
                        ? 'Mic picking up audio'
                        : 'Waiting for voice...'
                      : speechStatus}
                  </span>
                </div>
              )}

              {engine === 'whisper' && audioInputs.length > 0 && (
                <div className="mt-3 w-full max-w-xs">
                  <select
                    aria-label="Select microphone input"
                    value={selectedDeviceId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setSelectedDeviceId(nextId);
                      if (isListening) {
                        stopListening();
                      }
                    }}
                    className="w-full rounded-full border border-paper-border bg-paper px-3 py-1.5 text-[11px] font-medium text-on-paper-muted focus:border-on-paper focus:outline-none truncate"
                  >
                    <option value="">Default Microphone</option>
                    {audioInputs.map((dev, i) => (
                      <option key={dev.deviceId || i} value={dev.deviceId}>
                        {dev.label || `Microphone ${i + 1}`}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {audioUrl && (
              <div className="mt-3 rounded-xl bg-paper border border-paper-border p-2.5 flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-on-paper-muted shrink-0">
                  Recorded audio:
                </span>
                <audio controls src={audioUrl} className="h-8 w-full max-w-[260px]" />
              </div>
            )}

            {error && (
              <div className="mt-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-3.5 py-2.5 text-xs font-medium text-amber-900 dark:text-amber-200">
                {error}
              </div>
            )}
          </div>

          {/* Spoken Language Verification (shown when distinct from English translation) */}
          {nativeTranscript && nativeTranscript.trim() !== combinedText.trim() && (
            <div className="rounded-xl bg-paper-elevated border border-paper-border px-4 py-3 space-y-1">
              <span className="block text-[11px] font-bold uppercase tracking-wide text-paper-accent">
                What You Spoke (Original Language)
              </span>
              <p className="text-sm font-medium text-on-paper leading-relaxed">
                {nativeTranscript}
              </p>
            </div>
          )}

          {/* Transcript Box */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="saathi-transcript"
                className="text-xs font-semibold uppercase tracking-wide text-on-paper-muted"
              >
                {nativeTranscript
                  ? 'English Translation (For Parchee & WhatsApp)'
                  : 'Transcript (Editable)'}
              </label>
              {combinedText && (
                <button
                  type="button"
                  onClick={resetTranscript}
                  className="text-xs font-semibold text-on-paper-muted hover:text-action-orange"
                >
                  Clear
                </button>
              )}
            </div>
            <textarea
              id="saathi-transcript"
              rows={3}
              value={combinedText}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder='Example: "Ramesh bhai se Sharma distributor ka maal aaya tha. Do Parle-G ke carton damaged hain. Next order mein 850 rupaye adjust kar denge."'
              className="w-full rounded-xl border border-paper-border bg-paper-elevated/60 px-4 py-3 text-sm text-on-paper placeholder:text-on-paper-muted/60 focus:border-on-paper focus:outline-none"
            />
          </div>

          {/* Optional Snap Proof */}
          <div className="flex items-center justify-between gap-3 rounded-xl bg-paper-elevated border border-paper-border px-4 py-3">
            <div className="flex items-center gap-3 min-w-0">
              {initialPhoto ? (
                <img
                  src={initialPhoto}
                  alt="Attached proof"
                  className="h-11 w-11 rounded-lg object-cover border border-paper-border shrink-0"
                />
              ) : (
                <div className="h-10 w-10 rounded-full bg-paper border border-paper-border flex items-center justify-center text-on-paper-muted shrink-0">
                  <Camera className="h-4 w-4" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-sm font-semibold text-on-paper">{t.snapProof}</p>
                <p className="text-xs text-on-paper-muted truncate">
                  {initialPhoto ? t.photoReady : 'Attach photo of damaged carton or parchee'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handlePhotoUpload}
                className="hidden"
              />
              {initialPhoto && (
                <button
                  type="button"
                  onClick={() => onPhotoChange(undefined)}
                  className="text-xs font-semibold text-action-orange px-2 py-1"
                >
                  Remove
                </button>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="rounded-full border border-paper-border bg-paper px-3 py-1.5 text-xs font-semibold text-on-paper hover:border-on-paper"
              >
                {initialPhoto ? 'Change' : t.snapProof}
              </button>
            </div>
          </div>

          {/* Demo Scenarios */}
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <Sparkles className="h-3.5 w-3.5 text-paper-accent" />
              <span className="text-xs font-semibold uppercase tracking-wide text-on-paper-muted">
                {t.trySaying}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2">
              {DEMO_SCENARIOS.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => handleScenarioClick(sc.transcript)}
                  className="apple-card text-left rounded-xl border border-paper-border bg-paper-elevated px-4 py-3 hover:border-on-paper active:scale-[0.99]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-on-paper">{sc.title}</span>
                    <span className="text-xs font-semibold text-paper-accent">{sc.hindiTag}</span>
                  </div>
                  <p className="mt-1 text-xs text-on-paper-muted line-clamp-2">“{sc.transcript}”</p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer CTA */}
        <div className="sticky bottom-0 bg-paper-elevated border-t border-paper-border px-5 py-4 flex items-center gap-3 rounded-b-2xl">
          <button
            type="button"
            onClick={() => {
              stopListening();
              onClose();
            }}
            className="px-4 py-2.5 rounded-xl border border-paper-border bg-paper text-sm font-semibold text-on-paper-muted hover:text-on-paper"
          >
            {t.cancel}
          </button>
          <button
            type="button"
            disabled={!combinedText || isTranscribing}
            onClick={handleExtractClick}
            className="flex-1 py-3 px-5 rounded-xl bg-paper-accent text-on-paper-accent text-sm font-semibold hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed transition"
          >
            {t.extractBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
