import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  Award,
  BarChart3,
  Bot,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  Globe2,
  HeartHandshake,
  Layers,
  ShieldCheck,
  Shuffle,
  Users,
} from 'lucide-react';
import { StatCard } from '@/components/common/StatCard';
import { useExchangeState } from '@/hooks/useExchangeState';

export const AdminDashboardPage: React.FC = () => {
  const { events, participants, deadlines, adminActivity } = useExchangeState();
  const navigate = useNavigate();

  const totalEventsCount = events.length;
  const activeExchangesCount = events.filter((e) => e.status === 'active').length;
  const totalParticipantsCount = events.reduce((sum, evt) => sum + evt.participantCount, 0);
  const completedWishlistsCount = participants.filter((p) => p.wishlistCompletion >= 80).length;
  const avgMissionCompletion = Math.round(
    participants.reduce((sum, p) => sum + p.missionProgress, 0) /
      Math.max(1, participants.length),
  );

  const verifiedCount = participants.filter((p) => p.registrationStatus === 'verified').length;
  const pendingCount = participants.filter(
    (p) => p.registrationStatus === 'wishlist_pending',
  ).length;
  const invitedCount = participants.filter((p) => p.registrationStatus === 'invited').length;
  const totalRoster = Math.max(1, participants.length);

  return (
    <div className="space-y-6">
      <section className="command-panel rounded-3xl border border-rose-400/20 p-6 sm:p-7">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/35 bg-festive-red/15 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-rose-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              North Pole Command Center · Prototype Operations
            </span>
            <h2 className="mt-3 font-display text-2xl font-semibold text-frost-white sm:text-3xl">
              North Pole Command Center
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-frost-muted">
              Monitor total events, wishlist completion, mission engagement, and global mock hub
              readiness from one refined command deck.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/admin/events')}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-champagne-400 to-champagne-500 px-4 py-2.5 text-xs font-semibold text-midnight-950 transition hover:brightness-110"
            >
              <CalendarPlus className="h-4 w-4" />
              Manage Events
            </button>
            <button
              type="button"
              onClick={() => navigate('/admin/map')}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-frost-white transition hover:border-champagne-400/40"
            >
              <Globe2 className="h-4 w-4 text-champagne-300" />
              Interactive World Map
            </button>
          </div>
        </div>
      </section>

      {/* Primary KPI Strip */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard
          title="Total Events"
          value={totalEventsCount}
          subtitle={`${activeExchangesCount} active exchange(s)`}
          icon={Layers}
          accent="slate"
        />
        <StatCard
          title="Active Exchanges"
          value={activeExchangesCount}
          subtitle="Live gift mystery cycles"
          icon={HeartHandshake}
          accent="crimson"
        />
        <StatCard
          title="Total Participants"
          value={totalParticipantsCount}
          subtitle={`${participants.length} demo profiles`}
          icon={Users}
          accent="gold"
        />
        <StatCard
          title="Completed Wishlists"
          value={`${completedWishlistsCount}/${participants.length}`}
          subtitle="80%+ wishlist readiness"
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="Mission Completion"
          value={`${avgMissionCompletion}%`}
          subtitle="Mean mystery quest progress"
          icon={Award}
          accent="gold"
        />
      </section>

      {/* Charts Row */}
      <section className="grid gap-6 lg:grid-cols-12">
        {/* Chart 1: Event Wishlist vs Mission Completion */}
        <div className="command-panel rounded-2xl p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-champagne-300" />
              <h3 className="font-display text-base font-semibold text-frost-white">
                Exchange Readiness Chart
              </h3>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-frost-muted">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-champagne-400" />
                Wishlist %
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" />
                Mission %
              </span>
            </div>
          </div>

          <div className="space-y-4">
            {events.map((evt) => (
              <div key={evt.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-frost-white">{evt.name}</span>
                  <span className="font-mono text-[11px] text-frost-muted">
                    {evt.wishlistCompletionRate}% / {evt.missionCompletionRate}%
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="h-2 overflow-hidden rounded-full bg-midnight-950">
                    <div
                      className="h-full rounded-full bg-champagne-400 transition-all duration-500"
                      style={{ width: `${evt.wishlistCompletionRate}%` }}
                    />
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-midnight-950">
                    <div
                      className="h-full rounded-full bg-emerald-400 transition-all duration-500"
                      style={{ width: `${evt.missionCompletionRate}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Chart 2: Registration Breakdown */}
        <div className="command-panel rounded-2xl p-5 lg:col-span-5">
          <div className="mb-4 flex items-center gap-2">
            <Activity className="h-4 w-4 text-rose-300" />
            <h3 className="font-display text-base font-semibold text-frost-white">
              Participant Status Mix
            </h3>
          </div>

          <div className="flex h-4 w-full overflow-hidden rounded-full bg-midnight-950">
            <div
              className="bg-emerald-400"
              style={{ width: `${(verifiedCount / totalRoster) * 100}%` }}
              title={`Verified: ${verifiedCount}`}
            />
            <div
              className="bg-champagne-400"
              style={{ width: `${(pendingCount / totalRoster) * 100}%` }}
              title={`Wishlist Pending: ${pendingCount}`}
            />
            <div
              className="bg-festive-red"
              style={{ width: `${(invitedCount / totalRoster) * 100}%` }}
              title={`Invited: ${invitedCount}`}
            />
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2 text-center text-xs">
            <div className="rounded-xl border border-emerald-400/25 bg-emerald-400/10 p-3">
              <p className="font-mono text-lg font-semibold text-emerald-200">{verifiedCount}</p>
              <p className="text-[11px] text-frost-muted">Verified</p>
            </div>
            <div className="rounded-xl border border-champagne-400/25 bg-champagne-400/10 p-3">
              <p className="font-mono text-lg font-semibold text-champagne-200">{pendingCount}</p>
              <p className="text-[11px] text-frost-muted">Pending</p>
            </div>
            <div className="rounded-xl border border-rose-400/25 bg-festive-red/15 p-3">
              <p className="font-mono text-lg font-semibold text-rose-200">{invitedCount}</p>
              <p className="text-[11px] text-frost-muted">Invited</p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => navigate('/admin/matching')}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-midnight-950/70 py-2 text-xs font-medium text-frost-white hover:border-champagne-400/35"
            >
              <Shuffle className="h-3.5 w-3.5 text-champagne-300" />
              Matching Rules
            </button>
            <button
              type="button"
              onClick={() => navigate('/admin/ai-copilot')}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-midnight-950/70 py-2 text-xs font-medium text-frost-white hover:border-champagne-400/35"
            >
              <Bot className="h-3.5 w-3.5 text-rose-300" />
              AI Copilot
            </button>
          </div>
        </div>
      </section>

      {/* Event Health + Deadlines & Activity */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="command-panel rounded-2xl p-5 lg:col-span-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-frost-white">
              Event Health Indicators
            </h3>
            <button
              type="button"
              onClick={() => navigate('/admin/events')}
              className="text-xs font-medium text-champagne-300 hover:underline"
            >
              All events
            </button>
          </div>
          <div className="space-y-3">
            {events.map((evt) => (
              <div
                key={evt.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-midnight-950/60 p-3.5"
              >
                <div>
                  <p className="text-sm font-semibold text-frost-white">{evt.name}</p>
                  <p className="text-xs text-frost-muted">
                    {evt.participantCount} guests · {evt.regionLabel}
                  </p>
                </div>
                <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-300">
                  {evt.healthScore}/100
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6 lg:col-span-6">
          <div className="command-panel rounded-2xl p-5">
            <div className="mb-3 flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-rose-300" />
              <h3 className="font-display text-base font-semibold text-frost-white">
                Upcoming Deadlines
              </h3>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {deadlines.map((dl) => (
                <div
                  key={dl.id}
                  className="rounded-xl border border-white/10 bg-midnight-950/60 p-3"
                >
                  <p className="text-xs font-semibold text-frost-white">{dl.title}</p>
                  <p className="mt-1 text-[11px] text-frost-muted">{dl.date}</p>
                  <span className="mt-2 inline-block rounded-full border border-champagne-400/25 bg-champagne-400/10 px-2 py-0.5 text-[10px] font-medium text-champagne-200">
                    {dl.daysLeftLabel}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="command-panel rounded-2xl p-5">
            <h3 className="mb-3 font-display text-base font-semibold text-frost-white">
              Recent Activity
            </h3>
            <div className="space-y-2.5">
              {adminActivity.slice(0, 4).map((item) => (
                <div
                  key={item.id}
                  className="flex items-start gap-3 rounded-xl border border-white/5 bg-midnight-950/55 p-3"
                >
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                      item.severity === 'success'
                        ? 'bg-emerald-400'
                        : item.severity === 'warning'
                          ? 'bg-champagne-400'
                          : 'bg-sky-400'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs leading-relaxed text-frost-white">
                      <span className="font-semibold text-champagne-200">{item.actor}</span>{' '}
                      {item.action} · <span className="text-frost-muted">{item.target}</span>
                    </p>
                    <p className="mt-0.5 text-[10px] text-frost-slate">{item.timestamp}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
