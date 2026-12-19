import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Gift,
  Snowflake,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { CountdownTimer } from '@/components/common/CountdownTimer';
import { FestiveButton } from '@/components/common/FestiveButton';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { WinterPanel } from '@/components/common/WinterPanel';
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
    giftPrepProgress,
    setGiftPrepProgress,
  } = useExchangeState();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const activeEvent = events[0];
  const wishlistTarget = 5;
  const wishlistPercent = Math.min(100, Math.round((wishlist.length / wishlistTarget) * 100));
  const completedMissions = missions.filter(
    (m) => m.status === 'completed' || m.status === 'skipped',
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        badge={`${activeEvent.code} · ${activeEvent.name}`}
        title={`Season's Greetings, ${user?.name ?? 'Friend'}`}
        subtitle={`Exchange Date: ${new Date(activeEvent.exchangeDeadline).toLocaleDateString()} · Gift Budget: ${formatCurrency(activeEvent.giftBudget.min, activeEvent.giftBudget.currency)}–${formatCurrency(activeEvent.giftBudget.max, activeEvent.giftBudget.currency)}`}
        icon={Snowflake}
        decoration="tree"
        actions={
          <FestiveButton
            type="button"
            variant="crimson"
            size="sm"
            onClick={() => navigate('/app/mystery')}
          >
            {mysteryState.envelopeOpened ? 'View My Assignment' : 'Reveal My Match'}
            <ArrowRight className="h-4 w-4" />
          </FestiveButton>
        }
      />

      {/* Row 1: Countdown + Secret Santa Assignment */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <CountdownTimer targetIso={activeEvent.exchangeDeadline} label="Event Countdown" />
        </div>

        <WinterPanel
          title="Secret Santa Assignment"
          icon={Sparkles}
          decoration="gift"
          className="lg:col-span-7"
          headerAction={
            <span className="rounded-full border border-[#F4E9D7]/20 bg-[#111B2A] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#F4E9D7]">
              {mysteryState.envelopeOpened ? 'Unsealed' : 'Sealed'}
            </span>
          }
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1.5">
              <p className="font-display text-xl font-semibold text-[#F3F5F7]">
                {mysteryState.envelopeOpened
                  ? `Recipient Codename: ${mysteryState.recipientCodename}`
                  : 'Your Mystery Envelope Is Ready'}
              </p>
              <p className="text-xs leading-relaxed text-[#AAB5C3]">
                {completedMissions} of {missions.length} mystery missions complete. Open your
                envelope to see clues and your recipient&apos;s preferences.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <FestiveButton
                type="button"
                variant="crimson"
                size="sm"
                onClick={() => navigate('/app/mystery')}
              >
                Open Mystery
                <ArrowRight className="h-3.5 w-3.5" />
              </FestiveButton>
              <FestiveButton
                type="button"
                variant="ice"
                size="sm"
                onClick={() => navigate('/reveal')}
              >
                Token Reveal
              </FestiveButton>
            </div>
          </div>
        </WinterPanel>
      </div>

      {/* Row 2: Wishlist, Gift Preparation, Gift Genie */}
      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="My Wishlist"
          value={`${wishlist.length} / ${wishlistTarget}`}
          subtitle={`${wishlistPercent}% complete`}
          icon={Gift}
          accent="ice"
        />
        <StatCard
          title="Gift Preparation"
          value={`${giftPrepProgress}%`}
          subtitle={giftPrepProgress === 100 ? 'Wrapped & ready' : 'Update progress below'}
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="Gift Genie"
          value="Concierge"
          subtitle="Budget-matched gift ideas"
          icon={Wand2}
          accent="gold"
        />
      </section>

      {/* Row 3: Gift Preparation Tracker + Gift Genie & Wishlist Actions */}
      <div className="grid gap-6 lg:grid-cols-12">
        <WinterPanel
          title="Gift Preparation"
          subtitle="Mark your current gifting milestone."
          icon={CheckCircle2}
          className="lg:col-span-7"
          headerAction={
            <span className="font-mono text-sm font-semibold text-[#F4E9D7]">
              {giftPrepProgress}%
            </span>
          }
        >
          <div className="h-2.5 overflow-hidden rounded-full bg-[#111B2A]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#BD454B] via-[#A9C9DB] to-[#2E7261] transition-all duration-300"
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
                className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                  giftPrepProgress === step.pct
                    ? 'border-[#A9C9DB]/50 bg-[#111B2A] text-[#F4E9D7]'
                    : 'border-[#A9C9DB]/15 bg-[#101D30] text-[#AAB5C3] hover:text-[#F3F5F7]'
                }`}
              >
                {step.label} ({step.pct}%)
              </button>
            ))}
          </div>
        </WinterPanel>

        <WinterPanel
          title="Wishlist & Gift Genie"
          subtitle="Keep your wishes fresh or brainstorm ideas for your recipient."
          icon={Wand2}
          className="lg:col-span-5"
        >
          <div className="flex flex-col gap-3">
            <FestiveButton
              type="button"
              variant="snow"
              className="w-full"
              onClick={() => navigate('/app/wishlist')}
            >
              <Gift className="h-4 w-4" />
              Manage My Wishlist ({wishlist.length})
            </FestiveButton>
            <FestiveButton
              type="button"
              variant="ice"
              className="w-full"
              onClick={() => navigate('/app/gift-genie')}
            >
              <Wand2 className="h-4 w-4 text-[#D9B66E]" />
              Ask Gift Genie for Ideas
            </FestiveButton>
          </div>
        </WinterPanel>
      </div>
    </div>
  );
};
