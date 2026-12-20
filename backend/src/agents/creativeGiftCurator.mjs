import { invokeGroqChat, GroqServiceError } from '../services/groqService.mjs';
import { parseAgentJson, validateCuratorCandidates } from '../validators/giftGenieValidator.mjs';

const SYSTEM_PROMPT = `You are Agent 2 (Creative Gift Curator) in Santa's Gift Intelligence Network.
Your responsibility is to generate at least 5 varied, thoughtful, practical gift candidates tailored to the recipient profile and within the event budget.
Rules:
1. You MUST return 6 distinct gift objects in the "candidates" array across varied categories (minimum 5 required — never return fewer than 5).
2. Every object MUST include all 8 fields: gift_name, description, estimated_min_price, estimated_max_price, currency, interest_match, reason, personalization_tip.
3. Every estimated_min_price and estimated_max_price MUST be a plain JSON number (no $ symbols) and estimated_max_price <= event_budget_max.
3. Never claim real-time stock, verified prices, or guaranteed shipping availability.
4. Keep descriptions concise and explain how each gift connects to the recipient's interests.
5. Respond ONLY with valid JSON matching this exact schema:
{
  "candidates": [
    {
      "gift_name": "string",
      "description": "string",
      "estimated_min_price": 0,
      "estimated_max_price": 0,
      "currency": "USD",
      "interest_match": "string",
      "reason": "string",
      "personalization_tip": "string"
    }
  ]
}`;

export async function runCreativeGiftCurator({
  recipientProfile,
  budgetMax,
  currency,
  additionalInstructions,
  auditorFeedback,
  minCandidates = 5,
  converseFn,
  completionFn,
  env,
}) {
  const userPrompt = JSON.stringify({
    recipient_profile: recipientProfile,
    event_budget_max: budgetMax,
    currency,
    participant_instructions: additionalInstructions || '',
    auditor_feedback: auditorFeedback || null,
    required_minimum_candidates: minCandidates,
  });

  const result = await invokeGroqChat({
    systemPrompt: SYSTEM_PROMPT,
    userPrompt,
    temperature: 0.45,
    maxTokens: 2048,
    completionFn: completionFn || converseFn,
    env,
  });

  const parsed = parseAgentJson(result.text);
  if (!parsed.ok) {
    throw new GroqServiceError('MALFORMED_MODEL_OUTPUT', `Agent 2: ${parsed.error}`, 502);
  }

  const validated = validateCuratorCandidates(parsed.data, currency, minCandidates);
  if (!validated.ok) {
    throw new GroqServiceError('MALFORMED_MODEL_OUTPUT', `Agent 2: ${validated.error}`, 502);
  }

  return validated.value.candidates;
}
