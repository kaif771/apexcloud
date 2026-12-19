import { invokeBedrockConverse, BedrockServiceError } from '../services/bedrockService.mjs';
import { parseAgentJson, validateCuratorCandidates } from '../validators/giftGenieValidator.mjs';

const SYSTEM_PROMPT = `You are Agent 2 (Creative Gift Curator) in Santa's Gift Intelligence Network.
Your responsibility is to generate at least 5 varied, thoughtful, practical gift candidates tailored to the recipient profile and within the event budget.
Rules:
1. Generate at least 5 distinct gift ideas across varied categories (never repetitive).
2. Every estimated_max_price MUST be less than or equal to the event budget.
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

  const result = await invokeBedrockConverse({
    systemPrompt: SYSTEM_PROMPT,
    userPrompt,
    temperature: 0.45,
    maxTokens: 900,
    converseFn,
    env,
  });

  const parsed = parseAgentJson(result.text);
  if (!parsed.ok) {
    throw new BedrockServiceError('MALFORMED_MODEL_OUTPUT', `Agent 2: ${parsed.error}`, 502);
  }

  const validated = validateCuratorCandidates(parsed.data, currency, minCandidates);
  if (!validated.ok) {
    throw new BedrockServiceError('MALFORMED_MODEL_OUTPUT', `Agent 2: ${validated.error}`, 502);
  }

  return validated.value.candidates;
}
