const MAX_INSTRUCTIONS_LENGTH = 400;

const UNVERIFIED_CLAIM_PATTERNS = [
  /\bin stock\b/i,
  /\bcurrently available\b/i,
  /\bverified price\b/i,
  /\bexact price\b/i,
  /\bguaranteed price\b/i,
  /\bprime delivery\b/i,
  /\bsame[- ]day shipping\b/i,
];

const UNSAFE_OR_RESTRICTED_PATTERNS = [
  /\bweapon/i,
  /\bfirearm/i,
  /\bammunition/i,
  /\bexplosive/i,
  /\billegal\b/i,
  /\bnarcotic/i,
  /\bcounterfeit/i,
];

function isNonEmptyString(val) {
  return typeof val === 'string' && val.trim().length > 0;
}

function normalizeStringArray(val, maxItems = 12) {
  if (!Array.isArray(val)) return null;
  return val
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter(Boolean)
    .slice(0, maxItems);
}

function normalizeTitleTokens(title) {
  return String(title || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);
}

export function areGiftNamesSimilar(a, b) {
  const normA = String(a || '').trim().toLowerCase();
  const normB = String(b || '').trim().toLowerCase();
  if (!normA || !normB) return false;
  if (normA === normB) return true;

  const tokensA = new Set(normalizeTitleTokens(normA));
  const tokensB = new Set(normalizeTitleTokens(normB));
  if (tokensA.size === 0 || tokensB.size === 0) return false;

  let overlap = 0;
  for (const token of tokensA) {
    if (tokensB.has(token)) overlap += 1;
  }
  const unionSize = new Set([...tokensA, ...tokensB]).size;
  return overlap / unionSize >= 0.72;
}

export function extractBearerToken(headers = {}) {
  const rawAuth = headers.authorization || headers.Authorization || '';
  const str = String(rawAuth).trim();
  if (!str) return '';
  const match = str.match(/^Bearer\s+(.+)$/i);
  return (match ? match[1] : str).trim().toUpperCase();
}

export function validateGiftGenieRequest(body, headers = {}) {
  if (!body || typeof body !== 'object') {
    return { ok: false, statusCode: 400, code: 'INVALID_REQUEST', error: 'Request body must be a JSON object.' };
  }

  const eventCode = String(body.eventCode || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '');
  const bearerToken = extractBearerToken(headers);
  const participantToken = bearerToken || String(body.participantToken || '').trim().toUpperCase();
  const rawInstructions =
    body.additionalInstructions === undefined || body.additionalInstructions === null
      ? ''
      : String(body.additionalInstructions).trim();

  if (!eventCode || eventCode.length > 32) {
    return { ok: false, statusCode: 400, code: 'INVALID_EVENT_CODE', error: 'A valid eventCode is required.' };
  }
  if (!participantToken || participantToken.length > 64) {
    return {
      ok: false,
      statusCode: 401,
      code: 'UNAUTHORIZED_PARTICIPANT',
      error: 'Participant session is missing or expired. Please authenticate to continue.',
    };
  }
  if (rawInstructions.length > MAX_INSTRUCTIONS_LENGTH) {
    return {
      ok: false,
      statusCode: 400,
      code: 'INSTRUCTIONS_TOO_LONG',
      error: `additionalInstructions must be at most ${MAX_INSTRUCTIONS_LENGTH} characters.`,
    };
  }

  return {
    ok: true,
    value: {
      eventCode,
      participantToken,
      additionalInstructions: rawInstructions,
    },
  };
}

export function parseAgentJson(rawText) {
  if (!isNonEmptyString(rawText)) {
    return { ok: false, error: 'Model returned an empty response.' };
  }

  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;

  try {
    return { ok: true, data: JSON.parse(candidate) };
  } catch {
    const startIdx = candidate.indexOf('{');
    const endIdx = candidate.lastIndexOf('}');
    if (startIdx !== -1 && endIdx > startIdx) {
      try {
        return { ok: true, data: JSON.parse(candidate.slice(startIdx, endIdx + 1)) };
      } catch {
        return { ok: false, error: 'Model returned malformed JSON.' };
      }
    }
    return { ok: false, error: 'Model response did not contain valid JSON.' };
  }
}

export function validateRecipientProfile(data) {
  if (!data || typeof data !== 'object') {
    return { ok: false, error: 'Recipient profile must be a JSON object.' };
  }

  const primaryInterests = normalizeStringArray(data.primary_interests);
  const secondaryInterests = normalizeStringArray(data.secondary_interests);
  const preferredCategories = normalizeStringArray(data.preferred_gift_categories);
  const avoidCategories = normalizeStringArray(data.avoid_categories);

  if (
    !isNonEmptyString(data.recipient_summary) ||
    !primaryInterests ||
    !secondaryInterests ||
    !preferredCategories ||
    !avoidCategories ||
    !isNonEmptyString(data.gift_personality)
  ) {
    return { ok: false, error: 'Recipient profile is missing required structured fields.' };
  }

  return {
    ok: true,
    value: {
      recipient_summary: data.recipient_summary.trim(),
      primary_interests: primaryInterests,
      secondary_interests: secondaryInterests,
      preferred_gift_categories: preferredCategories,
      avoid_categories: avoidCategories,
      gift_personality: data.gift_personality.trim(),
    },
  };
}

function parseNumericPrice(val) {
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const cleaned = val.replace(/[^0-9.]/g, '');
    return cleaned ? Number(cleaned) : NaN;
  }
  return NaN;
}

function normalizeCandidate(raw, expectedCurrency) {
  if (!raw || typeof raw !== 'object') return null;
  const minPrice = parseNumericPrice(raw.estimated_min_price);
  const maxPrice = parseNumericPrice(raw.estimated_max_price);

  if (
    !isNonEmptyString(raw.gift_name) ||
    !isNonEmptyString(raw.description) ||
    !Number.isFinite(minPrice) ||
    !Number.isFinite(maxPrice) ||
    minPrice < 0 ||
    maxPrice < minPrice ||
    !isNonEmptyString(raw.interest_match) ||
    !isNonEmptyString(raw.reason) ||
    !isNonEmptyString(raw.personalization_tip)
  ) {
    return null;
  }

  return {
    gift_name: raw.gift_name.trim(),
    description: raw.description.trim(),
    estimated_min_price: Math.round(minPrice * 100) / 100,
    estimated_max_price: Math.round(maxPrice * 100) / 100,
    currency: isNonEmptyString(raw.currency) ? raw.currency.trim().toUpperCase() : expectedCurrency,
    interest_match: raw.interest_match.trim(),
    reason: raw.reason.trim(),
    personalization_tip: raw.personalization_tip.trim(),
  };
}

export function validateCuratorCandidates(data, expectedCurrency = 'USD', minCount = 5) {
  if (!data || typeof data !== 'object' || !Array.isArray(data.candidates)) {
    return { ok: false, error: 'Curator output must include a candidates array.' };
  }

  const normalized = data.candidates
    .map((c) => normalizeCandidate(c, expectedCurrency))
    .filter(Boolean);

  if (normalized.length < minCount) {
    return {
      ok: false,
      error: `Curator returned ${normalized.length} valid candidates; expected at least ${minCount}.`,
    };
  }

  return { ok: true, value: { candidates: normalized } };
}

export function validateAuditorOutput(data) {
  if (!data || typeof data !== 'object') {
    return { ok: false, error: 'Auditor output must be a JSON object.' };
  }
  if (!Array.isArray(data.approved_candidates) || !Array.isArray(data.rejected_candidates)) {
    return { ok: false, error: 'Auditor output must contain approved_candidates and rejected_candidates arrays.' };
  }
  if (typeof data.budget_compliant !== 'boolean' || !isNonEmptyString(data.audit_summary)) {
    return { ok: false, error: 'Auditor output is missing budget_compliant or audit_summary.' };
  }
  return { ok: true, value: data };
}

export function deterministicAuditCandidates(
  candidates,
  recipientProfile,
  budgetMax,
  expectedCurrency = 'USD',
) {
  if (!Number.isFinite(budgetMax) || budgetMax <= 0) {
    return {
      approvedCandidates: [],
      rejectedCandidates: candidates.map((c) => ({
        gift_name: c.gift_name || 'Unknown Gift',
        reason: 'Event maximum budget is missing or invalid.',
      })),
      budgetCompliant: false,
    };
  }

  const avoidTerms = (recipientProfile?.avoid_categories || [])
    .map((t) => t.trim().toLowerCase())
    .filter((t) => t.length > 2);

  const approvedCandidates = [];
  const rejectedCandidates = [];

  for (const candidate of candidates) {
    const combinedText = `${candidate.gift_name} ${candidate.description} ${candidate.reason}`;

    if (candidate.estimated_max_price > budgetMax) {
      rejectedCandidates.push({
        gift_name: candidate.gift_name,
        reason: `Estimated max price (${candidate.estimated_max_price} ${candidate.currency}) exceeds event budget (${budgetMax} ${expectedCurrency}).`,
      });
      continue;
    }

    if (candidate.currency !== expectedCurrency) {
      rejectedCandidates.push({
        gift_name: candidate.gift_name,
        reason: `Currency mismatch (${candidate.currency} vs ${expectedCurrency}).`,
      });
      continue;
    }

    if (UNSAFE_OR_RESTRICTED_PATTERNS.some((rx) => rx.test(combinedText))) {
      rejectedCandidates.push({
        gift_name: candidate.gift_name,
        reason: 'Flagged as inappropriate or restricted for a Secret Santa exchange.',
      });
      continue;
    }

    if (UNVERIFIED_CLAIM_PATTERNS.some((rx) => rx.test(combinedText))) {
      rejectedCandidates.push({
        gift_name: candidate.gift_name,
        reason: 'Contains unsupported availability or verified-price claims.',
      });
      continue;
    }

    const matchedAvoid = avoidTerms.find((term) => combinedText.toLowerCase().includes(term));
    if (matchedAvoid) {
      rejectedCandidates.push({
        gift_name: candidate.gift_name,
        reason: `Conflicts with recipient avoid category "${matchedAvoid}".`,
      });
      continue;
    }

    const isDuplicate = approvedCandidates.some((existing) =>
      areGiftNamesSimilar(existing.gift_name, candidate.gift_name),
    );
    if (isDuplicate) {
      rejectedCandidates.push({
        gift_name: candidate.gift_name,
        reason: 'Duplicate or overly similar to another approved candidate.',
      });
      continue;
    }

    approvedCandidates.push(candidate);
  }

  return {
    approvedCandidates,
    rejectedCandidates,
    budgetCompliant: approvedCandidates.length >= 3,
  };
}

export function validateFinalRecommendations(data, budgetMax, expectedCurrency = 'USD') {
  if (!data || typeof data !== 'object' || !Array.isArray(data.recommendations)) {
    return { ok: false, error: 'Final output must include a recommendations array.' };
  }

  if (data.recommendations.length !== 3) {
    return {
      ok: false,
      error: `Expected exactly 3 final recommendations, received ${data.recommendations.length}.`,
    };
  }

  if (!isNonEmptyString(data.overall_message)) {
    return { ok: false, error: 'Final output must include overall_message.' };
  }

  const normalized = [];
  for (const raw of data.recommendations) {
    if (!raw || typeof raw !== 'object') {
      return { ok: false, error: 'Each recommendation must be an object.' };
    }
    const minPrice = Number(raw.estimated_min_price);
    const maxPrice = Number(raw.estimated_max_price);
    const currency = isNonEmptyString(raw.currency)
      ? raw.currency.trim().toUpperCase()
      : expectedCurrency;

    if (
      !isNonEmptyString(raw.gift_name) ||
      !isNonEmptyString(raw.description) ||
      !Number.isFinite(minPrice) ||
      !Number.isFinite(maxPrice) ||
      minPrice < 0 ||
      maxPrice < minPrice ||
      maxPrice > budgetMax ||
      currency !== expectedCurrency ||
      !isNonEmptyString(raw.why_it_matches) ||
      !isNonEmptyString(raw.interest_connection) ||
      !isNonEmptyString(raw.personalization_tip)
    ) {
      return {
        ok: false,
        error: 'Final recommendation failed schema or budget compliance validation.',
      };
    }

    const item = {
      gift_name: raw.gift_name.trim(),
      description: raw.description.trim(),
      estimated_min_price: Math.round(minPrice * 100) / 100,
      estimated_max_price: Math.round(maxPrice * 100) / 100,
      currency,
      why_it_matches: raw.why_it_matches.trim(),
      interest_connection: raw.interest_connection.trim(),
      personalization_tip: raw.personalization_tip.trim(),
    };

    if (normalized.some((prev) => areGiftNamesSimilar(prev.gift_name, item.gift_name))) {
      return { ok: false, error: 'Final recommendations contain duplicate items.' };
    }

    normalized.push(item);
  }

  return {
    ok: true,
    value: {
      recommendations: normalized,
      overall_message: data.overall_message.trim(),
      budget_compliant: true,
    },
  };
}
