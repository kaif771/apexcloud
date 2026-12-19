import crypto from 'node:crypto';
import { runBudgetSafetyAuditor } from '../agents/budgetSafetyAuditor.mjs';
import { runCreativeGiftCurator } from '../agents/creativeGiftCurator.mjs';
import { runRecipientIntelligenceAgent } from '../agents/recipientIntelligenceAgent.mjs';
import { runSantaRecommendationAgent } from '../agents/santaRecommendationAgent.mjs';
import { BedrockServiceError, getBedrockConfig } from './bedrockService.mjs';

export async function orchestrateGiftGenie({
  eventCode,
  budgetMax,
  currency,
  recipientSignals,
  additionalInstructions = '',
  env = process.env,
  converseFn,
}) {
  const requestId = crypto.randomUUID();
  const normalizedCurrency = String(currency || '').trim().toUpperCase() || 'USD';
  const numericBudget = Number(budgetMax);

  if (!Number.isFinite(numericBudget) || numericBudget <= 0) {
    throw new BedrockServiceError(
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
    throw new BedrockServiceError(
      'MISSING_WISHLIST',
      'Your assigned recipient has not added wishlist items or gift preferences yet.',
      422,
    );
  }

  const bedrockConfig = getBedrockConfig(env);
  if (!bedrockConfig.configured && !converseFn) {
    throw new BedrockServiceError(
      'BEDROCK_NOT_CONFIGURED',
      'Gift Genie AI is currently unavailable. Please try again later.',
      503,
    );
  }

  const state = {
    requestId,
    eventId: eventCode,
    currency: normalizedCurrency,
    budget: numericBudget,
    recipientProfile: null,
    agentOutputs: {
      curatorAttempts: [],
    },
    auditResults: null,
    retryCount: 0,
    finalRecommendations: null,
    stagesCompleted: [],
    modelCallsUsed: 0,
  };

  // Stage 1: Agent 1 — Recipient Intelligence
  const recipientProfile = await runRecipientIntelligenceAgent({
    recipientSignals: { wishlist, interests, hobbies, giftPreferences, shippingNote },
    budgetMax: numericBudget,
    currency: normalizedCurrency,
    additionalInstructions,
    converseFn,
    env,
  });
  state.recipientProfile = recipientProfile;
  state.modelCallsUsed += 1;
  state.stagesCompleted.push('recipient_intelligence');

  // Stage 2: Agent 2 — Creative Gift Curator (minimum 5 internal candidates)
  let candidates = await runCreativeGiftCurator({
    recipientProfile,
    budgetMax: numericBudget,
    currency: normalizedCurrency,
    additionalInstructions,
    minCandidates: 5,
    converseFn,
    env,
  });
  state.agentOutputs.curatorAttempts.push(candidates);
  state.modelCallsUsed += 1;
  state.stagesCompleted.push('creative_curator');

  // Stage 3: Agent 3 — Budget & Safety Auditor (+ deterministic backend checks)
  let audit = await runBudgetSafetyAuditor({
    recipientProfile,
    candidates,
    budgetMax: numericBudget,
    currency: normalizedCurrency,
    converseFn,
    env,
  });
  state.modelCallsUsed += 1;

  // Controlled single regeneration if fewer than 3 approved candidates remain
  if (audit.approved_candidates.length < 3) {
    state.retryCount = 1;
    const feedback = {
      reason: 'Fewer than 3 approved candidates passed budget and safety checks.',
      rejected_candidates: audit.rejected_candidates,
      audit_summary: audit.audit_summary,
    };

    candidates = await runCreativeGiftCurator({
      recipientProfile,
      budgetMax: numericBudget,
      currency: normalizedCurrency,
      additionalInstructions,
      auditorFeedback: feedback,
      minCandidates: 5,
      converseFn,
      env,
    });
    state.agentOutputs.curatorAttempts.push(candidates);
    state.modelCallsUsed += 1;

    audit = await runBudgetSafetyAuditor({
      recipientProfile,
      candidates,
      budgetMax: numericBudget,
      currency: normalizedCurrency,
      converseFn,
      env,
    });
    state.modelCallsUsed += 1;
  }

  state.auditResults = audit;
  state.stagesCompleted.push('budget_safety_auditor');

  if (audit.approved_candidates.length < 3) {
    throw new BedrockServiceError(
      'INSUFFICIENT_RECOMMENDATIONS',
      'Unable to find three budget-compliant, suitable gift recommendations for this recipient.',
      422,
    );
  }

  // Stage 4: Agent 4 — Santa Recommendation Agent (exact 3 recommendations)
  const finalResult = await runSantaRecommendationAgent({
    approvedCandidates: audit.approved_candidates,
    recipientProfile,
    budgetMax: numericBudget,
    currency: normalizedCurrency,
    auditSummary: audit.audit_summary,
    converseFn,
    env,
  });
  state.finalRecommendations = finalResult;
  state.modelCallsUsed += 1;
  state.stagesCompleted.push('santa_recommendation');

  return {
    requestId: state.requestId,
    eventCode: state.eventId,
    budgetMax: state.budget,
    currency: state.currency,
    stagesCompleted: state.stagesCompleted,
    retryCount: state.retryCount,
    modelCallsUsed: state.modelCallsUsed,
    recipientSummary: recipientProfile.recipient_summary,
    auditSummary: audit.audit_summary,
    rejectedCount: audit.rejected_candidates.length,
    recommendations: finalResult.recommendations,
    overallMessage: finalResult.overall_message,
    budgetCompliant: finalResult.budget_compliant,
    source: 'aws-bedrock-multi-agent',
  };
}
