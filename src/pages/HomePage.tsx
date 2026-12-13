import {
  ArrowRight,
  Camera,
  ChevronLeft,
  ChevronRight,
  Gift,
  Mic,
  PackageX,
  Receipt,
  Sparkles,
} from 'lucide-react';
import { ChangeEvent, useRef, useState } from 'react';
import { BeforeYouPayCard } from '../components/BeforeYouPayCard';
import { BiInsightsCard } from '../components/BiInsightsCard';
import { DEMO_SCENARIOS } from '../data/demoData';
import { SpeechLang } from '../hooks/useSpeechRecognition';
import { TranslationStrings } from '../i18n/translations';
import { Commitment, CommitmentType, NavTab, Supplier } from '../types';
import { formatINR } from '../utils/format';
import { compressPhotoFile } from '../utils/image';

interface HomePageProps {
  t: TranslationStrings;
  totalPendingAmount: number;
  openCommitmentsCount: number;
  totalRecoveredAmount: number;
  suppliers: Supplier[];
  pendingCommitments: Commitment[];
  settledCommitments: Commitment[];
  speechLang: SpeechLang;
  attachedPhoto?: string;
  onAttachPhoto: (photoDataUrl?: string) => void;
  onOpenVoice: (autoStartMic?: boolean, presetQuery?: string) => void;
  onSelectScenario: (transcript: string) => void;
  onRemind: (commitment: Commitment) => void;
  onQuickSettle: (commitment: Commitment) => void;
  onSettleAll: (commitments: Commitment[]) => void;
  onPartialSettle: (commitments: Commitment[], deductAmount: number) => void;
  onNavigate: (tab: NavTab) => void;
}

const SCENARIO_ICON: Record<CommitmentType, typeof PackageX> = {
  damage_adjustment: PackageX,
  free_scheme: Gift,
  shortage_credit: Receipt,
  discount: Sparkles,
  other: Sparkles,
};

export function HomePage({
  t,
  totalPendingAmount,
  openCommitmentsCount,
  totalRecoveredAmount,
  suppliers,
  pendingCommitments,
  settledCommitments,
  speechLang,
  attachedPhoto,
  onAttachPhoto,
  onOpenVoice,
  onSelectScenario,
  onRemind,
  onQuickSettle,
  onSettleAll,
  onPartialSettle,
  onNavigate,
}: HomePageProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const topReminder = pendingCommitments[0];

  const jumpToSlide = (nextIdx: number) => {
    const bounded = (nextIdx + DEMO_SCENARIOS.length) % DEMO_SCENARIOS.length;
    setActiveSlide(bounded);
    const container = carouselRef.current;
    if (container) {
      const child = container.children[bounded] as HTMLElement | undefined;
      child?.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
    }
  };

  const handlePhotoSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressPhotoFile(file);
      onAttachPhoto(compressed);
    } catch {
      // Ignore invalid image files cleanly.
    } finally {
      e.target.value = '';
    }
  };

  return (
    <>
      {/* Full-Width Compact Summary & Reminder Strip (matches Header width) */}
      <section
        aria-label="Counter summary and reminder"
        className="w-full px-4 sm:px-8 lg:px-10 py-2.5 border-b border-paper-border bg-paper/60 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 text-left animate-apple-enter"
        style={{ animationDelay: '10ms' }}
      >
        <div className="grid grid-cols-3 gap-2 w-full sm:w-auto sm:flex sm:items-center sm:gap-7">
          <button
            type="button"
            onClick={() => onNavigate('pending')}
            className="flex flex-col sm:flex-row sm:items-baseline gap-0.5 sm:gap-1.5 hover:opacity-80 transition-opacity text-left whitespace-nowrap"
          >
            <span className="text-[11px] font-bold uppercase tracking-wide text-on-paper-muted">
              {t.metricPending}
            </span>
            <span className="font-headline text-base sm:text-lg font-extrabold text-on-paper tabular-nums">
              {formatINR(totalPendingAmount)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('pending')}
            className="flex flex-col sm:flex-row sm:items-baseline gap-0.5 sm:gap-1.5 hover:opacity-80 transition-opacity text-left whitespace-nowrap"
          >
            <span className="text-[11px] font-bold uppercase tracking-wide text-on-paper-muted">
              {t.metricOpen}
            </span>
            <span className="text-sm sm:text-base font-bold text-on-paper tabular-nums whitespace-nowrap">
              {openCommitmentsCount}{' '}
              {openCommitmentsCount === 1 ? t.metricPromiseSingular : t.metricPromisePlural}
            </span>
          </button>

          <div className="flex flex-col sm:flex-row sm:items-baseline gap-0.5 sm:gap-1.5 text-left whitespace-nowrap">
            <span className="text-[11px] font-bold uppercase tracking-wide text-on-paper-muted">
              {t.metricRecovered}
            </span>
            <span className="font-headline text-base sm:text-lg font-extrabold text-emerald-confirm tabular-nums">
              {formatINR(totalRecoveredAmount)}
            </span>
          </div>
        </div>

        {topReminder && (
          <button
            type="button"
            onClick={() => onRemind(topReminder)}
            className="uui-pill group w-full sm:w-auto inline-flex items-center justify-between sm:justify-start gap-2.5 px-3.5 py-1.5 rounded-full bg-paper-elevated border border-paper-border hover:border-on-paper text-on-paper text-left shrink-0"
          >
            <span className="inline-flex items-center gap-2 min-w-0">
              <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-accent opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-accent" />
              </span>
              <span className="text-xs font-bold whitespace-nowrap">{topReminder.supplierName}</span>
              <span className="text-xs font-semibold text-on-paper-muted tabular-nums whitespace-nowrap">
                {topReminder.amountPromised
                  ? `${formatINR(topReminder.amountPromised)} ${t.dueLabel}`
                  : t.dueLabel}
              </span>
            </span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-on-paper transition-transform duration-200 group-hover:translate-x-1" />
          </button>
        )}
      </section>

      <div className="w-full max-w-6xl mx-auto px-4 sm:px-8 pt-6 sm:pt-8 pb-6 flex flex-col items-center text-center gap-5 sm:gap-6">

      {/* Bold Minimalist Hero Stage */}
      <div
        className="flex flex-col items-center gap-2 max-w-2xl animate-apple-enter"
        style={{ animationDelay: '20ms' }}
      >
        <span className="text-xs font-bold text-on-paper-muted uppercase tracking-[0.22em]">
          {t.eyebrow}
        </span>
        <h1 className="font-headline text-3xl sm:text-[42px] sm:leading-[48px] font-extrabold tracking-tight text-on-paper text-balance">
          {t.heroTitle}
        </h1>
        <p className="text-sm sm:text-base font-medium leading-[23px] text-on-paper-muted text-pretty max-w-lg">
          {t.heroSubtitle}
        </p>
      </div>

      {/* Centered Circular Mic Focal Point + Bold Action Pills */}
      <div
        className="flex flex-col items-center gap-4 animate-apple-enter"
        style={{ animationDelay: '80ms' }}
      >
        <button
          type="button"
          onClick={() => onOpenVoice(true)}
          aria-label={t.heroTitle}
          className="ink-ring w-24 h-24 rounded-full bg-on-paper text-paper flex items-center justify-center active:scale-95"
        >
          <Mic className="h-10 w-10 stroke-[2.2]" />
        </button>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handlePhotoSelect}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="uui-pill inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full bg-paper-elevated text-on-paper border border-paper-border hover:border-on-paper text-sm font-bold"
          >
            <Camera className="h-[18px] w-[18px]" />
            <span>{attachedPhoto ? t.photoReady : t.snapProof}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenVoice(false)}
            className="uui-pill inline-flex items-center justify-center gap-2 h-11 px-6 rounded-full bg-paper-accent text-on-paper-accent hover:opacity-95 text-sm font-bold shadow-sm"
          >
            <Sparkles className="h-[18px] w-[18px]" />
            <span>{t.newVoiceParchee}</span>
          </button>

          {attachedPhoto && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-paper-elevated border border-paper-border">
              <img
                src={attachedPhoto}
                alt="Attached proof"
                className="h-6 w-6 rounded-full object-cover"
              />
              <button
                type="button"
                onClick={() => onAttachPhoto(undefined)}
                className="text-xs font-bold text-on-paper-muted hover:text-on-paper"
              >
                Clear
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Before You Pay — Instant Counter Check */}
      <BeforeYouPayCard
        pendingCommitments={pendingCommitments}
        speechLang={speechLang}
        onQuickSettle={onQuickSettle}
        onSettleAll={onSettleAll}
        onPartialSettle={onPartialSettle}
        onRemind={onRemind}
      />

      {/* Conversational BI & Supplier Relationship Insights */}
      <BiInsightsCard
        suppliers={suppliers}
        pendingCommitments={pendingCommitments}
        settledCommitments={settledCommitments}
        onAskBiQuery={(query) => onOpenVoice(false, query)}
      />

      {/* UntitledUI Card Header + Interactive Scenario Carousel */}
      <section
        aria-label="Quick voice examples"
        className="w-full pt-4 border-t border-paper-border flex flex-col gap-3 text-left animate-apple-enter"
        style={{ animationDelay: '140ms' }}
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-on-paper tracking-tight">{t.trySaying}</h2>
            <p className="text-xs font-medium text-on-paper-muted">{t.clickToTest}</p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => jumpToSlide(activeSlide - 1)}
              aria-label="Previous scenario"
              className="h-8 w-8 rounded-full bg-paper-elevated border border-paper-border flex items-center justify-center text-on-paper hover:border-on-paper transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => jumpToSlide(activeSlide + 1)}
              aria-label="Next scenario"
              className="h-8 w-8 rounded-full bg-paper-elevated border border-paper-border flex items-center justify-center text-on-paper hover:border-on-paper transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div
          ref={carouselRef}
          className="flex md:grid md:grid-cols-3 gap-3.5 overflow-x-auto md:overflow-visible snap-x snap-mandatory pb-1 md:pb-0 no-scrollbar"
        >
          {DEMO_SCENARIOS.map((scenario, idx) => {
            const Icon = SCENARIO_ICON[scenario.type] ?? Sparkles;
            const isHighlighted = idx === activeSlide;
            return (
              <button
                key={scenario.id}
                type="button"
                onClick={() => {
                  setActiveSlide(idx);
                  onSelectScenario(scenario.transcript);
                }}
                className={`apple-card group min-w-[82%] sm:min-w-[60%] md:min-w-0 snap-start p-4 rounded-2xl bg-paper-elevated/90 border text-left flex flex-col justify-between gap-2.5 active:scale-[0.99] ${
                  isHighlighted
                    ? 'border-paper-accent/70 ring-1 ring-paper-accent/20'
                    : 'border-paper-border hover:border-on-paper/70'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="h-9 w-9 rounded-xl bg-paper border border-paper-border flex items-center justify-center text-paper-accent shrink-0 group-hover:scale-105 transition-transform duration-200">
                    <Icon className="h-[18px] w-[18px]" />
                  </div>
                  <div className="min-w-0">
                    <span className="block text-[15px] font-bold text-on-paper leading-tight">
                      {scenario.title}
                    </span>
                    <span className="block text-xs font-bold text-paper-accent mt-0.5">
                      {scenario.hindiTag}
                    </span>
                  </div>
                </div>
                <span className="text-xs leading-[18px] font-medium text-on-paper-muted line-clamp-2">
                  “{scenario.transcript}”
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex md:hidden items-center justify-center gap-1.5 pt-1">
          {DEMO_SCENARIOS.map((sc, idx) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => jumpToSlide(idx)}
              aria-label={`Go to ${sc.title}`}
              className={`h-1.5 rounded-full transition-all ${
                idx === activeSlide ? 'w-5 bg-paper-accent' : 'w-1.5 bg-paper-border'
              }`}
            />
          ))}
        </div>
      </section>
      </div>
    </>
  );
}
