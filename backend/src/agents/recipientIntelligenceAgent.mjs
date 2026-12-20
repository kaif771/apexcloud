import { invokeGroqChat, GroqServiceError } from '../services/groqService.mjs';
import { parseAgentJson, validateRecipientProfile } from '../validators/giftGenieValidator.mjs';

const SYSTEM_PROMPT = `You are Agent 1 (Recipient Intelligence Agent) in Santa's Gift Intelligence Network.
Your sole responsibility is to analyze the provided Secret Santa recipient signals and synthesize an accurate, structured recipient preference profile.
Rules:
1. Only use facts present in the provided wishlist, preferences, shipping note, and participant instructions.
2. Do NOT invent hobbies, brands, or personal traits that are absent from the input.
3. Never include real names, street addresses, or identifying details.
4. Respond ONLY with valid JSON matching this exact schema:
{
  "recipient_summary": "Short summary of interests and preferences",
  "primary_interests": ["string"],
  "secondary_interests": ["string"],
  "preferred_gift_categories": ["string"],
  "avoid_categories": ["string"],
  "gift_personality": "Description of suitable gift style"
}`;

export async function runRecipientIntelligenceAgent({
  recipientSignals,
  budgetMax,
  currency,
  additionalInstructions,
  converseFn,
  completionFn,
  env,
}) {
  const userPrompt = JSON.stringify({
    wishlist: recipientSignals.wishlist || [],
    interests: recipientSignals.interests || [],
    hobbies: recipientSignals.hobbies || [],
    gift_preferences: recipientSignals.giftPreferences || [],
    shipping_note: recipientSignals.shippingNote || '',
    event_budget_max: budgetMax,
    currency,
    participant_instructions: additionalInstructions || '',
  });

  const result = await invokeGroqChat({
    systemPrompt: SYSTEM_PROMPT,
    userPrompt,
    temperature: 0.2,
    maxTokens: 550,
    completionFn: completionFn || converseFn,
    env,
  });

  const parsed = parseAgentJson(result.text);
  if (!parsed.ok) {
    throw new GroqServiceError('MALFORMED_MODEL_OUTPUT', `Agent 1: ${parsed.error}`, 502);
  }

  const validated = validateRecipientProfile(parsed.data);
  if (!validated.ok) {
    throw new GroqServiceError('MALFORMED_MODEL_OUTPUT', `Agent 1: ${validated.error}`, 502);
  }

  return validated.value;
}
