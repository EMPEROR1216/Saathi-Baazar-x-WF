import { BarChart3, ClipboardList, Globe, Home, Moon, Sun, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ConfirmationModal } from './components/ConfirmationModal';
import { SettlementModal } from './components/SettlementModal';
import { VoiceCaptureModal } from './components/VoiceCaptureModal';
import { WhatsAppShareModal } from './components/WhatsAppShareModal';
import { AppLanguage, LANGUAGES, TRANSLATIONS } from './i18n/translations';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { HomePage } from './pages/HomePage';
import { PendingPage } from './pages/PendingPage';
import { SuppliersPage } from './pages/SuppliersPage';
import { useSaathiStore } from './store/useSaathiStore';
import { Commitment, CommitmentDraft, NavTab } from './types';
import { extractTextFromImage } from './utils/ocr';
import { parseTranscriptToDrafts } from './utils/parser';
import { setPersistedSpokenLang } from './utils/spokenLanguages';
import { VoiceActionCommand } from './utils/voiceAssistant';

export function App() {
  const {
    suppliers,
    commitments,
    pendingCommitments,
    settledCommitments,
    totalPendingAmount,
    openCommitmentsCount,
    totalRecoveredAmount,
    confirmDrafts,
    markSettled,
    applyPartialDeduction,
    markWhatsappSent,
    updateSupplierPhone,
    addSupplier,
    resetDemoData,
  } = useSaathiStore();

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [autoStartMic, setAutoStartMic] = useState(false);
  const [voiceInitialText, setVoiceInitialText] = useState('');
  const [attachedPhoto, setAttachedPhoto] = useState<string | undefined>(undefined);
  const [isScanningPhoto, setIsScanningPhoto] = useState(false);

  const [draftsToConfirm, setDraftsToConfirm] = useState<CommitmentDraft[]>([]);
  const [whatsappState, setWhatsappState] = useState<{
    commitments: Commitment[];
    mode: 'confirm' | 'reminder';
  } | null>(null);
  const [settlingCommitment, setSettlingCommitment] = useState<Commitment | null>(null);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('saathi_parchee_theme') === 'dark';
    } catch {
      return false;
    }
  });

  const [appLang, setAppLang] = useState<AppLanguage>(() => {
    try {
      const saved = localStorage.getItem('saathi_parchee_lang') as AppLanguage | null;
      if (saved && saved in TRANSLATIONS) return saved;
    } catch {
      // Ignore storage errors.
    }
    return 'en';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('saathi_parchee_theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage errors.
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem('saathi_parchee_lang', appLang);
      const meta = LANGUAGES.find((l) => l.code === appLang);
      if (meta) {
        setPersistedSpokenLang(meta.speechCode);
      }
    } catch {
      // Ignore storage errors.
    }
  }, [appLang]);

  const t = TRANSLATIONS[appLang];
  const currentLangMeta = LANGUAGES.find((l) => l.code === appLang) ?? LANGUAGES[0];

  const openVoiceModal = (shouldStartMic = false, presetText = '') => {
    setAutoStartMic(shouldStartMic);
    setVoiceInitialText(presetText);
    setVoiceOpen(true);
  };

  const handleExtractTranscript = (transcript: string, photoDataUrl?: string) => {
    const parsed = parseTranscriptToDrafts(transcript, suppliers, photoDataUrl);
    setVoiceOpen(false);
    setVoiceInitialText('');
    setDraftsToConfirm(parsed);
  };

  const handleSelectScenarioDirect = (transcript: string) => {
    const parsed = parseTranscriptToDrafts(transcript, suppliers, attachedPhoto);
    setDraftsToConfirm(parsed);
  };

  const handleSnapProofDirect = async (photoDataUrl?: string) => {
    setAttachedPhoto(photoDataUrl);
    if (!photoDataUrl) return;
    setIsScanningPhoto(true);
    try {
      const scanned = await extractTextFromImage(photoDataUrl);
      if (scanned) {
        const parsed = parseTranscriptToDrafts(scanned, suppliers, photoDataUrl);
        if (parsed.length > 0) {
          setDraftsToConfirm(parsed);
          return;
        }
      }
      openVoiceModal(false, scanned || '');
    } catch {
      openVoiceModal(false, '');
    } finally {
      setIsScanningPhoto(false);
    }
  };

  const handleConfirmSave = (confirmed: CommitmentDraft[]) => {
    const saved = confirmDrafts(confirmed);
    setDraftsToConfirm([]);
    setAttachedPhoto(undefined);
    if (saved.length > 0) {
      setWhatsappState({ commitments: saved, mode: 'confirm' });
    }
  };

  const handleVoiceCommand = (cmd: VoiceActionCommand) => {
    setVoiceOpen(false);
    if (cmd.type === 'navigate') {
      setActiveTab(cmd.tab);
      return;
    }
    if (cmd.type === 'before_you_pay') {
      setActiveTab('home');
      return;
    }
    if (cmd.type === 'remind_supplier') {
      const match = pendingCommitments.find(
        (c) => c.supplierName.toLowerCase() === cmd.supplierName.toLowerCase()
      );
      if (match) {
        setWhatsappState({ commitments: [match], mode: 'reminder' });
      } else {
        setActiveTab('pending');
      }
      return;
    }
    if (cmd.type === 'settle_supplier') {
      const match = pendingCommitments.find(
        (c) => c.supplierName.toLowerCase() === cmd.supplierName.toLowerCase()
      );
      if (match) {
        setSettlingCommitment(match);
      } else {
        setActiveTab('pending');
      }
    }
  };

  const handleConfirmSettle = (commitmentId: string, recoveredAmount: number) => {
    markSettled(commitmentId, recoveredAmount);
    setSettlingCommitment(null);
  };

  const handleQuickSettle = (commitment: Commitment) => {
    if (commitment.amountPromised !== undefined && commitment.amountPromised > 0) {
      markSettled(commitment.id, commitment.amountPromised);
      return;
    }
    if (commitment.quantity?.trim()) {
      markSettled(commitment.id, 0);
      return;
    }
    setSettlingCommitment(commitment);
  };

  const handleSettleAllForSupplier = (supplierCommitments: Commitment[]) => {
    for (const item of supplierCommitments) {
      markSettled(item.id, item.amountPromised ?? 0);
    }
  };

  return (
    <div className="min-h-screen bg-paper text-on-paper flex flex-col justify-between">
      {/* Craft Counter Editorial Header */}
      <header className="sticky top-0 z-30 bg-paper/95 backdrop-blur border-b-2 border-on-paper">
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-4">
          {/* Far-Left Brand */}
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-3 text-left shrink-0 group"
          >
            <img
              src="/icon-192.png"
              alt="Saathi Parchee"
              className="w-10 h-10 rounded-md object-cover border-2 border-on-paper ink-shadow-sm transition-transform duration-200 group-hover:scale-105"
            />
            <div>
              <span className="font-serif text-xl font-bold text-on-paper tracking-tight block leading-none">
                {t.brandName}
              </span>
              <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-on-paper-muted block mt-1">
                Counter Memory
              </span>
            </div>
          </button>

          {/* Center Mono-Uppercase Editorial Navigation (Desktop) */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7"
          >
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className={`inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-widest font-semibold pb-1 transition-colors ${
                activeTab === 'home'
                  ? 'text-craft-terracotta border-b-2 border-craft-terracotta'
                  : 'text-on-paper-muted hover:text-on-paper'
              }`}
            >
              <Home className="h-3.5 w-3.5" />
              <span>{t.navHome}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('pending')}
              className={`inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-widest font-semibold pb-1 transition-colors ${
                activeTab === 'pending'
                  ? 'text-craft-terracotta border-b-2 border-craft-terracotta'
                  : 'text-on-paper-muted hover:text-on-paper'
              }`}
            >
              <ClipboardList className="h-3.5 w-3.5" />
              <span>{t.navPending}</span>
              {openCommitmentsCount > 0 && (
                <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-sm bg-craft-terracotta text-white tabular-nums leading-none">
                  {openCommitmentsCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('suppliers')}
              className={`inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-widest font-semibold pb-1 transition-colors ${
                activeTab === 'suppliers'
                  ? 'text-craft-terracotta border-b-2 border-craft-terracotta'
                  : 'text-on-paper-muted hover:text-on-paper'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>{t.navSuppliers}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('analytics')}
              className={`inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-widest font-semibold pb-1 transition-colors ${
                activeTab === 'analytics'
                  ? 'text-craft-terracotta border-b-2 border-craft-terracotta'
                  : 'text-on-paper-muted hover:text-on-paper'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              <span>Analytics</span>
            </button>
          </nav>

          {/* Far-Right Controls: 5-Language Switcher + Dark/Light Toggle */}
          <div className="flex items-center gap-2.5 shrink-0 justify-self-end">
            <label className="uui-pill relative inline-flex items-center gap-2 h-10 px-4 rounded-full bg-paper-elevated border border-paper-border hover:border-on-paper cursor-pointer">
              <Globe className="h-4 w-4 text-paper-accent shrink-0" />
              <select
                aria-label="Select website language"
                value={appLang}
                onChange={(e) => setAppLang(e.target.value as AppLanguage)}
                className="appearance-none bg-transparent pr-1 text-sm font-bold text-on-paper focus:outline-none cursor-pointer"
              >
                {LANGUAGES.map((lang) => (
                  <option
                    key={lang.code}
                    value={lang.code}
                    className="bg-paper text-on-paper"
                  >
                    {lang.nativeLabel}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              title={darkMode ? 'Light mode' : 'Dark mode'}
              className="uui-pill inline-flex items-center justify-center gap-2 h-10 px-4 rounded-full bg-paper-elevated border border-paper-border text-on-paper hover:border-on-paper text-sm font-bold"
            >
              {darkMode ? (
                <>
                  <Sun className="h-4 w-4 text-amber-accent" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full pb-28 md:pb-10">
        <div key={activeTab} className="animate-apple-enter">
          {activeTab === 'home' && (
            <HomePage
              t={t}
              totalPendingAmount={totalPendingAmount}
              openCommitmentsCount={openCommitmentsCount}
              totalRecoveredAmount={totalRecoveredAmount}
              pendingCommitments={pendingCommitments}
              speechLang={currentLangMeta.speechCode}
              attachedPhoto={attachedPhoto}
              onAttachPhoto={handleSnapProofDirect}
              onOpenVoice={(startMic) => openVoiceModal(Boolean(startMic), '')}
              onSelectScenario={handleSelectScenarioDirect}
              onRemind={(c) => setWhatsappState({ commitments: [c], mode: 'reminder' })}
              onQuickSettle={handleQuickSettle}
              onSettleAll={handleSettleAllForSupplier}
              onPartialSettle={applyPartialDeduction}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'pending' && (
            <PendingPage
              t={t}
              pendingCommitments={pendingCommitments}
              settledCommitments={settledCommitments}
              onRemind={(c) => setWhatsappState({ commitments: [c], mode: 'reminder' })}
              onSettle={(c) => setSettlingCommitment(c)}
              onStartVoice={() => openVoiceModal(false, '')}
            />
          )}

          {activeTab === 'suppliers' && (
            <SuppliersPage
              t={t}
              suppliers={suppliers}
              commitments={commitments}
              onAddSupplier={addSupplier}
              onUpdatePhone={updateSupplierPhone}
              onSettle={(c) => setSettlingCommitment(c)}
              onRemind={(c) => setWhatsappState({ commitments: [c], mode: 'reminder' })}
              onResetDemo={resetDemoData}
            />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsPage
              suppliers={suppliers}
              pendingCommitments={pendingCommitments}
              settledCommitments={settledCommitments}
              onAskBiQuery={(query) => openVoiceModal(false, query)}
            />
          )}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-paper/85 backdrop-blur-xl border-t border-paper-border px-4 py-2"
        aria-label="Mobile navigation"
      >
        <div className="max-w-md mx-auto grid grid-cols-4 gap-1.5">
          {(
            [
              { id: 'home', label: t.navHome, icon: Home },
              { id: 'pending', label: t.navPending, badge: openCommitmentsCount, icon: ClipboardList },
              { id: 'suppliers', label: t.navSuppliers, icon: Users },
              { id: 'analytics', label: 'Analytics', icon: BarChart3 },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex flex-col items-center justify-center py-1.5 rounded-2xl transition-all duration-200 ${
                  active ? 'text-on-paper bg-paper-elevated' : 'text-on-paper-muted'
                }`}
              >
                <div className="relative">
                  <Icon className="h-5 w-5" />
                  {'badge' in tab && tab.badge > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-paper-accent text-on-paper-accent text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {tab.badge}
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-semibold mt-0.5 truncate max-w-full px-1">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals */}
      <VoiceCaptureModal
        t={t}
        defaultSpeechLang={currentLangMeta.speechCode}
        isOpen={voiceOpen}
        initialTranscript={voiceInitialText}
        initialPhoto={attachedPhoto}
        autoStartMic={autoStartMic}
        suppliers={suppliers}
        pendingCommitments={pendingCommitments}
        settledCommitments={settledCommitments}
        totalPendingAmount={totalPendingAmount}
        totalRecoveredAmount={totalRecoveredAmount}
        onClose={() => {
          setVoiceOpen(false);
          setVoiceInitialText('');
        }}
        onPhotoChange={setAttachedPhoto}
        onExtract={handleExtractTranscript}
        onVoiceCommand={handleVoiceCommand}
      />

      <ConfirmationModal
        t={t}
        drafts={draftsToConfirm}
        suppliers={suppliers}
        onCancel={() => {
          setDraftsToConfirm([]);
          setAttachedPhoto(undefined);
        }}
        onConfirm={handleConfirmSave}
      />

      <WhatsAppShareModal
        t={t}
        commitments={whatsappState?.commitments ?? []}
        suppliers={suppliers}
        mode={whatsappState?.mode ?? 'confirm'}
        onClose={() => setWhatsappState(null)}
        onSavePhone={updateSupplierPhone}
        onSent={markWhatsappSent}
      />

      <SettlementModal
        t={t}
        commitment={settlingCommitment}
        onClose={() => setSettlingCommitment(null)}
        onConfirmSettle={handleConfirmSettle}
      />

      {isScanningPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-on-paper/45 backdrop-blur-md p-4"
          role="status"
          aria-live="polite"
        >
          <div className="animate-apple-sheet w-full max-w-sm rounded-2xl bg-paper-elevated border border-paper-border shadow-2xl p-6 flex flex-col items-center text-center gap-3">
            {attachedPhoto && (
              <img
                src={attachedPhoto}
                alt="Scanning Parchee"
                className="h-20 w-20 rounded-xl object-cover border border-paper-border"
              />
            )}
            <div className="h-6 w-6 rounded-full border-2 border-paper-accent border-t-transparent animate-spin" />
            <div>
              <p className="font-headline text-base font-bold text-on-paper">
                Scanning Parchee Photo…
              </p>
              <p className="text-xs text-on-paper-muted mt-0.5">
                Extracting suppliers, items &amp; amounts
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
