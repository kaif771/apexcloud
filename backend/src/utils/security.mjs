import crypto from 'node:crypto';

export const LIMITS = {
  MAX_BODY_BYTES: 32_768,
  MAX_PARTICIPANTS: 200,
  MAX_EXCLUSIONS: 500,
  MAX_WISHLIST_ITEMS: 25,
  MAX_NAME_LENGTH: 80,
  MAX_CITY_LENGTH: 80,
  MAX_REASON_LENGTH: 160,
  MAX_SHIPPING_NOTE_LENGTH: 400,
  MAX_URL_LENGTH: 500,
  MAX_NOTE_LENGTH: 300,
  MAX_TITLE_LENGTH: 120,
  MAX_BUDGET: 1_000_000,
};

export const ALLOWED_GIFT_STATUSES = new Set(['pending', 'purchased', 'shipped']);
export const ALLOWED_WISHLIST_PRIORITIES = new Set(['must-have', 'nice-to-have']);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const CURRENCY_RE = /^[A-Z]{3}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CODE_RE = /^[A-Z0-9][A-Z0-9-]{2,31}$/;

export function normalizeCode(raw) {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '');
}

export function isValidGroupCode(code) {
  return CODE_RE.test(code);
}

export function hashSecret(value) {
  return crypto
    .createHash('sha256')
    .update(String(value || ''))
    .digest('hex');
}

export function timingSafeEqualStrings(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length === 0 || bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyHashedOrLegacySecret(provided, storedHash, legacyPlaintext) {
  const candidate = String(provided || '').trim();
  if (!candidate) return false;
  if (storedHash) {
    return timingSafeEqualStrings(hashSecret(candidate), storedHash);
  }
  if (legacyPlaintext) {
    return timingSafeEqualStrings(candidate, legacyPlaintext);
  }
  return false;
}

export function generateOrganizerKey() {
  return crypto.randomBytes(24).toString('hex');
}

export function generateParticipantToken(name) {
  const prefix =
    String(name || 'ELF')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z]/g, '')
      .slice(0, 4) || 'ELF';
  const suffix = crypto.randomBytes(8).toString('hex').toUpperCase();
  return `${prefix}-${suffix}`;
}

export function generateParticipantId() {
  return `p-${crypto.randomBytes(6).toString('hex')}`;
}

export function generateExclusionId() {
  return `ex-${crypto.randomBytes(5).toString('hex')}`;
}

export function isSafeHttpUrl(raw) {
  if (!raw) return true;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function cleanText(raw, maxLen) {
  return String(raw ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function isValidEmail(raw) {
  const trimmed = String(raw || '').trim();
  return trimmed.length <= 254 && EMAIL_RE.test(trimmed);
}

export function isValidDate(raw) {
  if (!DATE_RE.test(raw)) return false;
  const parsed = new Date(`${raw}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(raw);
}

export function validateBudget(budgetMinRaw, budgetMaxRaw) {
  const budgetMin = Number(budgetMinRaw);
  const budgetMax = Number(budgetMaxRaw);
  if (!Number.isFinite(budgetMin) || !Number.isFinite(budgetMax)) {
    return { ok: false, error: 'Budget values must be valid numbers.' };
  }
  if (budgetMin < 0 || budgetMax <= 0) {
    return { ok: false, error: 'Budget max must be greater than 0 and min cannot be negative.' };
  }
  if (budgetMax > LIMITS.MAX_BUDGET || budgetMin > LIMITS.MAX_BUDGET) {
    return { ok: false, error: `Budget cannot exceed ${LIMITS.MAX_BUDGET}.` };
  }
  if (budgetMin > budgetMax) {
    return { ok: false, error: 'Minimum budget cannot exceed maximum budget.' };
  }
  return {
    ok: true,
    budgetMin: Math.round(budgetMin * 100) / 100,
    budgetMax: Math.round(budgetMax * 100) / 100,
  };
}

export function validateCurrency(raw) {
  const code = String(raw || 'USD').trim().toUpperCase();
  if (!CURRENCY_RE.test(code)) {
    return { ok: false, error: 'Currency must be a 3-letter ISO code (e.g. USD, INR, EUR).' };
  }
  return { ok: true, currency: code };
}

export function validateWishlistItems(rawWishlist) {
  if (!Array.isArray(rawWishlist)) {
    return { ok: false, error: 'Wishlist must be an array.' };
  }
  if (rawWishlist.length > LIMITS.MAX_WISHLIST_ITEMS) {
    return {
      ok: false,
      error: `Wishlist cannot contain more than ${LIMITS.MAX_WISHLIST_ITEMS} items.`,
    };
  }

  const normalized = [];
  for (let i = 0; i < rawWishlist.length; i++) {
    const item = rawWishlist[i];
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return { ok: false, error: `Wishlist item #${i + 1} must be an object.` };
    }
    const title = cleanText(item.title, LIMITS.MAX_TITLE_LENGTH);
    if (!title) {
      return { ok: false, error: `Wishlist item #${i + 1} requires a title.` };
    }
    const estimatedPrice = Number(item.estimatedPrice ?? 0);
    if (!Number.isFinite(estimatedPrice) || estimatedPrice < 0 || estimatedPrice > LIMITS.MAX_BUDGET) {
      return { ok: false, error: `Wishlist item "${title}" has an invalid price.` };
    }
    const url = item.url ? cleanText(item.url, LIMITS.MAX_URL_LENGTH) : undefined;
    if (url && !isSafeHttpUrl(url)) {
      return { ok: false, error: `Wishlist item "${title}" must use an http or https URL.` };
    }
    const priority = ALLOWED_WISHLIST_PRIORITIES.has(item.priority)
      ? item.priority
      : 'nice-to-have';
    const note = item.note ? cleanText(item.note, LIMITS.MAX_NOTE_LENGTH) : undefined;
    const rawId = item.id ? cleanText(item.id, 64).replace(/[^a-zA-Z0-9_-]/g, '') : '';
    const entry = {
      id: rawId || `w-${crypto.randomBytes(4).toString('hex')}`,
      title,
      estimatedPrice: Math.round(estimatedPrice * 100) / 100,
      priority,
    };
    if (url) entry.url = url;
    if (note) entry.note = note;
    normalized.push(entry);
  }

  return { ok: true, wishlist: normalized };
}

export function validateExclusionsList(rawExclusions, participantIdsSet) {
  if (!Array.isArray(rawExclusions)) {
    return { ok: false, error: 'Exclusions must be an array.' };
  }
  if (rawExclusions.length > LIMITS.MAX_EXCLUSIONS) {
    return {
      ok: false,
      error: `Cannot define more than ${LIMITS.MAX_EXCLUSIONS} exclusion rules.`,
    };
  }

  const normalized = [];
  const seen = new Set();

  for (let i = 0; i < rawExclusions.length; i++) {
    const rule = rawExclusions[i];
    if (!rule || typeof rule !== 'object' || Array.isArray(rule)) {
      return { ok: false, error: `Exclusion rule #${i + 1} must be an object.` };
    }
    const fromId = cleanText(rule.fromId, 64);
    const toId = cleanText(rule.toId, 64);
    if (!fromId || !toId) {
      return { ok: false, error: `Exclusion rule #${i + 1} requires both fromId and toId.` };
    }
    if (fromId === toId) {
      return { ok: false, error: 'A participant cannot be excluded from themselves.' };
    }
    if (!participantIdsSet.has(fromId) || !participantIdsSet.has(toId)) {
      return {
        ok: false,
        error: `Exclusion rule #${i + 1} references an unknown participant.`,
      };
    }

    const bidirectional = Boolean(rule.bidirectional);
    const dedupKey = bidirectional
      ? [fromId, toId].sort().join('<->')
      : `${fromId}->${toId}`;
    if (seen.has(dedupKey)) {
      continue;
    }
    seen.add(dedupKey);

    const rawId = rule.id ? cleanText(rule.id, 64).replace(/[^a-zA-Z0-9_-]/g, '') : '';
    const reason = rule.reason ? cleanText(rule.reason, LIMITS.MAX_REASON_LENGTH) : undefined;
    const entry = {
      id: rawId || generateExclusionId(),
      fromId,
      toId,
      bidirectional,
    };
    if (reason) entry.reason = reason;
    normalized.push(entry);
  }

  return { ok: true, exclusions: normalized };
}

export function validateNewParticipant(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Participant must be an object.' };
  }
  const name = cleanText(raw.name, LIMITS.MAX_NAME_LENGTH);
  if (!name) {
    return { ok: false, error: 'Participant name is required.' };
  }
  const city = cleanText(raw.city ?? '', LIMITS.MAX_CITY_LENGTH);
  const shippingNote = cleanText(raw.shippingNote ?? '', LIMITS.MAX_SHIPPING_NOTE_LENGTH);

  let emailHash;
  if (raw.email !== undefined && String(raw.email).trim() !== '') {
    const email = String(raw.email).trim().toLowerCase();
    if (!isValidEmail(email)) {
      return { ok: false, error: `Invalid email address for ${name}.` };
    }
    emailHash = hashSecret(email);
  }

  let wishlist = [];
  if (raw.wishlist !== undefined) {
    const wlCheck = validateWishlistItems(raw.wishlist);
    if (!wlCheck.ok) return wlCheck;
    wishlist = wlCheck.wishlist;
  }

  const rawId = raw.id ? cleanText(raw.id, 64).replace(/[^a-zA-Z0-9_-]/g, '') : '';
  return {
    ok: true,
    participant: {
      id: rawId || generateParticipantId(),
      name,
      city,
      emailHash,
      shippingNote,
      wishlist,
    },
  };
}

/**
 * Extract client IP fingerprint (hashed so raw IPs are never retained in memory).
 */
export function getClientFingerprint(event) {
  const ip =
    event?.requestContext?.http?.sourceIp ||
    event?.requestContext?.identity?.sourceIp ||
    event?.headers?.['x-forwarded-for']?.split(',')[0]?.trim() ||
    'unknown';
  return hashSecret(ip).slice(0, 16);
}

export function createRateLimiter({ maxBuckets = 5000 } = {}) {
  const buckets = new Map();

  function prune(now, windowMs) {
    if (buckets.size < maxBuckets) return;
    for (const [k, entry] of buckets.entries()) {
      if (now - entry.lastSeen > windowMs) {
        buckets.delete(k);
      }
    }
  }

  return {
    check(key, { windowMs = 60_000, max = 30 } = {}) {
      const now = Date.now();
      prune(now, windowMs);
      const entry = buckets.get(key);
      const recent = (entry?.timestamps || []).filter((t) => now - t < windowMs);
      if (recent.length >= max) {
        return { allowed: false, remaining: 0, retryAfterSec: Math.ceil((recent[0] + windowMs - now) / 1000) };
      }
      recent.push(now);
      buckets.set(key, { timestamps: recent, lastSeen: now });
      return { allowed: true, remaining: max - recent.length, retryAfterSec: 0 };
    },

    reset() {
      buckets.clear();
    },
  };
}
