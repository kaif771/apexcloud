import { invokeGroqChat, GroqServiceError } from '../services/groqService.mjs';
import {
  parseAgentJson,
  validateFinalRecommendations,
} from '../validators/giftGenieValidator.mjs';

const SYSTEM_PROMPT = `You are Agent 4 (Santa Recommendation Agent) in Santa's Gift Intelligence Network.
Your responsibility is to select the best 3 distinct approved gifts and craft a warm, festive, clear Secret Santa recommendation summary.
Rules:
1. Select EXACTLY 3 distinct gifts ONLY from the provided approved_candidates list.
2. Never invent new gifts or exceed event_budget_max.
3. Frame all prices clearly as estimates.
4. Include a practical personalization tip for each gift.
5. Respond ONLY with valid JSON matching this exact schema:
{
  "recommendations": [
    {
      "gift_name": "string",
      "description": "string",
      "estimated_min_price": 0,
      "estimated_max_price": 0,
      "currency": "USD",
      "why_it_matches": "string",
      "interest_connection": "string",
      "personalization_tip": "string"
    }
  ],
  "overall_message": "Warm Christmas-themed note from Santa's Gift Genie",
  "budget_compliant": true
}`;

export async function runSantaRecommendationAgent({
  approvedCandidates,
  recipientProfile,
  budgetMax,
  currency,
  auditSummary,
  converseFn,
  completionFn,
  env,
}) {
  const userPrompt = JSON.stringify({
    approved_candidates: approvedCandidates,
    recipient_profile: recipientProfile,
    event_budget_max: budgetMax,
    currency,
    audit_summary: auditSummary,
  });

  const result = await invokeGroqChat({
    systemPrompt: SYSTEM_PROMPT,
    userPrompt,
    temperature: 0.35,
    maxTokens: 1800,
    completionFn: completionFn || converseFn,
    env,
  });

  const parsed = parseAgentJson(result.text);
  if (!parsed.ok) {
    throw new GroqServiceError('MALFORMED_MODEL_OUTPUT', `Agent 4: ${parsed.error}`, 502);
  }

  const validated = validateFinalRecommendations(parsed.data, budgetMax, currency);
  if (!validated.ok) {
    throw new GroqServiceError('MALFORMED_MODEL_OUTPUT', `Agent 4: ${validated.error}`, 502);
  }

  return validated.value;
}
