import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Gift,
  MessageSquareLock,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { CountdownTimer } from '@/components/common/CountdownTimer';
import { EventCard } from '@/components/common/EventCard';
import { NotificationPanel } from '@/components/common/NotificationPanel';
import { StatCard } from '@/components/common/StatCard';
import { useAuth } from '@/hooks/useAuth';
import { useExchangeState } from '@/hooks/useExchangeState';
import { useToast } from '@/hooks/useToast';
import { formatCurrency } from '@/utils/formatters';

export const ParticipantDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const {
    events,
    wishlist,
    missions,
    mysteryState,
    notifications,
    deadlines,
    giftPrepProgress,
    setGiftPrepProgress,
    markNotificationsRead,
  } = useExchangeState();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const activeEvent = events[0];
  const wishlistTarget = 5;
  const wishlistPercent = Math.min(100, Math.round((wishlist.length / wishlistTarget) * 100));
  const completedMissions = missions.filter(
    (m) => m.status === 'completed' || m.status === 'skipped',
  ).length;
  const missionPercent = Math.round((completedMissions / Math.max(1, missions.length)) * 100);

  const quickActions = [
    {
      title: 'Mystery Reveal',
      desc: mysteryState.envelopeOpened
        ? `Inspect ${mysteryState.recipientCodename}’s dossier & clues`
        : 'Unseal your animated Christmas mystery envelope',
      to: '/app/mystery',
      icon: Sparkles,
      accent: 'text-champagne-300 border-champagne-400/30 bg-champagne-400/10',
    },
    {
      title: 'Manage Wishlist',
      desc: `${wishlist.length} wishes saved · Add, edit, or prioritize`,
      to: '/app/wishlist',
      icon: Gift,
      accent: 'text-emerald-300 border-emerald-400/30 bg-emerald-400/10',
    },
    {
      title: 'Consult Gift Genie',
      desc: 'Generate prototype gift ideas tailored to your budget',
      to: '/app/gift-genie',
      icon: Wand2,
      accent: 'text-sky-300 border-sky-400/30 bg-sky-400/10',
    },
    {
      title: 'Whisper Lounge',
      desc: 'Send anonymous clues & questions to Santa or recipient',
      to: '/app/messages',
      icon: MessageSquareLock,
      accent: 'text-rose-300 border-rose-400/30 bg-festive-red/15',
    },
  ];

  return (
    <div className="space-y-6">
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-panel-elevated relative overflow-hidden rounded-3xl p-6 sm:p-7"
      >
        <div className="grid items-center gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-champagne-400/35 bg-champagne-400/10 px-3 py-1 text-xs font-medium text-champagne-200">
              <Sparkles className="h-3.5 w-3.5" />
              Season’s Greetings, {user?.name ?? 'Elena Rostova'}
            </span>
            <h2 className="mt-3 font-display text-2xl font-semibold text-frost-white sm:text-3xl">
              Your Christmas Mystery Awaits
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-frost-muted">
              Active in <strong className="text-frost-white">{activeEvent.name}</strong> ·
              Exchange Date{' '}
              <strong className="text-champagne-200">
                {new Date(activeEvent.exchangeDeadline).toLocaleDateString()}
              </strong>{' '}
              · Budget{' '}
              <strong className="text-champagne-200">
                {formatCurrency(activeEvent.giftBudget.min, activeEvent.giftBudget.currency)}–
                {formatCurrency(activeEvent.giftBudget.max, activeEvent.giftBudget.currency)}
              </strong>
              .
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate('/app/mystery')}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-champagne-400 to-champagne-500 px-4 py-2.5 text-xs font-semibold text-midnight-950 transition hover:brightness-110"
              >
                {mysteryState.envelopeOpened ? 'Open Mystery Dossier' : 'Reveal Mystery Envelope'}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/app/gift-genie')}
                className="inline-flex items-center gap-2 rounded-xl border border-champagne-400/35 bg-white/5 px-4 py-2.5 text-xs font-semibold text-champagne-200 transition hover:bg-champagne-400/10"
              >
                Ask Gift Genie
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <CountdownTimer targetIso={activeEvent.exchangeDeadline} label="Christmas Exchange" />
          </div>
        </div>
      </motion.section>

      {/* Key Metrics */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Mystery Missions"
          value={`${missionPercent}%`}
          subtitle={`${completedMissions} of ${missions.length} missions completed`}
          icon={Sparkles}
          accent="crimson"
          trend={
            mysteryState.envelopeOpened
              ? `Codename: ${mysteryState.recipientCodename}`
              : 'Envelope Sealed'
          }
        />
        <StatCard
          title="Wishlist Completion"
          value={`${wishlistPercent}%`}
          subtitle={`${wishlist.length} of ${wishlistTarget} recommended gifts`}
          icon={Gift}
          accent="gold"
          trend={wishlistPercent >= 80 ? 'Ready for Santa' : 'Add more ideas'}
        />
        <StatCard
          title="Gift Preparation"
          value={`${giftPrepProgress}%`}
          subtitle="Current gifting preparation milestone"
          icon={CheckCircle2}
          accent="emerald"
          trend={giftPrepProgress === 100 ? 'Wrapped & Ready' : 'In Progress'}
        />
      </section>

      {/* Quick Action Cards */}
      <section>
        <h3 className="mb-3 font-display text-base font-semibold text-frost-white">
          Quick Actions
        </h3>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {quickActions.map((qa) => {
            const Icon = qa.icon;
            return (
              <button
                key={qa.to}
                type="button"
                onClick={() => navigate(qa.to)}
                className="glass-panel group flex flex-col items-start rounded-2xl p-4 text-left transition hover:-translate-y-0.5 hover:border-champagne-400/40"
              >
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-xl border ${qa.accent}`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <p className="mt-3 font-display text-sm font-semibold text-frost-white group-hover:text-champagne-200">
                  {qa.title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-frost-muted">{qa.desc}</p>
              </button>
            );
          })}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <EventCard
            event={activeEvent}
            actionLabel="Explore Mystery Missions"
            onAction={() => navigate('/app/mystery')}
          />

          <div className="glass-panel rounded-2xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-semibold text-frost-white">
                  Gift Preparation Status
                </h3>
                <p className="text-xs text-frost-muted">
                  Update your gifting milestone (persisted locally)
                </p>
              </div>
              <span className="font-mono text-sm font-semibold text-champagne-200">
                {giftPrepProgress}%
              </span>
            </div>

            <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-midnight-900">
              <div
                className="h-full rounded-full bg-gradient-to-r from-festive-red via-champagne-400 to-emerald-400 transition-all duration-300"
                style={{ width: `${giftPrepProgress}%` }}
              />
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {[
                { label: 'Browsing Ideas', pct: 25 },
                { label: 'Gift Selected', pct: 50 },
                { label: 'Ordered / Crafted', pct: 75 },
                { label: 'Wrapped & Ready', pct: 100 },
              ].map((step) => (
                <button
                  key={step.label}
                  type="button"
                  onClick={() => {
                    setGiftPrepProgress(step.pct);
                    showToast('Gift status updated', `${step.label} (${step.pct}%)`);
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    giftPrepProgress === step.pct
                      ? 'border-champagne-400/55 bg-champagne-400/15 text-champagne-100'
                      : 'border-white/10 bg-midnight-900/60 text-frost-muted hover:text-frost-white'
                  }`}
                >
                  {step.label} ({step.pct}%)
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <div className="glass-panel rounded-2xl p-5">
            <div className="mb-4 flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-champagne-300" />
              <h3 className="font-display text-base font-semibold text-frost-white">
                Upcoming Deadlines
              </h3>
            </div>
            <div className="space-y-3">
              {deadlines.map((dl) => (
                <div
                  key={dl.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-midnight-900/55 px-3.5 py-2.5"
                >
                  <div>
                    <p className="text-sm font-medium text-frost-white">{dl.title}</p>
                    <p className="text-xs text-frost-muted">{dl.date}</p>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                      dl.status === 'urgent'
                        ? 'border-rose-400/35 bg-festive-red/15 text-rose-200'
                        : 'border-champagne-400/25 bg-champagne-400/10 text-champagne-200'
                    }`}
                  >
                    {dl.daysLeftLabel}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <NotificationPanel
            notifications={notifications}
            onMarkAllRead={() => {
              markNotificationsRead();
              showToast('Announcements marked as read', undefined, 'info');
            }}
          />
        </div>
      </section>
    </div>
  );
};
