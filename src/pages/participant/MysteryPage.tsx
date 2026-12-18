import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  CheckCircle2,
  Eye,
  Gift,
  HelpCircle,
  Lock,
  MailOpen,
  MapPin,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { MissionCard } from '@/components/common/MissionCard';
import { Modal } from '@/components/common/Modal';
import { useExchangeState } from '@/hooks/useExchangeState';
import { useToast } from '@/hooks/useToast';
import { formatCurrency } from '@/utils/formatters';

const BURST_PARTICLES = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  angle: (i * 20 * Math.PI) / 180,
  distance: 65 + (i % 3) * 32,
  color: i % 3 === 0 ? '#D8B76A' : i % 3 === 1 ? '#F8F5ED' : '#B83A45',
  size: 4 + (i % 3) * 2,
}));

export const MysteryPage: React.FC = () => {
  const {
    missions,
    mysteryState,
    recipientProfile,
    openMysteryEnvelope,
    discoverClue,
    askDetectiveQuestion,
    solveGrandRevealPuzzle,
    skipMission,
  } = useExchangeState();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [burstKey, setBurstKey] = useState(0);
  const [selectedMissionId, setSelectedMissionId] = useState<string>('msn-01');
  const [wishlistModalOpen, setWishlistModalOpen] = useState(false);
  const [detectivePrompt, setDetectivePrompt] = useState('');
  const [riddleAnswer, setRiddleAnswer] = useState('');
  const [celebrating, setCelebrating] = useState(false);

  const completedOrSkipped = missions.filter(
    (m) => m.status === 'completed' || m.status === 'skipped',
  ).length;
  const missionPct = Math.round((completedOrSkipped / missions.length) * 100);

  const selectedMission = useMemo(
    () => missions.find((m) => m.id === selectedMissionId) ?? missions[0],
    [missions, selectedMissionId],
  );

  const handleRevealEnvelope = () => {
    openMysteryEnvelope();
    setBurstKey((k) => k + 1);
    showToast(
      'Mystery Envelope Unsealed!',
      `Codename "${recipientProfile.codename}" dossier revealed (mock recipient).`,
    );
  };

  const handleDiscoverClue = (clueId: string, label: string) => {
    discoverClue(clueId);
    showToast('Clue Discovered', `${label} added to your detective notebook.`);
  };

  const handleSendDetectiveQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!detectivePrompt.trim()) return;
    askDetectiveQuestion(detectivePrompt);
    setDetectivePrompt('');
    showToast(
      'Detective Inquiry Sent',
      'Simulated clue reply received & Mission 2 updated.',
    );
  };

  const handleSolveRiddle = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = riddleAnswer.trim().toLowerCase();
    if (!['snow', 'snowflake', 'snowflakes', 'frost'].some((ans) => cleaned.includes(ans))) {
      showToast(
        'Close, detective!',
        'Hint: Think of quiet winter crystals falling from midnight skies.',
        'warning',
      );
      return;
    }
    solveGrandRevealPuzzle();
    setCelebrating(true);
    setBurstKey((k) => k + 1);
    showToast('Grand Reveal Solved!', 'All mystery clues unlocked · North Star Crest awarded!');
    window.setTimeout(() => setCelebrating(false), 3500);
  };

  return (
    <div className="space-y-6">
      {/* Illustrated Mystery Envelope + Particle Reveal */}
      <section className="glass-panel-elevated relative overflow-hidden rounded-3xl p-6 sm:p-8">
        {/* Particle Burst Layer */}
        <AnimatePresence>
          {burstKey > 0 && (
            <div
              key={burstKey}
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 z-20"
            >
              {BURST_PARTICLES.map((p) => (
                <motion.span
                  key={p.id}
                  initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                  animate={{
                    x: Math.cos(p.angle) * p.distance * 2.1,
                    y: Math.sin(p.angle) * p.distance * 1.6,
                    opacity: 0,
                    scale: 0.3,
                  }}
                  transition={{ duration: 1.15, ease: 'easeOut' }}
                  style={{
                    width: p.size,
                    height: p.size,
                    backgroundColor: p.color,
                  }}
                  className="absolute rounded-full"
                />
              ))}
            </div>
          )}
        </AnimatePresence>

        <div className="grid items-center gap-7 lg:grid-cols-12">
          {/* Illustrated Envelope */}
          <div className="flex flex-col items-center justify-center lg:col-span-5">
            <motion.div
              whileHover={{ y: -3, scale: 1.01 }}
              className="relative w-full max-w-xs cursor-pointer"
              onClick={handleRevealEnvelope}
            >
              <svg
                viewBox="0 0 320 210"
                className="w-full drop-shadow-[0_14px_30px_rgba(0,0,0,0.55)]"
                aria-label="Illustrated Mystery Envelope"
              >
                <defs>
                  <linearGradient id="envBody" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#13294B" />
                    <stop offset="100%" stopColor="#09162B" />
                  </linearGradient>
                  <linearGradient id="envGold" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#D8B76A" />
                    <stop offset="100%" stopColor="#F1DFAF" />
                  </linearGradient>
                </defs>
                <rect
                  x="12"
                  y="24"
                  width="296"
                  height="172"
                  rx="16"
                  fill="url(#envBody)"
                  stroke="#D8B76A"
                  strokeOpacity="0.55"
                  strokeWidth="2"
                />
                <path
                  d="M14 192 L160 102 L306 192"
                  fill="none"
                  stroke="#D8B76A"
                  strokeOpacity="0.28"
                  strokeWidth="1.5"
                />
                <path
                  d={
                    mysteryState.envelopeOpened
                      ? 'M14 26 L160 4 L306 26 L160 110 Z'
                      : 'M14 26 L160 124 L306 26 Z'
                  }
                  fill="#17335C"
                  stroke="#D8B76A"
                  strokeOpacity="0.5"
                  strokeWidth="1.5"
                />
                {/* Wax Seal */}
                <circle
                  cx="160"
                  cy={mysteryState.envelopeOpened ? 72 : 118}
                  r="24"
                  fill="#B83A45"
                  stroke="url(#envGold)"
                  strokeWidth="2.5"
                />
                <path
                  d={
                    mysteryState.envelopeOpened
                      ? 'M160 58 L163 68 L173 72 L163 76 L160 86 L157 76 L147 72 L157 68 Z'
                      : 'M160 104 L163 114 L173 118 L163 122 L160 132 L157 122 L147 118 L157 114 Z'
                  }
                  fill="#FBF4E4"
                />
              </svg>

              {!mysteryState.envelopeOpened && (
                <p className="mt-2 text-center text-xs font-medium text-champagne-200">
                  Click the wax seal to open your mystery envelope
                </p>
              )}
            </motion.div>
          </div>

          {/* Recipient Reveal Card or Sealed Prompt */}
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-rose-400/35 bg-festive-red/15 px-3 py-1 text-xs font-semibold text-rose-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Mock Recipient Reveal · Other Assignments Stay Private</span>
            </div>

            {!mysteryState.envelopeOpened ? (
              <div className="mt-4 space-y-4">
                <h2 className="font-display text-2xl font-semibold text-frost-white sm:text-3xl">
                  Your Mystery Recipient Awaits
                </h2>
                <p className="text-sm leading-relaxed text-frost-muted">
                  Break the crimson wax seal to reveal your mock recipient’s profile, interests,
                  and seasonal clues. No other participants’ pairings are stored or visible.
                </p>
                <button
                  type="button"
                  onClick={handleRevealEnvelope}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-champagne-400 to-champagne-500 px-5 py-3 text-sm font-semibold text-midnight-950 shadow-gold transition hover:brightness-110"
                >
                  <MailOpen className="h-4 w-4" />
                  Unseal & Reveal Recipient
                </button>
              </div>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.35 }}
                className="mt-4 rounded-2xl border border-champagne-400/35 bg-midnight-900/75 p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-champagne-300">
                      Codename: {recipientProfile.codename} · {recipientProfile.mysteryTheme}
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-semibold text-frost-white">
                      {recipientProfile.displayAlias}
                    </h2>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-frost-muted">
                      <MapPin className="h-3.5 w-3.5 text-champagne-300" />
                      {recipientProfile.regionHint}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setWishlistModalOpen(true)}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-champagne-400 to-champagne-500 px-4 py-2 text-xs font-semibold text-midnight-950 transition hover:brightness-110"
                  >
                    <Gift className="h-4 w-4" />
                    View Recipient Wishlist
                  </button>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-frost-muted">
                  {recipientProfile.personalityNote}
                </p>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-champagne-200">
                      Interests
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {recipientProfile.interests.map((int) => (
                        <span
                          key={int}
                          className="rounded-full border border-champagne-400/25 bg-champagne-400/10 px-2.5 py-0.5 text-[11px] text-champagne-100"
                        >
                          {int}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-champagne-200">
                      Gift Preferences
                    </p>
                    <ul className="space-y-1 text-[11px] text-frost-muted">
                      {recipientProfile.giftPreferences.map((pref) => (
                        <li key={pref}>• {pref}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </section>

      {/* Mystery Missions Progress */}
      <section className="glass-panel rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-champagne-300" />
            <h3 className="font-display text-base font-semibold text-frost-white">
              Mystery Missions Progress
            </h3>
          </div>
          <span className="font-mono text-sm font-semibold text-champagne-200">
            {completedOrSkipped} / {missions.length} Missions ({missionPct}%)
          </span>
        </div>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-midnight-900">
          <div
            className="h-full rounded-full bg-gradient-to-r from-champagne-500 to-emerald-400 transition-all duration-300"
            style={{ width: `${missionPct}%` }}
          />
        </div>
      </section>

      {/* Missions List + Interactive Workbench */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-5">
          {missions.map((mission) => (
            <MissionCard
              key={mission.id}
              mission={mission}
              isActive={selectedMission.id === mission.id}
              onSelect={() => setSelectedMissionId(mission.id)}
              onSkip={(id) => {
                skipMission(id);
                showToast('Optional mission skipped', 'Next mission unlocked.', 'info');
              }}
            />
          ))}
        </div>

        <div className="glass-panel-elevated rounded-3xl p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-champagne-300">
                {selectedMission.subtitle}
              </p>
              <h3 className="font-display text-xl font-semibold text-frost-white">
                {selectedMission.title}
              </h3>
            </div>
            <span className="rounded-full border border-champagne-400/30 bg-champagne-400/10 px-3 py-1 text-xs font-medium text-champagne-200">
              {selectedMission.rewardBadge}
            </span>
          </div>

          {selectedMission.status === 'locked' ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Lock className="h-8 w-8 text-frost-slate" />
              <p className="mt-3 text-sm font-medium text-frost-white">Mission Locked</p>
              <p className="mt-1 text-xs text-frost-muted">
                Complete or skip the preceding mission to unlock this challenge.
              </p>
            </div>
          ) : selectedMission.id === 'msn-01' ? (
            <div className="space-y-4">
              <p className="text-xs leading-relaxed text-frost-muted">
                Mark recipient clues as discovered below ({mysteryState.discoveredClueIds.length}
                /4 discovered). Discovering 2+ clues completes Mission 1.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {mysteryState.recipientClues.map((clue) => {
                  const isDiscovered = mysteryState.discoveredClueIds.includes(clue.id);
                  return (
                    <div
                      key={clue.id}
                      className={`rounded-2xl border p-4 ${
                        isDiscovered
                          ? 'border-emerald-400/35 bg-emerald-950/20'
                          : 'border-champagne-400/25 bg-midnight-900/65'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-champagne-200">{clue.label}</span>
                        {isDiscovered ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                        ) : (
                          <Eye className="h-4 w-4 text-champagne-300" />
                        )}
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-frost-muted">{clue.value}</p>
                      {!isDiscovered && (
                        <button
                          type="button"
                          onClick={() => handleDiscoverClue(clue.id, clue.label)}
                          className="mt-3 w-full rounded-lg border border-champagne-400/35 bg-champagne-400/15 py-1.5 text-xs font-semibold text-champagne-100 transition hover:bg-champagne-400/25"
                        >
                          Mark Clue Discovered
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : selectedMission.id === 'msn-02' ? (
            <div className="space-y-4">
              <p className="text-xs text-frost-muted">
                Send an anonymous question to gather gift clues without revealing your identity.
              </p>

              <form onSubmit={handleSendDetectiveQuestion} className="flex gap-2">
                <input
                  type="text"
                  value={detectivePrompt}
                  onChange={(e) => setDetectivePrompt(e.target.value)}
                  placeholder="Ask e.g. 'Do you prefer cozy blankets or artisan snacks?'"
                  className="flex-1 rounded-xl border border-white/10 bg-midnight-900/80 px-3.5 py-2.5 text-xs text-frost-white outline-none focus:border-champagne-400/50"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-champagne-400 px-4 py-2 text-xs font-semibold text-midnight-950"
                >
                  <Send className="h-3.5 w-3.5" />
                  Ask
                </button>
              </form>

              <div className="flex flex-wrap gap-1.5">
                {[
                  'Sweet treats or savory snacks?',
                  'Desk accessories or cozy loungewear?',
                ].map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setDetectivePrompt(q)}
                    className="rounded-full border border-white/10 bg-midnight-900/60 px-2.5 py-1 text-[11px] text-frost-muted hover:text-champagne-200"
                  >
                    + {q}
                  </button>
                ))}
              </div>

              <div className="space-y-2.5">
                {mysteryState.detectiveQuestions.map((dq) => (
                  <div
                    key={dq.id}
                    className="rounded-xl border border-white/10 bg-midnight-900/60 p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between text-champagne-200">
                      <span className="flex items-center gap-1.5 font-semibold">
                        <Search className="h-3.5 w-3.5" />
                        Q: {dq.question}
                      </span>
                      <span className="text-[10px] text-frost-slate">{dq.askedAt}</span>
                    </div>
                    <p className="mt-1.5 text-frost-muted">{dq.answer}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : selectedMission.id === 'msn-03' ? (
            <div className="space-y-4">
              <p className="text-sm leading-relaxed text-frost-muted">
                Open the <strong className="text-frost-white">Gift Genie</strong> prototype to
                brainstorm ideas within your exchange budget. Click{' '}
                <span className="text-champagne-200">“Select Idea for Mission 3”</span> on any
                recommendation card to complete this mission.
              </p>
              <button
                type="button"
                onClick={() => navigate('/app/gift-genie')}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-champagne-400 to-champagne-500 px-5 py-3 text-xs font-semibold text-midnight-950 transition hover:brightness-110"
              >
                <Wand2 className="h-4 w-4" />
                Open Gift Genie
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-2xl border border-champagne-400/30 bg-midnight-900/70 p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-champagne-200">
                  <HelpCircle className="h-4 w-4" />
                  Final Winter Riddle
                </p>
                <p className="mt-2 font-display text-base italic text-frost-white">
                  “I fall without a sound, sparkle beneath starlight, and vanish when held in a
                  warm hand. What am I?”
                </p>
              </div>

              {mysteryState.puzzleSolved ? (
                <motion.div
                  initial={{ scale: 0.96, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="rounded-2xl border border-emerald-400/35 bg-emerald-950/25 p-5 text-center"
                >
                  <Sparkles className="mx-auto h-7 w-7 text-champagne-300" />
                  <h4 className="mt-2 font-display text-lg font-semibold text-frost-white">
                    Grand Reveal Complete!
                  </h4>
                  <p className="mt-1 text-xs text-emerald-200">
                    {celebrating
                      ? 'Celebrating your North Star Crest achievement!'
                      : 'You solved the winter riddle and unlocked every clue.'}
                  </p>
                </motion.div>
              ) : (
                <form onSubmit={handleSolveRiddle} className="flex gap-2">
                  <input
                    type="text"
                    value={riddleAnswer}
                    onChange={(e) => setRiddleAnswer(e.target.value)}
                    placeholder="Enter your answer (e.g. Snow)"
                    className="flex-1 rounded-xl border border-white/10 bg-midnight-900/80 px-3.5 py-2.5 text-xs text-frost-white outline-none focus:border-champagne-400/50"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-gradient-to-r from-champagne-400 to-champagne-500 px-5 py-2.5 text-xs font-semibold text-midnight-950"
                  >
                    Unlock Reveal
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Recipient Wishlist Modal */}
      <Modal
        isOpen={wishlistModalOpen}
        onClose={() => setWishlistModalOpen(false)}
        title={`${recipientProfile.codename}’s Mock Wishlist`}
        subtitle="Preview wishes for your assigned mock recipient only."
      >
        <div className="space-y-3">
          {recipientProfile.wishlistPreview.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-white/10 bg-midnight-900/70 p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-champagne-300">{item.category}</span>
                <span className="font-mono text-xs font-semibold text-champagne-200">
                  {formatCurrency(item.estimatedPrice)}
                </span>
              </div>
              <p className="mt-1 font-display text-sm font-semibold text-frost-white">
                {item.title}
              </p>
              <p className="mt-1 text-xs text-frost-muted">{item.note}</p>
            </div>
          ))}
          <p className="pt-1 text-[11px] text-frost-slate">
            Note: Mock preview data for Phase 2 UI demonstration. Avoids exposing any real
            participant pairings.
          </p>
        </div>
      </Modal>
    </div>
  );
};
