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
import { DEMO_SCENARIOS } from '../data/demoData';
import { SpeechLang } from '../hooks/useSpeechRecognition';
import { TranslationStrings } from '../i18n/translations';
import { Commitment, CommitmentType, NavTab } from '../types';
import { formatINR } from '../utils/format';
import { compressPhotoFile } from '../utils/image';

interface HomePageProps {
  t: TranslationStrings;
  totalPendingAmount: number;
  openCommitmentsCount: number;
  totalRecoveredAmount: number;
  pendingCommitments: Commitment[];
  speechLang: SpeechLang;
  attachedPhoto?: string;
  onAttachPhoto: (photoDataUrl?: string) => void;
  onOpenVoice: (autoStartMic?: boolean) => void;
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
  pendingCommitments,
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

      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-7 sm:pt-9 pb-6 flex flex-col gap-7 text-left">
        {/* Asymmetric Craft Editorial Hero (12-column grid) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center animate-apple-enter">
          {/* Left 7 Columns: Tilted Stamp + Two-Tone Fraunces Serif + Ink Buttons */}
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-block -rotate-1 px-3 py-1 bg-craft-amber-soft border-2 border-on-paper ink-shadow-sm">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-craft-ink">
                {t.eyebrow} · 11 Indian Languages
              </span>
            </div>

            <h1 className="font-serif font-bold text-4xl sm:text-[50px] sm:leading-[54px] tracking-tight text-balance">
              <span className="text-craft-terracotta">
                {t.heroTitle.split(' ').slice(0, 2).join(' ')}{' '}
              </span>
              <span className="text-craft-cobalt dark:text-sky-400 italic">
                {t.heroTitle.split(' ').slice(2).join(' ') || ''}
              </span>
            </h1>

            <p className="text-sm sm:text-base font-medium leading-relaxed text-on-paper-muted max-w-xl">
              {t.heroSubtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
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
                onClick={() => onOpenVoice(true)}
                aria-label={t.heroTitle}
                className="ink-btn px-6 py-3.5 rounded-md bg-craft-terracotta border-2 border-on-paper text-white font-bold text-sm sm:text-base inline-flex items-center gap-3"
              >
                <Mic className="h-5 w-5 stroke-[2.2]" />
                <span>{t.heroTitle}</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="ink-btn px-5 py-3.5 rounded-md bg-paper-elevated border-2 border-on-paper text-on-paper font-bold text-sm inline-flex items-center gap-2"
              >
                <Camera className="h-[18px] w-[18px]" />
                <span>{attachedPhoto ? t.photoReady : t.snapProof}</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenVoice(false)}
                className="px-4 py-3 rounded-md bg-craft-amber-soft border-2 border-on-paper text-craft-ink font-mono text-xs font-bold uppercase tracking-wider hover:opacity-90 transition-opacity inline-flex items-center gap-1.5"
              >
                <Sparkles className="h-4 w-4 text-craft-terracotta" />
                <span>{t.newVoiceParchee}</span>
              </button>

              {attachedPhoto && (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-paper-elevated border-2 border-on-paper">
                  <img
                    src={attachedPhoto}
                    alt="Attached proof"
                    className="h-6 w-6 rounded-sm object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => onAttachPhoto(undefined)}
                    className="font-mono text-xs font-bold text-on-paper-muted hover:text-on-paper"
                  >
                    Clear
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right 5 Columns: Tactile Counter Ledger Snapshot Card */}
          <div className="lg:col-span-5">
            <div className="rounded-xl bg-paper-elevated border-2 border-on-paper ink-shadow p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between border-b-2 border-paper-border pb-3">
                <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-on-paper-muted">
                  Today&apos;s Counter Ledger
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('analytics')}
                  className="font-mono text-[11px] font-bold text-craft-terracotta hover:underline"
                >
                  Open BI →
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('pending')}
                  className="p-3 rounded-lg bg-paper border border-paper-border text-left hover:border-on-paper transition-colors"
                >
                  <span className="font-mono text-[10px] uppercase tracking-wider text-on-paper-muted block">
                    {t.metricPending}
                  </span>
                  <span className="font-serif text-2xl font-bold text-craft-terracotta tabular-nums">
                    {formatINR(totalPendingAmount)}
                  </span>
                </button>
                <div className="p-3 rounded-lg bg-paper border border-paper-border text-left">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-on-paper-muted block">
                    {t.metricRecovered}
                  </span>
                  <span className="font-serif text-2xl font-bold text-emerald-confirm tabular-nums">
                    {formatINR(totalRecoveredAmount)}
                  </span>
                </div>
              </div>

              {topReminder && (
                <button
                  type="button"
                  onClick={() => onRemind(topReminder)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-craft-amber-soft border-2 border-on-paper text-craft-ink flex items-center justify-between gap-2 hover:opacity-95 transition-opacity"
                >
                  <span className="text-xs font-bold truncate">
                    Next Due: {topReminder.supplierName} (
                    {topReminder.amountPromised ? formatINR(topReminder.amountPromised) : t.dueLabel})
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                </button>
              )}
            </div>
          </div>
        </section>

      {/* Before You Pay — Instant Counter Check */}
      <BeforeYouPayCard
        pendingCommitments={pendingCommitments}
        speechLang={speechLang}
        onQuickSettle={onQuickSettle}
        onSettleAll={onSettleAll}
        onPartialSettle={onPartialSettle}
        onRemind={onRemind}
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
