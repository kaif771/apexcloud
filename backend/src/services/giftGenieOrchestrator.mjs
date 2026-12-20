import crypto from 'node:crypto';
import { Annotation, END, START, StateGraph } from '@langchain/langgraph';
import { runBudgetSafetyAuditor } from '../agents/budgetSafetyAuditor.mjs';
import { runCreativeGiftCurator } from '../agents/creativeGiftCurator.mjs';
import { runRecipientIntelligenceAgent } from '../agents/recipientIntelligenceAgent.mjs';
import { runSantaRecommendationAgent } from '../agents/santaRecommendationAgent.mjs';
import { getGroqConfig, GroqServiceError } from './groqService.mjs';

const GiftGenieState = Annotation.Root({
  requestId: Annotation(),
  eventCode: Annotation(),
  budgetMax: Annotation(),
  currency: Annotation(),
  recipientSignals: Annotation(),
  additionalInstructions: Annotation(),
  recipientProfile: Annotation(),
  candidates: Annotation(),
  auditorFeedback: Annotation(),
  audit: Annotation(),
  retryCount: Annotation(),
  finalResult: Annotation(),
  stagesCompleted: Annotation(),
  modelCallsUsed: Annotation(),
});

function buildGiftGenieGraph({ env, completionFn }) {
  const graph = new StateGraph(GiftGenieState)
    .addNode('recipient_intelligence', async (state) => {
      const recipientProfile = await runRecipientIntelligenceAgent({
        recipientSignals: state.recipientSignals,
        budgetMax: state.budgetMax,
        currency: state.currency,
        additionalInstructions: state.additionalInstructions,
        completionFn,
        env,
      });

      return {
        recipientProfile,
        modelCallsUsed: state.modelCallsUsed + 1,
        stagesCompleted: [...state.stagesCompleted, 'recipient_intelligence'],
      };
    })
    .addNode('creative_curator', async (state) => {
      const candidates = await runCreativeGiftCurator({
        recipientProfile: state.recipientProfile,
        budgetMax: state.budgetMax,
        currency: state.currency,
        additionalInstructions: state.additionalInstructions,
        auditorFeedback: state.auditorFeedback,
        minCandidates: 5,
        completionFn,
        env,
      });

      const stages = state.stagesCompleted.includes('creative_curator')
        ? state.stagesCompleted
        : [...state.stagesCompleted, 'creative_curator'];

      return {
        candidates,
        modelCallsUsed: state.modelCallsUsed + 1,
        stagesCompleted: stages,
      };
    })
    .addNode('budget_safety_auditor', async (state) => {
      const audit = await runBudgetSafetyAuditor({
        recipientProfile: state.recipientProfile,
        candidates: state.candidates,
        budgetMax: state.budgetMax,
        currency: state.currency,
        completionFn,
        env,
      });

      const stages =
        audit.approved_candidates.length >= 3 || state.retryCount >= 1
          ? [...state.stagesCompleted, 'budget_safety_auditor']
          : state.stagesCompleted;

      return {
        audit,
        modelCallsUsed: state.modelCallsUsed + 1,
        stagesCompleted: stages,
      };
    })
    .addNode('prepare_retry', async (state) => ({
      retryCount: state.retryCount + 1,
      auditorFeedback: {
        reason: 'Fewer than 3 approved candidates passed budget and safety checks.',
        rejected_candidates: state.audit?.rejected_candidates || [],
        audit_summary: state.audit?.audit_summary || '',
      },
    }))
    .addNode('santa_recommendation', async (state) => {
      const finalResult = await runSantaRecommendationAgent({
        approvedCandidates: state.audit.approved_candidates,
        recipientProfile: state.recipientProfile,
        budgetMax: state.budgetMax,
        currency: state.currency,
        auditSummary: state.audit.audit_summary,
        completionFn,
        env,
      });

      return {
        finalResult,
        modelCallsUsed: state.modelCallsUsed + 1,
        stagesCompleted: [...state.stagesCompleted, 'santa_recommendation'],
      };
    })
    .addEdge(START, 'recipient_intelligence')
    .addEdge('recipient_intelligence', 'creative_curator')
    .addEdge('creative_curator', 'budget_safety_auditor')
    .addConditionalEdges('budget_safety_auditor', (state) => {
      const approvedCount = state.audit?.approved_candidates?.length || 0;
      if (approvedCount >= 3) return 'santa_recommendation';
      if (state.retryCount < 1) return 'prepare_retry';
      return 'insufficient';
    }, {
      santa_recommendation: 'santa_recommendation',
      prepare_retry: 'prepare_retry',
      insufficient: END,
    })
    .addEdge('prepare_retry', 'creative_curator')
    .addEdge('santa_recommendation', END);

  return graph.compile();
}

export async function orchestrateGiftGenie({
  eventCode,
  budgetMax,
  currency,
  recipientSignals,
  additionalInstructions = '',
  env = process.env,
  completionFn,
  converseFn,
}) {
  const effectiveCompletionFn = completionFn || converseFn;
  const requestId = crypto.randomUUID();
  const normalizedCurrency = String(currency || '').trim().toUpperCase() || 'USD';
  const numericBudget = Number(budgetMax);

  if (!Number.isFinite(numericBudget) || numericBudget <= 0) {
    throw new GroqServiceError(
      'MISSING_EVENT_BUDGET',
      'This exchange does not have a valid maximum gift budget configured.',
      422,
    );
  }

  const wishlist = Array.isArray(recipientSignals?.wishlist) ? recipientSignals.wishlist : [];
  const interests = Array.isArray(recipientSignals?.interests) ? recipientSignals.interests : [];
  const hobbies = Array.isArray(recipientSignals?.hobbies) ? recipientSignals.hobbies : [];
  const giftPreferences = Array.isArray(recipientSignals?.giftPreferences)
    ? recipientSignals.giftPreferences
    : [];
  const shippingNote = String(recipientSignals?.shippingNote || '').trim();

  if (
    wishlist.length === 0 &&
    interests.length === 0 &&
    hobbies.length === 0 &&
    giftPreferences.length === 0 &&
    !shippingNote
  ) {
    throw new GroqServiceError(
      'MISSING_WISHLIST',
      'Your assigned recipient has not added wishlist items or gift preferences yet.',
      422,
    );
  }

  const groqConfig = getGroqConfig(env);
  if (!effectiveCompletionFn) {
    if (!groqConfig.apiKey) {
      throw new GroqServiceError(
        'GROQ_API_KEY_MISSING',
        'Gift Genie AI is currently unavailable (GROQ_API_KEY is not configured).',
        503,
      );
    }
    if (!groqConfig.model) {
      throw new GroqServiceError(
        'GROQ_MODEL_MISSING',
        'Gift Genie AI is currently unavailable (GROQ_MODEL is not configured).',
        503,
      );
    }
  }

  const compiledGraph = buildGiftGenieGraph({
    env,
    completionFn: effectiveCompletionFn,
  });

  const finalState = await compiledGraph.invoke({
    requestId,
    eventCode,
    budgetMax: numericBudget,
    currency: normalizedCurrency,
    recipientSignals: { wishlist, interests, hobbies, giftPreferences, shippingNote },
    additionalInstructions,
    recipientProfile: null,
    candidates: [],
    auditorFeedback: null,
    audit: null,
    retryCount: 0,
    finalResult: null,
    stagesCompleted: [],
    modelCallsUsed: 0,
  });

  if (!finalState.finalResult || (finalState.audit?.approved_candidates?.length || 0) < 3) {
    throw new GroqServiceError(
      'INSUFFICIENT_RECOMMENDATIONS',
      'Unable to find three budget-compliant, suitable gift recommendations for this recipient.',
      422,
    );
  }

  return {
    requestId: finalState.requestId,
    eventCode: finalState.eventCode,
    budgetMax: finalState.budgetMax,
    currency: finalState.currency,
    stagesCompleted: finalState.stagesCompleted,
    retryCount: finalState.retryCount,
    modelCallsUsed: finalState.modelCallsUsed,
    recipientSummary: finalState.recipientProfile.recipient_summary,
    auditSummary: finalState.audit.audit_summary,
    rejectedCount: finalState.audit.rejected_candidates.length,
    recommendations: finalState.finalResult.recommendations,
    overallMessage: finalState.finalResult.overall_message,
    budgetCompliant: finalState.finalResult.budget_compliant,
    source: 'groq-langgraph-multi-agent',
  };
}
