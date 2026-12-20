import { invokeGroqChat, GroqServiceError } from '../services/groqService.mjs';
import {
  deterministicAuditCandidates,
  parseAgentJson,
  validateAuditorOutput,
} from '../validators/giftGenieValidator.mjs';

const SYSTEM_PROMPT = `You are Agent 3 (Budget and Safety Auditor) in Santa's Gift Intelligence Network.
Your responsibility is to strictly audit candidate gifts for budget compliance, appropriateness, preference alignment, duplicate ideas, and unsupported availability/price claims.
Rules:
1. Reject any gift whose estimated_max_price exceeds event_budget_max.
2. Reject inappropriate, unsafe, or off-preference suggestions.
3. Reject duplicate or overly similar ideas.
4. Reject any suggestion claiming exact/verified prices or live stock availability.
5. Respond ONLY with valid JSON matching this exact schema:
{
  "approved_candidates": [ ...candidate objects... ],
  "rejected_candidates": [ { "gift_name": "string", "reason": "string" } ],
  "budget_compliant": true,
  "audit_summary": "string"
}`;

export async function runBudgetSafetyAuditor({
  recipientProfile,
  candidates,
  budgetMax,
  currency,
  converseFn,
  completionFn,
  env,
}) {
  const userPrompt = JSON.stringify({
    recipient_profile: recipientProfile,
    candidates,
    event_budget_max: budgetMax,
    currency,
  });

  const result = await invokeGroqChat({
    systemPrompt: SYSTEM_PROMPT,
    userPrompt,
    temperature: 0.1,
    maxTokens: 2048,
    completionFn: completionFn || converseFn,
    env,
  });

  const parsed = parseAgentJson(result.text);
  if (!parsed.ok) {
    throw new GroqServiceError('MALFORMED_MODEL_OUTPUT', `Agent 3: ${parsed.error}`, 502);
  }

  const aiAudit = validateAuditorOutput(parsed.data);
  if (!aiAudit.ok) {
    throw new GroqServiceError('MALFORMED_MODEL_OUTPUT', `Agent 3: ${aiAudit.error}`, 502);
  }

  // Deterministic backend enforcement: only AI-approved candidates that also pass
  // strict backend budget, safety, avoid-category, and deduplication checks survive.
  const aiApprovedNames = new Set(
    aiAudit.value.approved_candidates
      .map((c) => (typeof c?.gift_name === 'string' ? c.gift_name.trim().toLowerCase() : ''))
      .filter(Boolean),
  );

  const candidatesForBackendAudit = candidates.filter((c) =>
    aiApprovedNames.has(c.gift_name.trim().toLowerCase()),
  );

  const deterministic = deterministicAuditCandidates(
    candidatesForBackendAudit,
    recipientProfile,
    budgetMax,
    currency,
  );

  const aiRejected = aiAudit.value.rejected_candidates
    .filter((r) => typeof r?.gift_name === 'string' && r.gift_name.trim())
    .map((r) => ({
      gift_name: r.gift_name.trim(),
      reason: String(r.reason || 'Rejected by AI auditor.').trim(),
    }));

  return {
    approved_candidates: deterministic.approvedCandidates,
    rejected_candidates: [...aiRejected, ...deterministic.rejectedCandidates],
    budget_compliant: deterministic.budgetCompliant,
    audit_summary: aiAudit.value.audit_summary.trim(),
  };
}
