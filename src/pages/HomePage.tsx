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
      {/* Two26 Studio Centered Hero */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 pb-6 text-center space-y-4 animate-apple-enter">
        <div className="flex items-center justify-between max-w-2xl mx-auto text-[11px] font-semibold text-on-paper-muted uppercase tracking-widest">
          <span>{t.eyebrow}</span>
          <span>11 Indian Languages · Zero Login</span>
        </div>

        <h1 className="font-syne font-extrabold text-4xl sm:text-6xl leading-[1.02] tracking-tight text-two-orange uppercase">
          {t.heroTitle}
        </h1>

        <p className="text-sm sm:text-base text-on-paper-muted max-w-xl mx-auto pt-1">
          {t.heroSubtitle}
        </p>

        {/* Primary Action Pills */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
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
            className="pl-5 pr-2 py-2 rounded-full bg-two-orange text-white text-sm font-semibold flex items-center gap-3 hover:opacity-95 transition-opacity shadow-sm"
          >
            <Mic className="h-4 w-4" />
            <span>{t.heroTitle}</span>
            <span className="w-7 h-7 rounded-full bg-white text-two-ink flex items-center justify-center text-xs font-bold">
              ●
            </span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-5 py-3 rounded-full bg-paper-elevated border border-on-paper/20 text-on-paper text-sm font-semibold hover:border-on-paper transition-colors inline-flex items-center gap-2"
          >
            <Camera className="h-4 w-4" />
            <span>{attachedPhoto ? t.photoReady : t.snapProof}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenVoice(false)}
            className="px-5 py-3 rounded-full bg-on-paper text-paper text-sm font-semibold hover:opacity-90 transition-opacity inline-flex items-center gap-2"
          >
            <Sparkles className="h-4 w-4 text-two-orange-bright" />
            <span>{t.newVoiceParchee}</span>
          </button>

          {attachedPhoto && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-paper-elevated border border-on-paper/20">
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

        {/* Two26-Style Flat Line-Art Kirana Parchee Illustration */}
        <div className="pt-3 max-w-2xl mx-auto">
          <img
            src="/two26-hero.png"
            alt="Kirana shopkeeper and distributor carrying a parchee scroll"
            className="w-full h-auto rounded-2xl object-contain"
          />
        </div>
      </section>

      {/* Signature Two26 Marquee Strip */}
      <div className="bg-two-ink text-white py-3 overflow-hidden">
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between gap-6 font-mono text-[11px] uppercase tracking-widest overflow-x-auto whitespace-nowrap">
          <span className="text-two-orange-bright">LET&apos;S MAKE IT MAKE SENSE</span>
          <span>•</span>
          <span>HINGLISH &amp; 11-LANG VOICE MEMORY</span>
          <span>•</span>
          <span className="text-two-orange-bright">WHATSAPP PNG SLIPS INCLUDED</span>
          <span>•</span>
          <span>ALLERGIC TO FORGOTTEN DUES</span>
        </div>
      </div>

      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-7 pb-6 flex flex-col gap-6 text-left">
        {/* Amber Reminder Strip */}
        {topReminder && (
          <button
            type="button"
            onClick={() => onRemind(topReminder)}
            className="w-full p-4 rounded-2xl bg-paper-elevated border border-on-paper/15 hover:border-on-paper transition-colors flex flex-wrap items-center justify-between gap-4 text-left"
          >
            <div className="flex items-center gap-3.5">
              <span className="w-9 h-9 rounded-full bg-two-amber border border-two-ink/20 flex items-center justify-center font-bold text-two-ink shrink-0">
                !
              </span>
              <div>
                <p className="font-semibold text-sm text-on-paper">
                  {topReminder.supplierName} ·{' '}
                  {topReminder.amountPromised ? `${formatINR(topReminder.amountPromised)} ${t.dueLabel}` : t.dueLabel}
                </p>
                <p className="text-xs text-on-paper-muted">
                  {topReminder.productOrIssue} · Polite WhatsApp reminder ready
                </p>
              </div>
            </div>
            <span className="px-4 py-2 rounded-full bg-paper border border-on-paper/15 text-xs font-semibold text-on-paper inline-flex items-center gap-1.5">
              <span>Remind</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </button>
        )}

        {/* 3 Compact Studio Metric Cards */}
        <section aria-label="Counter Metrics" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => onNavigate('pending')}
            className="p-5 rounded-2xl bg-paper-elevated border border-on-paper/15 hover:border-on-paper transition-colors flex items-center justify-between text-left"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-on-paper-muted">
                {t.metricPending}
              </p>
              <p className="font-syne font-extrabold text-3xl text-two-orange tabular-nums mt-1">
                {formatINR(totalPendingAmount)}
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-two-amber text-xs font-semibold text-two-ink">
              Due Next
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('pending')}
            className="p-5 rounded-2xl bg-paper-elevated border border-on-paper/15 hover:border-on-paper transition-colors flex items-center justify-between text-left"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-on-paper-muted">
                {t.metricOpen}
              </p>
              <p className="font-syne font-extrabold text-3xl text-on-paper tabular-nums mt-1">
                {openCommitmentsCount}{' '}
                {openCommitmentsCount === 1 ? t.metricPromiseSingular : t.metricPromisePlural}
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-paper text-xs font-semibold text-on-paper">
              Active
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('analytics')}
            className="p-5 rounded-2xl bg-paper-elevated border border-on-paper/15 hover:border-on-paper transition-colors flex items-center justify-between text-left"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-on-paper-muted">
                {t.metricRecovered}
              </p>
              <p className="font-syne font-extrabold text-3xl text-two-green tabular-nums mt-1">
                {formatINR(totalRecoveredAmount)}
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-two-green text-xs font-semibold text-white">
              BI ↗
            </span>
          </button>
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
