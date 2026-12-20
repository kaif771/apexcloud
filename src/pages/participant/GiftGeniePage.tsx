import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Brain,
  CheckCircle2,
  Gift,
  Heart,
  Info,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  Wand2,
} from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { WinterPanel } from '@/components/common/WinterPanel';
import { useAuth } from '@/hooks/useAuth';
import { useExchangeState } from '@/hooks/useExchangeState';
import { useToast } from '@/hooks/useToast';
import { IS_LIVE_AWS } from '@/services/exchangeClient';
import {
  buildDemoFallbackPreview,
  GenieStageId,
  getActiveParticipantSession,
  GiftGenieApiError,
  GiftGenieApiResponse,
  GiftGenieRecommendation,
  loadSavedGenieFavorites,
  requestGiftGenieRecommendations,
  SavedGenieFavorite,
  toggleSavedGenieFavorite,
} from '@/services/giftGenieClient';

interface AgentStageMeta {
  id: GenieStageId;
  agentLabel: string;
  title: string;
  statusText: string;
  icon: React.ComponentType<{ className?: string }>;
}

const AGENT_STAGES: AgentStageMeta[] = [
  {
    id: 'recipient_intelligence',
    agentLabel: 'Agent 1 · Recipient Intelligence',
    title: 'Recipient Analyst',
    statusText: 'Understanding recipient preferences...',
    icon: Brain,
  },
  {
    id: 'creative_curator',
    agentLabel: 'Agent 2 · Creative Gift Curator',
    title: 'Idea Curator',
    statusText: 'Exploring creative gift ideas...',
    icon: Sparkles,
  },
  {
    id: 'budget_safety_auditor',
    agentLabel: 'Agent 3 · Budget & Safety Auditor',
    title: 'Budget & Safety Guard',
    statusText: 'Checking budget and suitability...',
    icon: ShieldCheck,
  },
  {
    id: 'santa_recommendation',
    agentLabel: 'Agent 4 · Santa Recommendation Agent',
    title: 'Santa Concierge',
    statusText: 'Preparing your final recommendations...',
    icon: Gift,
  },
];

export const GiftGeniePage: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const { missions, completeMission } = useExchangeState();
  const { showToast } = useToast();

  const activeSession = getActiveParticipantSession();
  const resolvedEventCode = activeSession?.eventCode || user?.inviteCode || '';
  const hasAuthenticatedSession = Boolean(isAuthenticated && activeSession?.token);

  const [additionalInstructions, setAdditionalInstructions] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [result, setResult] = useState<GiftGenieApiResponse | null>(null);
  const [favorites, setFavorites] = useState<SavedGenieFavorite[]>(() =>
    loadSavedGenieFavorites(),
  );

  const favoriteNames = useMemo(
    () => new Set(favorites.map((f) => f.gift_name.toLowerCase())),
    [favorites],
  );

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setLoading(true);
    setErrorMessage(null);
    setErrorCode(null);

    try {
      const response = await requestGiftGenieRecommendations({
        eventCode: resolvedEventCode,
        additionalInstructions,
      });
      setResult(response);

      const mission3 = missions.find((m) => m.id === 'msn-03');
      if (mission3 && mission3.status !== 'completed') {
        completeMission('msn-03');
      }
      showToast(
        'Gift Intelligence Complete',
        'Santa’s 4-agent network prepared 3 budget-checked recommendations.',
      );
    } catch (err) {
      setResult(null);
      if (err instanceof GiftGenieApiError) {
        setErrorCode(err.code);
        setErrorMessage(err.message);
      } else {
        setErrorCode('BEDROCK_UNAVAILABLE');
        setErrorMessage('Gift Genie AI is currently unavailable. Please try again later.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLoadDemoFallback = () => {
    setErrorMessage(null);
    setErrorCode(null);
    setResult(buildDemoFallbackPreview(resolvedEventCode || 'WINTER-DEMO', 50, 'USD'));
    showToast(
      'Demo Preview Loaded',
      'Showing clearly labeled DEMO DATA cards (not real Amazon Bedrock AI output).',
    );
  };

  const handleToggleFavorite = (rec: GiftGenieRecommendation) => {
    const source = result?.source ?? 'demo-fallback';
    const next = toggleSavedGenieFavorite(rec, resolvedEventCode || 'WINTER-DEMO', source);
    setFavorites(next);

    const isNowSaved = next.some(
      (f) => f.gift_name.toLowerCase() === rec.gift_name.toLowerCase(),
    );
    if (isNowSaved) {
      const mission3 = missions.find((m) => m.id === 'msn-03');
      if (mission3 && mission3.status !== 'completed') {
        completeMission('msn-03');
      }
      showToast('Saved to Favourites', `"${rec.gift_name}" added to your saved gift ideas.`);
    } else {
      showToast('Removed Favourite', `"${rec.gift_name}" removed from favourites.`);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Santa's Gift Intelligence Network"
        title="Let the Gift Genie Find the Magic."
        subtitle="Four AI minds. One perfect Christmas surprise."
        icon={Wand2}
        decoration="gift"
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D9B66E]/35 bg-[#111B2A]/90 px-3 py-1.5 text-[11px] font-medium text-[#F4E9D7]">
            <Info className="h-3.5 w-3.5 text-[#D9B66E]" />
            {IS_LIVE_AWS
              ? 'Connected to LangGraph + GroqCloud API'
              : 'Local Prototype Mode (API Offline)'}
          </span>
        }
      />

      {/* Four-Agent Workflow Visualization */}
      <WinterPanel
        title="Multi-Agent Collaboration Pipeline"
        subtitle="LangGraph StateGraph execution powered by GroqCloud. Stages turn green only after backend completion."
        badge={
          result?.source === 'groq-langgraph-multi-agent'
            ? `${result.modelCallsUsed} Model Calls`
            : '4 Specialized Agents'
        }
        decoration="snowflake"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {AGENT_STAGES.map((stage, index) => {
            const Icon = stage.icon;
            const completed = Boolean(result?.stagesCompleted?.includes(stage.id));
            const isInFlight = loading && result === null;
            return (
              <div
                key={stage.id}
                className={`relative rounded-2xl border p-4 transition-colors ${
                  completed
                    ? 'border-[#2E7261]/60 bg-[#21453B]/35'
                    : isInFlight
                      ? 'border-[#D9B66E]/45 bg-[#111B2A]'
                      : 'border-[#A9C9DB]/15 bg-[#111B2A]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full border border-[#A9C9DB]/20 bg-[#172638] px-2 py-0.5 text-[10px] font-semibold text-[#A9C9DB]">
                    Step {index + 1}
                  </span>
                  {completed ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#7AD0B8]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Completed
                    </span>
                  ) : isInFlight ? (
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#D9B66E]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Running
                    </span>
                  ) : (
                    <span className="text-[11px] text-[#AAB5C3]">Ready</span>
                  )}
                </div>

                <div className="mt-3 flex items-start gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#D9B66E]/30 bg-[#172638] text-[#D9B66E]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D9B66E]">
                      {stage.agentLabel}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-[#F4E9D7]">
                      {stage.statusText}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </WinterPanel>

      {/* Request Controls */}
      <WinterPanel
        title="Request Personalized Recommendations"
        subtitle="Your exchange group and assigned recipient are resolved securely on the server from your authenticated session."
        decoration="ornament"
      >
        {!hasAuthenticatedSession ? (
          <div className="rounded-2xl border border-[#D9B66E]/35 bg-[#111B2A] p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#D9B66E]" />
                <div>
                  <p className="text-sm font-semibold text-[#F4E9D7]">
                    Participant Session Required or Expired
                  </p>
                  <p className="mt-1 text-xs text-[#AAB5C3]">
                    Please sign in or unlock your exchange reveal first so Gift Genie can securely
                    verify your assignment without exposing tokens.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  to="/reveal"
                  className="rounded-xl bg-[#BD454B] px-4 py-2 text-xs font-semibold text-[#F3F5F7] transition hover:bg-[#A4373D]"
                >
                  Open Exchange Reveal
                </Link>
                {!isAuthenticated && (
                  <Link
                    to="/login"
                    className="rounded-xl border border-[#D9B66E]/40 bg-[#172638] px-4 py-2 text-xs font-semibold text-[#F4E9D7]"
                  >
                    Sign In
                  </Link>
                )}
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleGenerate} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#A9C9DB]/15 bg-[#111B2A] px-3.5 py-2.5 text-xs">
              <span className="text-[#AAB5C3]">
                Authenticated Exchange Group:{' '}
                <strong className="font-mono text-[#F4E9D7]">
                  {resolvedEventCode || 'Active Session'}
                </strong>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#2E7261]/50 bg-[#21453B]/50 px-2.5 py-0.5 text-[10px] font-semibold text-[#7AD0B8]">
                <ShieldCheck className="h-3 w-3" />
                Bearer Session Verified
              </span>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="genie-instructions"
                  className="text-xs font-semibold uppercase tracking-wider text-[#AAB5C3]"
                >
                  Optional Instructions for the Agents
                </label>
                <span className="text-[11px] text-[#AAB5C3]">
                  {additionalInstructions.length}/400
                </span>
              </div>
              <textarea
                id="genie-instructions"
                rows={2}
                maxLength={400}
                value={additionalInstructions}
                onChange={(e) => setAdditionalInstructions(e.target.value)}
                placeholder="e.g. Suggest something practical, compact for shipping, and cozy for winter evenings."
                className="w-full rounded-xl border border-[#A9C9DB]/20 bg-[#111B2A] px-3.5 py-2.5 text-sm text-[#F3F5F7] placeholder:text-[#AAB5C3]/60 focus:border-[#D9B66E]/55 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-xl bg-[#BD454B] px-5 py-2.5 text-sm font-semibold text-[#F3F5F7] shadow-winter transition hover:bg-[#A4373D] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Consulting 4 Agents...
                  </>
                ) : (
                  <>
                    <Wand2 className="h-4 w-4" />
                    Generate Gift Ideas
                  </>
                )}
              </button>

              {result && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleGenerate()}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#D9B66E]/40 bg-[#111B2A] px-4 py-2.5 text-sm font-medium text-[#F4E9D7] transition hover:bg-[#101D30] disabled:opacity-60"
                >
                  <RefreshCw className="h-4 w-4 text-[#D9B66E]" />
                  Generate Again
                </button>
              )}
            </div>
          </form>
        )}
      </WinterPanel>

      {/* Unavailable / Error State */}
      {errorMessage && (
        <div
          role="alert"
          className="rounded-2xl border border-[#BD454B]/50 bg-[#BD454B]/15 p-5 shadow-winter"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#F1A3A7]" />
              <div>
                <p className="text-sm font-semibold text-[#F4E9D7]">{errorMessage}</p>
                {errorCode && (
                  <p className="mt-1 font-mono text-[11px] text-[#AAB5C3]">
                    Status code: {errorCode}
                  </p>
                )}
              </div>
            </div>

            {(errorCode === 'GROQ_BACKEND_OFFLINE' ||
              errorCode === 'GROQ_API_KEY_MISSING' ||
              errorCode === 'GROQ_MODEL_MISSING' ||
              errorCode === 'GROQ_UNAVAILABLE' ||
              errorCode === 'GROQ_MODEL_UNAVAILABLE') && (
              <button
                type="button"
                onClick={handleLoadDemoFallback}
                className="shrink-0 rounded-xl border border-[#D9B66E]/45 bg-[#111B2A] px-3.5 py-2 text-xs font-semibold text-[#F4E9D7] transition hover:bg-[#172638]"
              >
                Preview Demo Data (Not AI)
              </button>
            )}
          </div>
        </div>
      )}

      {/* Three Recommendation Cards */}
      {result && (
        <div className="space-y-4">
          {result.source === 'demo-fallback' && (
            <div className="rounded-2xl border border-[#D9B66E]/45 bg-[#D9B66E]/10 px-4 py-3 text-xs text-[#F4E9D7]">
              <strong>DEMO DATA:</strong> Live GroqCloud backend is not connected in this browser
              session. The cards below are sample development placeholders, not AI-generated output.
            </div>
          )}

          <WinterPanel
            title="Curated Gift Recommendations"
            subtitle={result.overallMessage}
            badge={`Budget Cap: ${result.budgetMax} ${result.currency}`}
            decoration="tree"
          >
            <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-[#AAB5C3]">
              <span className="rounded-lg border border-[#A9C9DB]/15 bg-[#111B2A] px-3 py-1.5">
                <strong className="text-[#F4E9D7]">Audit:</strong> {result.auditSummary}
              </span>
              {result.retryCount > 0 && (
                <span className="rounded-lg border border-[#D9B66E]/30 bg-[#D9B66E]/10 px-3 py-1.5 text-[#F4E9D7]">
                  Regenerated once after auditor feedback
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {result.recommendations.map((rec, idx) => {
                const exceedsBudget = rec.estimated_max_price > result.budgetMax;
                const isSaved = favoriteNames.has(rec.gift_name.toLowerCase());

                if (exceedsBudget) {
                  return (
                    <div
                      key={`${rec.gift_name}-${idx}`}
                      className="rounded-2xl border border-[#BD454B]/55 bg-[#BD454B]/15 p-5 text-xs text-[#F4E9D7]"
                    >
                      <p className="font-semibold">
                        Flagged & Blocked: Exceeds Event Budget ({result.budgetMax} {result.currency})
                      </p>
                      <p className="mt-1 text-[#AAB5C3]">
                        This recommendation was withheld because its estimated price exceeded the
                        authorized exchange cap.
                      </p>
                    </div>
                  );
                }

                return (
                  <motion.article
                    key={`${rec.gift_name}-${idx}`}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.22, delay: idx * 0.06 }}
                    className="flex flex-col justify-between rounded-2xl border border-[#A9C9DB]/20 bg-[#111B2A] p-5 shadow-winter"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <span className="rounded-full border border-[#D9B66E]/35 bg-[#D9B66E]/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#F4E9D7]">
                          Idea #{idx + 1}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#2E7261]/50 bg-[#21453B]/50 px-2.5 py-0.5 text-[10px] font-semibold text-[#7AD0B8]">
                          <ShieldCheck className="h-3 w-3" />
                          Within Budget
                        </span>
                      </div>

                      <h3 className="font-display text-lg font-semibold text-[#F4E9D7]">
                        {rec.gift_name}
                      </h3>

                      <p className="text-xs leading-relaxed text-[#AAB5C3]">{rec.description}</p>

                      <div className="flex items-center gap-2 rounded-xl border border-[#A9C9DB]/15 bg-[#172638] px-3 py-2 text-xs">
                        <Tag className="h-3.5 w-3.5 text-[#D9B66E]" />
                        <span className="font-mono font-semibold text-[#F4E9D7]">
                          Est. {rec.estimated_min_price}–{rec.estimated_max_price} {rec.currency}
                        </span>
                        <span className="text-[10px] text-[#AAB5C3]">(Estimate only)</span>
                      </div>

                      <div className="space-y-2 text-xs">
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D9B66E]">
                            Why It Matches
                          </p>
                          <p className="mt-0.5 text-[#F3F5F7]">{rec.why_it_matches}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#A9C9DB]">
                            Interest Connection
                          </p>
                          <p className="mt-0.5 text-[#AAB5C3]">{rec.interest_connection}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#E58A8F]">
                            Personalization Tip
                          </p>
                          <p className="mt-0.5 text-[#AAB5C3]">{rec.personalization_tip}</p>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleFavorite(rec)}
                      className={`mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
                        isSaved
                          ? 'border-[#BD454B]/50 bg-[#BD454B]/20 text-[#F4E9D7]'
                          : 'border-[#D9B66E]/35 bg-[#172638] text-[#F4E9D7] hover:border-[#D9B66E]/60'
                      }`}
                    >
                      <Heart
                        className={`h-3.5 w-3.5 ${isSaved ? 'fill-[#BD454B] text-[#BD454B]' : 'text-[#D9B66E]'}`}
                      />
                      {isSaved ? 'Saved in Favourites' : 'Save Favourite'}
                    </button>
                  </motion.article>
                );
              })}
            </div>
          </WinterPanel>
        </div>
      )}

      {/* Saved Favourites */}
      {favorites.length > 0 && (
        <WinterPanel
          title="Saved Gift Favourites"
          subtitle="Stored locally in your browser for quick reference while shopping."
          badge={`${favorites.length} Saved`}
          decoration="snowflake"
        >
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {favorites.map((fav) => (
              <div
                key={fav.gift_name}
                className="flex items-start justify-between gap-3 rounded-xl border border-[#A9C9DB]/15 bg-[#111B2A] p-3.5 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#F4E9D7]">{fav.gift_name}</p>
                  <p className="mt-0.5 font-mono text-[11px] text-[#D9B66E]">
                    Est. {fav.estimated_min_price}–{fav.estimated_max_price} {fav.currency}
                  </p>
                  <p className="mt-1 text-[11px] text-[#AAB5C3]">{fav.personalization_tip}</p>
                </div>
                <button
                  type="button"
                  aria-label={`Remove ${fav.gift_name} from favourites`}
                  onClick={() => handleToggleFavorite(fav)}
                  className="rounded-lg border border-[#A9C9DB]/15 bg-[#172638] p-1.5 text-[#AAB5C3] hover:text-[#F1A3A7]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </WinterPanel>
      )}
    </div>
  );
};
