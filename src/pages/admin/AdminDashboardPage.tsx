import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bot,
  CalendarPlus,
  CheckCircle2,
  Globe2,
  Layers,
  ServerCog,
  Shuffle,
  Users,
} from 'lucide-react';
import { ChristmasCard } from '@/components/common/ChristmasCard';
import { EmptyState } from '@/components/common/EmptyState';
import { FestiveButton } from '@/components/common/FestiveButton';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { WinterPanel } from '@/components/common/WinterPanel';
import { useExchangeState } from '@/hooks/useExchangeState';

export const AdminDashboardPage: React.FC = () => {
  const { events, participants, adminActivity, matchingConfig } = useExchangeState();
  const navigate = useNavigate();

  const totalEventsCount = events.length;
  const activeExchangesCount = events.filter((e) => e.status === 'active').length;
  const totalParticipantsCount = events.reduce((sum, evt) => sum + evt.participantCount, 0);
  const completedWishlistsCount = participants.filter((p) => p.wishlistCompletion >= 80).length;
  const avgWishlistCompletion = participants.length
    ? Math.round(
        participants.reduce((sum, p) => sum + p.wishlistCompletion, 0) / participants.length,
      )
    : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Organizer Overview"
        title="Welcome Back, Organizer"
        subtitle="Manage active exchanges, participant readiness, wishlist progress, and matching draws."
        icon={Layers}
        decoration="tree"
        actions={
          <>
            <FestiveButton
              type="button"
              variant="crimson"
              size="sm"
              onClick={() => navigate('/admin/live-draw')}
            >
              <ServerCog className="h-4 w-4" />
              Draw &amp; Rules
            </FestiveButton>
            <FestiveButton
              type="button"
              variant="snow"
              size="sm"
              onClick={() => navigate('/admin/events')}
            >
              <CalendarPlus className="h-4 w-4" />
              Events
            </FestiveButton>
            <FestiveButton
              type="button"
              variant="ice"
              size="sm"
              onClick={() => navigate('/admin/map')}
            >
              <Globe2 className="h-4 w-4 text-[#A9C9DB]" />
              3D Globe
            </FestiveButton>
          </>
        }
      />

      {/* Core Organizer Statistics */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Events"
          value={totalEventsCount}
          subtitle={`${activeExchangesCount} active exchange(s)`}
          icon={Layers}
          accent="ice"
        />
        <StatCard
          title="Participants"
          value={totalParticipantsCount}
          subtitle={`${participants.length} tracked profiles`}
          icon={Users}
          accent="slate"
        />
        <StatCard
          title="Wishlist Progress"
          value={`${avgWishlistCompletion}%`}
          subtitle={`${completedWishlistsCount}/${participants.length} ready`}
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="Matching Status"
          value={matchingConfig.drawStatus === 'ready' ? 'Ready' : matchingConfig.drawStatus}
          subtitle={`${matchingConfig.restrictedPairs.length} exclusion rule(s)`}
          icon={Shuffle}
          accent="crimson"
        />
      </section>

      {/* Event Overview + Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-12">
        <WinterPanel
          title="Event Overview"
          subtitle="Readiness and health across your holiday exchanges."
          icon={BarChart3}
          decoration="gift"
          className="lg:col-span-7"
          headerAction={
            <button
              type="button"
              onClick={() => navigate('/admin/events')}
              className="rounded-lg border border-[#A9C9DB]/25 bg-[#111B2A] px-2.5 py-1 text-xs font-medium text-[#A9C9DB] hover:text-[#F4E9D7]"
            >
              View all
            </button>
          }
        >
          {events.length === 0 ? (
            <EmptyState
              icon={CalendarPlus}
              title="No exchanges created yet"
              description="Create your first Secret Santa exchange to track participants and wishlists."
              action={
                <FestiveButton
                  type="button"
                  size="sm"
                  onClick={() => navigate('/admin/events')}
                >
                  Create Event
                </FestiveButton>
              }
            />
          ) : (
            <div className="space-y-3">
              {events.map((evt) => (
                <ChristmasCard key={evt.id} className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-[#F3F5F7]">{evt.name}</p>
                      <p className="text-xs text-[#AAB5C3]">
                        {evt.participantCount} participants · {evt.regionLabel}
                      </p>
                    </div>
                    <span className="rounded-full border border-[#2E7261]/55 bg-[#21453B]/55 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#9DE0CC]">
                      {evt.wishlistCompletionRate}% wishlists
                    </span>
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#172638]">
                    <div
                      className="h-full rounded-full bg-[#A9C9DB]"
                      style={{ width: `${evt.wishlistCompletionRate}%` }}
                    />
                  </div>
                </ChristmasCard>
              ))}
            </div>
          )}
        </WinterPanel>

        <WinterPanel
          title="Recent Activity"
          subtitle="Latest updates and quick organizer actions."
          icon={Activity}
          decoration="snowflake"
          className="lg:col-span-5"
          headerAction={
            <button
              type="button"
              onClick={() => navigate('/admin/ai-copilot')}
              className="inline-flex items-center gap-1 rounded-lg border border-[#A9C9DB]/25 bg-[#111B2A] px-2.5 py-1 text-xs font-medium text-[#A9C9DB] hover:text-[#F4E9D7]"
            >
              <Bot className="h-3.5 w-3.5" />
              AI Copilot
            </button>
          }
        >
          {adminActivity.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="No recent activity"
              description="Exchange updates and draw validations will appear here."
            />
          ) : (
            <div className="space-y-2.5">
              {adminActivity.slice(0, 4).map((item) => (
                <ChristmasCard key={item.id} className="flex items-start gap-3 p-3.5">
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                      item.severity === 'success'
                        ? 'bg-[#7AD0B8]'
                        : item.severity === 'warning'
                          ? 'bg-[#D9B66E]'
                          : 'bg-[#A9C9DB]'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs leading-relaxed text-[#F3F5F7]">
                      <span className="font-semibold text-[#F4E9D7]">{item.actor}</span>{' '}
                      {item.action}
                    </p>
                    <p className="mt-0.5 text-[10px] text-[#738294]">
                      {item.target} · {item.timestamp}
                    </p>
                  </div>
                </ChristmasCard>
              ))}
            </div>
          )}
        </WinterPanel>
      </div>
    </div>
  );
};
