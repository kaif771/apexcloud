/**
 * Secret Santa, Sorted — Standalone AWS Lambda Function (Node.js 26.x / ESM)
 * Handler: index.handler
 *
 * Zero external npm packages required — uses only Node.js built-ins and the
 * built-in AWS SDK v3 DynamoDB client included in the AWS Lambda runtime.
 *
 * DynamoDB Table:
 *   - Name:          SecretSantaGroups (override via TABLE_NAME env var)
 *   - Partition Key: groupId (String)
 *
 * Optional Environment Variables:
 *   - TABLE_NAME             (default: 'SecretSantaGroups')
 *   - CORS_ALLOWED_ORIGIN    (default: '*')
 *   - GROQ_API_KEY           (required only for POST /gift-genie/recommendations)
 *   - GROQ_MODEL             (required only for POST /gift-genie/recommendations)
 *   - GIFT_GENIE_MAX_TOKENS  (default: 2048)
 *   - GIFT_GENIE_TIMEOUT_MS  (default: 15000)
 *
 * IMPORTANT (Lambda Function URL CORS):
 *   Because this handler already returns CORS headers on every response
 *   (including OPTIONS preflight), leave Function URL CORS configuration
 *   DISABLED in the AWS Console to avoid duplicate Access-Control-Allow-Origin headers.
 */

import crypto from 'node:crypto';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  ScanCommand,
} from '@aws-sdk/lib-dynamodb';

// ============================================================================
// Configuration & Constants
// ============================================================================

const TABLE_NAME = process.env.TABLE_NAME || 'SecretSantaGroups';
const DEFAULT_CORS_ORIGIN = process.env.CORS_ALLOWED_ORIGIN || '*';
const GROQ_BASE_URL = 'https://api.groq.com/openai/v1';

const LIMITS = {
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
  MAX_GENIE_INSTRUCTIONS_LENGTH: 400,
};

const RATE_RULES = {
  createGroup: { windowMs: 60_000, max: 10 },
  joinGroup: { windowMs: 60_000, max: 15 },
  organizerAuth: { windowMs: 60_000, max: 60 },
  organizerAuthFail: { windowMs: 60_000, max: 10 },
  reveal: { windowMs: 60_000, max: 30 },
  revealFail: { windowMs: 60_000, max: 10 },
  analytics: { windowMs: 60_000, max: 30 },
  genie: { windowMs: 60_000, max: 6 },
};

const ALLOWED_GIFT_STATUSES = new Set(['pending', 'purchased', 'shipped']);
const ALLOWED_WISHLIST_PRIORITIES = new Set(['must-have', 'nice-to-have']);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const CURRENCY_RE = /^[A-Z]{3}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CODE_RE = /^[A-Z0-9][A-Z0-9-]{2,31}$/;

const INDIAN_CITY_CATALOG = [
  { city: 'Mumbai', state: 'Maharashtra', aliases: ['mumbai', 'bombay', 'navi mumbai', 'thane'] },
  { city: 'Pune', state: 'Maharashtra', aliases: ['pune', 'poona', 'pimpri'] },
  { city: 'Delhi', state: 'Delhi', aliases: ['delhi', 'new delhi', 'ncr', 'noida', 'gurugram', 'gurgaon'] },
  { city: 'Bengaluru', state: 'Karnataka', aliases: ['bengaluru', 'bangalore'] },
  { city: 'Hyderabad', state: 'Telangana', aliases: ['hyderabad', 'secunderabad'] },
  { city: 'Chennai', state: 'Tamil Nadu', aliases: ['chennai', 'madras'] },
  { city: 'Kolkata', state: 'West Bengal', aliases: ['kolkata', 'calcutta'] },
  { city: 'Ahmedabad', state: 'Gujarat', aliases: ['ahmedabad'] },
  { city: 'Jaipur', state: 'Rajasthan', aliases: ['jaipur'] },
  { city: 'Lucknow', state: 'Uttar Pradesh', aliases: ['lucknow'] },
  { city: 'Bhopal', state: 'Madhya Pradesh', aliases: ['bhopal'] },
  { city: 'Kochi', state: 'Kerala', aliases: ['kochi', 'cochin', 'ernakulam'] },
  { city: 'Chandigarh', state: 'Chandigarh', aliases: ['chandigarh'] },
  { city: 'Surat', state: 'Gujarat', aliases: ['surat'] },
  { city: 'Nagpur', state: 'Maharashtra', aliases: ['nagpur'] },
  { city: 'Indore', state: 'Madhya Pradesh', aliases: ['indore'] },
  { city: 'Patna', state: 'Bihar', aliases: ['patna'] },
  { city: 'Guwahati', state: 'Assam', aliases: ['guwahati'] },
  { city: 'Visakhapatnam', state: 'Andhra Pradesh', aliases: ['visakhapatnam', 'vizag'] },
  { city: 'Bhubaneswar', state: 'Odisha', aliases: ['bhubaneswar'] },
  { city: 'Thiruvananthapuram', state: 'Kerala', aliases: ['thiruvananthapuram', 'trivandrum'] },
  { city: 'Vadodara', state: 'Gujarat', aliases: ['vadodara', 'baroda'] },
  { city: 'Coimbatore', state: 'Tamil Nadu', aliases: ['coimbatore'] },
  { city: 'Varanasi', state: 'Uttar Pradesh', aliases: ['varanasi', 'banaras'] },
  { city: 'Dehradun', state: 'Uttarakhand', aliases: ['dehradun'] },
  { city: 'Panaji', state: 'Goa', aliases: ['panaji', 'goa'] },
  { city: 'Shimla', state: 'Himachal Pradesh', aliases: ['shimla'] },
  { city: 'Srinagar', state: 'Jammu and Kashmir', aliases: ['srinagar'] },
  { city: 'Gangtok', state: 'Sikkim', aliases: ['gangtok'] },
  { city: 'Imphal', state: 'Manipur', aliases: ['imphal'] },
];

// ============================================================================
// Errors
// ============================================================================

class ApiError extends Error {
  constructor(code, message, statusCode = 500) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

// ============================================================================
// Security, Crypto, Validation & Rate Limiting Helpers
// ============================================================================

function normalizeCode(raw) {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '');
}

function isValidGroupCode(code) {
  return CODE_RE.test(code);
}

function hashSecret(value) {
  return crypto
    .createHash('sha256')
    .update(String(value || ''))
    .digest('hex');
}

function timingSafeEqualStrings(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyHashedOrLegacySecret(provided, storedHash, legacyPlaintext) {
  const candidate = String(provided || '').trim();
  if (!candidate) return false;
  if (storedHash) return timingSafeEqualStrings(hashSecret(candidate), storedHash);
  if (legacyPlaintext) return timingSafeEqualStrings(candidate, legacyPlaintext);
  return false;
}

function generateOrganizerKey() {
  return crypto.randomBytes(24).toString('hex');
}

function generateParticipantToken(name) {
  const prefix =
    String(name || 'ELF')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z]/g, '')
      .slice(0, 4) || 'ELF';
  const suffix = crypto.randomBytes(8).toString('hex').toUpperCase();
  return `${prefix}-${suffix}`;
}

function generateParticipantId() {
  return `p-${crypto.randomBytes(6).toString('hex')}`;
}

function generateExclusionId() {
  return `ex-${crypto.randomBytes(5).toString('hex')}`;
}

function cleanText(raw, maxLen) {
  return String(raw ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function isSafeHttpUrl(raw) {
  if (!raw) return true;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isValidEmail(raw) {
  const trimmed = String(raw || '').trim();
  return trimmed.length <= 254 && EMAIL_RE.test(trimmed);
}

function isValidDate(raw) {
  if (!DATE_RE.test(raw)) return false;
  const parsed = new Date(`${raw}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(raw);
}

function validateBudget(budgetMinRaw, budgetMaxRaw) {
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

function validateCurrency(raw) {
  const code = String(raw || 'USD').trim().toUpperCase();
  if (!CURRENCY_RE.test(code)) {
    return { ok: false, error: 'Currency must be a 3-letter ISO code (e.g. USD, INR, EUR).' };
  }
  return { ok: true, currency: code };
}

function validateWishlistItems(rawWishlist) {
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

function validateExclusionsList(rawExclusions, participantIdsSet) {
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
      return { ok: false, error: `Exclusion rule #${i + 1} references an unknown participant.` };
    }
    const bidirectional = Boolean(rule.bidirectional);
    const dedupKey = bidirectional ? [fromId, toId].sort().join('<->') : `${fromId}->${toId}`;
    if (seen.has(dedupKey)) continue;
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

function validateNewParticipant(raw) {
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

function getHeader(headers, name) {
  if (!headers || typeof headers !== 'object') return '';
  const target = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === target && typeof v === 'string') return v.trim();
  }
  return '';
}

function extractBearerToken(headers) {
  const rawAuth = getHeader(headers, 'authorization');
  if (!rawAuth) return '';
  const match = rawAuth.match(/^Bearer\s+(.+)$/i);
  return (match ? match[1] : rawAuth).trim().toUpperCase();
}

function getClientFingerprint(event) {
  const ip =
    event?.requestContext?.http?.sourceIp ||
    event?.requestContext?.identity?.sourceIp ||
    getHeader(event?.headers, 'x-forwarded-for').split(',')[0]?.trim() ||
    'unknown';
  return hashSecret(ip).slice(0, 16);
}

function createRateLimiter({ maxBuckets = 5000 } = {}) {
  const buckets = new Map();
  return {
    check(key, { windowMs = 60_000, max = 30 } = {}) {
      const now = Date.now();
      if (buckets.size >= maxBuckets) {
        for (const [k, entry] of buckets.entries()) {
          if (now - entry.lastSeen > windowMs) buckets.delete(k);
        }
      }
      const entry = buckets.get(key);
      const recent = (entry?.timestamps || []).filter((t) => now - t < windowMs);
      if (recent.length >= max) {
        return {
          allowed: false,
          remaining: 0,
          retryAfterSec: Math.ceil((recent[0] + windowMs - now) / 1000),
        };
      }
      recent.push(now);
      buckets.set(key, { timestamps: recent, lastSeen: now });
      return { allowed: true, remaining: max - recent.length, retryAfterSec: 0 };
    },
  };
}

function stripUndefined(value) {
  if (Array.isArray(value)) return value.map(stripUndefined);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) out[k] = stripUndefined(v);
    }
    return out;
  }
  return value;
}

// ============================================================================
// Matching Engine & Safe Zero-Spoil Dropout Repair Solver
// ============================================================================

function shuffleArray(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildBlockedMap(participantIds, exclusions = []) {
  const activeSet = new Set(participantIds);
  const blocked = new Map();
  for (const id of participantIds) blocked.set(id, new Set([id]));

  for (const rule of Array.isArray(exclusions) ? exclusions : []) {
    if (!rule || !activeSet.has(rule.fromId) || !activeSet.has(rule.toId)) continue;
    blocked.get(rule.fromId)?.add(rule.toId);
    if (rule.bidirectional) blocked.get(rule.toId)?.add(rule.fromId);
  }
  return blocked;
}

function isEdgeAllowed(giverId, recipientId, blocked) {
  if (giverId === recipientId) return false;
  return !(blocked.get(giverId)?.has(recipientId) ?? false);
}

function hasCompleteMatching(ids, blocked) {
  const matchToGiver = new Map();
  const tryAugment = (giverId, visited) => {
    const blockedForGiver = blocked.get(giverId) ?? new Set();
    for (const recipientId of ids) {
      if (blockedForGiver.has(recipientId) || visited.has(recipientId)) continue;
      visited.add(recipientId);
      const owner = matchToGiver.get(recipientId);
      if (!owner || tryAugment(owner, visited)) {
        matchToGiver.set(recipientId, giverId);
        return true;
      }
    }
    return false;
  };
  for (const giverId of ids) {
    if (!tryAugment(giverId, new Set())) return false;
  }
  return true;
}

function analyzeFeasibility(participants = [], exclusions = []) {
  const safeParticipants = Array.isArray(participants) ? participants : [];
  const safeExclusions = Array.isArray(exclusions) ? exclusions : [];
  const active = safeParticipants.filter((p) => p.status === 'active');
  const activeIds = active.map((p) => p.id);
  const issues = [];

  if (active.length < 3) {
    issues.push(
      `Need at least 3 active participants to run a Secret Santa draw (currently ${active.length}).`,
    );
    return { feasible: false, activeCount: active.length, issues };
  }

  const blocked = buildBlockedMap(activeIds, safeExclusions);
  for (const giver of active) {
    if (activeIds.filter((tid) => isEdgeAllowed(giver.id, tid, blocked)).length === 0) {
      issues.push(`${giver.name} has no eligible recipients left under the current off-limits rules.`);
    }
  }
  for (const recipient of active) {
    if (activeIds.filter((gid) => isEdgeAllowed(gid, recipient.id, blocked)).length === 0) {
      issues.push(`Nobody is eligible to draw ${recipient.name} under the current off-limits rules.`);
    }
  }
  if (issues.length === 0 && !hasCompleteMatching(activeIds, blocked)) {
    issues.push(
      'The combined off-limits rules form a bottleneck that prevents everyone from having a unique match. Remove at least one exclusion rule.',
    );
  }
  return { feasible: issues.length === 0, activeCount: active.length, issues };
}

function generateValidDraw(participants = [], exclusions = []) {
  const safeParticipants = Array.isArray(participants) ? participants : [];
  const safeExclusions = Array.isArray(exclusions) ? exclusions : [];
  const diagnostic = analyzeFeasibility(safeParticipants, safeExclusions);
  if (!diagnostic.feasible) {
    return { ok: false, reason: diagnostic.issues[0] ?? 'Draw constraints are infeasible.' };
  }

  const activeIds = safeParticipants.filter((p) => p.status === 'active').map((p) => p.id);
  const blocked = buildBlockedMap(activeIds, safeExclusions);
  const candidateMap = new Map();
  for (const id of activeIds) {
    candidateMap.set(id, shuffleArray(activeIds.filter((t) => isEdgeAllowed(id, t, blocked))));
  }

  // MRV heuristic: assign most-constrained givers first
  const orderedGivers = shuffleArray(activeIds).sort(
    (a, b) => (candidateMap.get(a)?.length ?? 0) - (candidateMap.get(b)?.length ?? 0),
  );

  const usedRecipients = new Set();
  const result = new Map();
  let steps = 0;
  const maxSteps = 200_000;

  const backtrack = (index) => {
    if (index === orderedGivers.length) return true;
    if (++steps > maxSteps) return false;
    const giverId = orderedGivers[index];
    for (const recipientId of candidateMap.get(giverId) ?? []) {
      if (usedRecipients.has(recipientId)) continue;
      usedRecipients.add(recipientId);
      result.set(giverId, recipientId);
      if (backtrack(index + 1)) return true;
      usedRecipients.delete(recipientId);
      result.delete(giverId);
    }
    return false;
  };

  if (!backtrack(0)) {
    return { ok: false, reason: 'Could not find a valid draw satisfying all off-limits pairs.' };
  }

  return {
    ok: true,
    assignments: activeIds.map((giverId) => ({ giverId, recipientId: result.get(giverId) })),
  };
}

function repairDrawAfterDropout(
  participants = [],
  exclusions = [],
  currentAssignments = [],
  droppedId,
  nowIso = new Date().toISOString(),
) {
  const safeParticipants = Array.isArray(participants) ? participants : [];
  const safeExclusions = Array.isArray(exclusions) ? exclusions : [];
  const safeAssignments = Array.isArray(currentAssignments) ? currentAssignments : [];

  const droppedParticipant = safeParticipants.find((p) => p.id === droppedId);
  if (!droppedParticipant) return { ok: false, reason: 'Participant not found.' };
  if (droppedParticipant.status === 'dropped') {
    return { ok: false, reason: 'Participant has already dropped out.' };
  }

  const remainingActive = safeParticipants.filter((p) => p.status === 'active' && p.id !== droppedId);
  if (remainingActive.length < 3) {
    return {
      ok: false,
      reason:
        'Fewer than 3 active participants remain after this dropout. Add a replacement participant or run a fresh draw once more people join.',
    };
  }

  const remainingIds = remainingActive.map((p) => p.id);
  const blocked = buildBlockedMap(remainingIds, safeExclusions);
  if (!hasCompleteMatching(remainingIds, blocked)) {
    return {
      ok: false,
      reason:
        'Remaining off-limits rules make a valid assignment impossible without relaxing an exclusion or adding a participant.',
    };
  }

  const giverOfDropped = safeAssignments.find((a) => a.recipientId === droppedId)?.giverId;
  const recipientOfDropped = safeAssignments.find((a) => a.giverId === droppedId)?.recipientId;
  const remainingEdges = safeAssignments.filter(
    (a) =>
      a.giverId !== droppedId &&
      a.recipientId !== droppedId &&
      remainingIds.includes(a.giverId) &&
      remainingIds.includes(a.recipientId),
  );
  const revealedSet = new Set(
    remainingActive.filter((p) => Boolean(p.revealedAt)).map((p) => p.id),
  );

  // Strategy 1: Direct bridge G -> R (only 1 envelope updated)
  if (
    giverOfDropped &&
    recipientOfDropped &&
    giverOfDropped !== droppedId &&
    recipientOfDropped !== droppedId &&
    isEdgeAllowed(giverOfDropped, recipientOfDropped, blocked) &&
    remainingEdges.length === remainingIds.length - 1
  ) {
    const preservedCount = remainingIds.length - 1;
    return {
      ok: true,
      assignments: [
        ...remainingEdges,
        {
          giverId: giverOfDropped,
          recipientId: recipientOfDropped,
          updatedAt: nowIso,
          repairedFromDropout: true,
        },
      ],
      repairLog: {
        id: `repair-${crypto.randomUUID()}`,
        timestamp: nowIso,
        droppedParticipantId: droppedId,
        droppedParticipantName: droppedParticipant.name,
        strategy: 'direct-bridge',
        affectedCount: 1,
        preservedCount,
        summary: `Direct bridge applied after ${droppedParticipant.name} dropped out: 1 envelope updated, ${preservedCount} unchanged, 0 assignments exposed.`,
      },
    };
  }

  // Strategy 2: Minimal 2-person swap preferring unrevealed helpers
  if (giverOfDropped && recipientOfDropped && remainingEdges.length === remainingIds.length - 1) {
    const sortedHelpers = [...remainingEdges].sort(
      (a, b) => (revealedSet.has(a.giverId) ? 1 : 0) - (revealedSet.has(b.giverId) ? 1 : 0),
    );
    for (const helper of sortedHelpers) {
      if (
        isEdgeAllowed(giverOfDropped, helper.recipientId, blocked) &&
        isEdgeAllowed(helper.giverId, recipientOfDropped, blocked)
      ) {
        const preservedCount = remainingIds.length - 2;
        return {
          ok: true,
          assignments: remainingEdges
            .filter((e) => e.giverId !== helper.giverId)
            .concat([
              {
                giverId: giverOfDropped,
                recipientId: helper.recipientId,
                updatedAt: nowIso,
                repairedFromDropout: true,
              },
              {
                giverId: helper.giverId,
                recipientId: recipientOfDropped,
                updatedAt: nowIso,
                repairedFromDropout: true,
              },
            ]),
          repairLog: {
            id: `repair-${crypto.randomUUID()}`,
            timestamp: nowIso,
            droppedParticipantId: droppedId,
            droppedParticipantName: droppedParticipant.name,
            strategy: 'minimal-swap',
            affectedCount: 2,
            preservedCount,
            summary: `Direct bridge was blocked by off-limits rules, so a minimal 2-person swap repaired ${droppedParticipant.name}'s dropout: 2 envelopes updated, ${preservedCount} unchanged, 0 assignments exposed.`,
          },
        };
      }
    }
  }

  // Strategy 3: Minimum-perturbation backtracking (heavily penalize changing revealed matches)
  const prevTargetByGiver = new Map(remainingEdges.map((e) => [e.giverId, e.recipientId]));
  const candidatesByGiver = new Map();
  for (const gid of remainingIds) {
    const prevTarget = prevTargetByGiver.get(gid);
    const allowed = remainingIds.filter((tid) => isEdgeAllowed(gid, tid, blocked));
    allowed.sort((a, b) => (a === prevTarget ? -1 : b === prevTarget ? 1 : 0));
    candidatesByGiver.set(gid, allowed);
  }
  const orderedGivers = [...remainingIds].sort((a, b) => {
    const revDiff = (revealedSet.has(b) ? 1 : 0) - (revealedSet.has(a) ? 1 : 0);
    if (revDiff !== 0) return revDiff;
    return (candidatesByGiver.get(a)?.length ?? 0) - (candidatesByGiver.get(b)?.length ?? 0);
  });

  let bestCost = Number.POSITIVE_INFINITY;
  let bestMap = null;
  const currentMap = new Map();
  const usedRecipients = new Set();
  let iterations = 0;

  const search = (idx, costSoFar) => {
    if (costSoFar >= bestCost) return;
    if (idx === orderedGivers.length) {
      bestCost = costSoFar;
      bestMap = new Map(currentMap);
      return;
    }
    if (++iterations > 120_000) return;
    const gid = orderedGivers[idx];
    const prev = prevTargetByGiver.get(gid);
    const changePenalty = revealedSet.has(gid) ? 100 : 1;
    for (const tid of candidatesByGiver.get(gid) ?? []) {
      if (usedRecipients.has(tid)) continue;
      const edgeCost = prev === tid ? 0 : changePenalty;
      if (costSoFar + edgeCost >= bestCost) continue;
      usedRecipients.add(tid);
      currentMap.set(gid, tid);
      search(idx + 1, costSoFar + edgeCost);
      usedRecipients.delete(tid);
      currentMap.delete(gid);
    }
  };
  search(0, 0);

  let finalMap = bestMap;
  let strategy = 'minimal-swap';
  if (!finalMap) {
    const fallback = generateValidDraw(remainingActive, safeExclusions);
    if (!fallback.ok) return fallback;
    finalMap = new Map(fallback.assignments.map((a) => [a.giverId, a.recipientId]));
    strategy = 'unrevealed-redraw';
  }

  let affectedCount = 0;
  const nextAssignments = remainingIds.map((gid) => {
    const nextTarget = finalMap.get(gid);
    const prevTarget = prevTargetByGiver.get(gid);
    const changed = prevTarget !== nextTarget;
    if (changed) affectedCount += 1;
    const existingEdge = remainingEdges.find((e) => e.giverId === gid);
    return {
      giverId: gid,
      recipientId: nextTarget,
      updatedAt: changed ? nowIso : existingEdge?.updatedAt,
      repairedFromDropout: changed ? true : existingEdge?.repairedFromDropout,
    };
  });

  const preservedCount = remainingIds.length - affectedCount;
  return {
    ok: true,
    assignments: nextAssignments,
    repairLog: {
      id: `repair-${crypto.randomUUID()}`,
      timestamp: nowIso,
      droppedParticipantId: droppedId,
      droppedParticipantName: droppedParticipant.name,
      strategy,
      affectedCount,
      preservedCount,
      summary: `Minimal-perturbation repair completed for ${droppedParticipant.name}'s dropout: ${affectedCount} envelope${affectedCount === 1 ? '' : 's'} updated, ${preservedCount} unchanged, 0 assignments exposed.`,
    },
  };
}

// ============================================================================
// Sanitizers (Zero-Spoil Organizer & Public Views)
// ============================================================================

function sanitizeGroupForOrganizer(group) {
  const assignmentByGiver = new Map((group.assignments ?? []).map((a) => [a.giverId, a]));
  const code = group.code || group.groupId;

  return {
    code,
    name: group.name,
    budgetMin: group.budgetMin,
    budgetMax: group.budgetMax,
    currency: group.currency,
    exchangeDate: group.exchangeDate,
    status: group.status,
    drawnAt: group.drawnAt,
    createdAt: group.createdAt,
    updatedAt: group.updatedAt,
    version: group.version ?? 1,
    allowSelfJoin: group.allowSelfJoin !== false,
    participants: (group.participants ?? []).map((p) => {
      const assignment = assignmentByGiver.get(p.id);
      return {
        id: p.id,
        name: p.name,
        city: p.city,
        status: p.status,
        revealedAt: p.revealedAt,
        giftStatus: p.giftStatus,
        wishlistCount: (p.wishlist ?? []).length,
        hasUpdatedMatch: Boolean(assignment?.repairedFromDropout),
      };
    }),
    exclusions: group.exclusions ?? [],
    repairLogs: group.repairLogs ?? [],
    assignmentCount: (group.assignments ?? []).length,
  };
}

function sanitizeGroupPublic(group) {
  const activeCount = (group.participants ?? []).filter((p) => p.status === 'active').length;
  return {
    code: group.code || group.groupId,
    name: group.name,
    budgetMin: group.budgetMin,
    budgetMax: group.budgetMax,
    currency: group.currency,
    exchangeDate: group.exchangeDate,
    status: group.status,
    participantCount: activeCount,
    joinOpen: group.status === 'setup' && group.allowSelfJoin !== false,
  };
}

// ============================================================================
// Privacy-Safe India City Analytics
// ============================================================================

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function sanitizeEventLabel(raw) {
  return (
    String(raw || 'Holiday Exchange')
      .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[redacted]')
      .replace(/[\r\n\t]+/g, ' ')
      .trim()
      .slice(0, 80) || 'Holiday Exchange'
  );
}

function matchIndianCity(rawCity) {
  const normalized = String(rawCity || '').trim().toLowerCase();
  if (!normalized) return null;
  for (const entry of INDIAN_CITY_CATALOG) {
    if (entry.aliases.some((alias) => new RegExp(`\\b${escapeRegex(alias)}\\b`, 'i').test(normalized))) {
      return { city: entry.city, state: entry.state };
    }
  }
  return null;
}

function aggregateIndiaCityStats(groups = []) {
  const cityBuckets = new Map();
  let totalParticipants = 0;
  let mappedParticipantsCount = 0;
  let unmappedParticipantsCount = 0;

  for (const group of Array.isArray(groups) ? groups : []) {
    const groupName = sanitizeEventLabel(group?.name);
    const groupStatus = String(group?.status || 'open');
    const participants = Array.isArray(group?.participants) ? group.participants : [];

    for (const p of participants) {
      if (p?.status === 'dropped') continue;
      totalParticipants += 1;
      const matched = matchIndianCity(p?.city);
      if (!matched) {
        unmappedParticipantsCount += 1;
        continue;
      }
      mappedParticipantsCount += 1;
      const bucket = cityBuckets.get(matched.city) || {
        city: matched.city,
        state: matched.state,
        participantCount: 0,
        wishlistCompletedCount: 0,
        revealedCount: 0,
        eventNames: new Set(),
        drawnEvents: new Set(),
      };
      bucket.participantCount += 1;
      if (Array.isArray(p?.wishlist) && p.wishlist.length > 0) bucket.wishlistCompletedCount += 1;
      if (p?.revealedAt) bucket.revealedCount += 1;
      bucket.eventNames.add(groupName);
      if (groupStatus === 'drawn') bucket.drawnEvents.add(groupName);
      cityBuckets.set(matched.city, bucket);
    }
  }

  const cities = Array.from(cityBuckets.values()).map((bucket) => {
    const eventNames = Array.from(bucket.eventNames);
    const recentActivity = [];
    if (bucket.drawnEvents.size > 0) {
      recentActivity.push(
        `Matching draw completed for ${Array.from(bucket.drawnEvents).slice(0, 2).join(', ')}`,
      );
    }
    if (bucket.wishlistCompletedCount > 0) {
      recentActivity.push(
        `${bucket.wishlistCompletedCount} of ${bucket.participantCount} participant(s) have wishlist items`,
      );
    }
    if (bucket.revealedCount > 0) {
      recentActivity.push(`${bucket.revealedCount} match reveal(s) opened`);
    }
    return {
      city: bucket.city,
      state: bucket.state,
      participantCount: bucket.participantCount,
      wishlistCompletedCount: bucket.wishlistCompletedCount,
      wishlistCompletionRate:
        bucket.participantCount > 0
          ? Math.round((bucket.wishlistCompletedCount / bucket.participantCount) * 100)
          : 0,
      revealedCount: bucket.revealedCount,
      activeEventCount: eventNames.length,
      eventNames,
      recentActivity,
    };
  });

  cities.sort((a, b) => {
    const priority = (name) => (name === 'Mumbai' ? 0 : name === 'Pune' ? 1 : 2);
    const diff = priority(a.city) - priority(b.city);
    if (diff !== 0) return diff;
    if (b.participantCount !== a.participantCount) return b.participantCount - a.participantCount;
    return a.city.localeCompare(b.city);
  });

  return {
    totalGroups: groups.length,
    totalParticipants,
    mappedParticipantsCount,
    unmappedParticipantsCount,
    cities,
  };
}

// ============================================================================
// GroqCloud Multi-Agent Gift Genie (zero npm deps, uses Node built-in fetch)
// ============================================================================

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

function parseAgentJson(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    return { ok: false, error: 'Model returned an empty response.' };
  }
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return { ok: true, data: JSON.parse(candidate) };
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return { ok: true, data: JSON.parse(candidate.slice(start, end + 1)) };
      } catch {
        return { ok: false, error: 'Model returned malformed JSON.' };
      }
    }
    return { ok: false, error: 'Model returned malformed JSON.' };
  }
}

function areGiftNamesSimilar(a, b) {
  const norm = (s) =>
    String(s || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2);
  const normA = String(a || '').trim().toLowerCase();
  const normB = String(b || '').trim().toLowerCase();
  if (!normA || !normB) return false;
  if (normA === normB) return true;
  const setA = new Set(norm(normA));
  const setB = new Set(norm(normB));
  if (setA.size === 0 || setB.size === 0) return false;
  let overlap = 0;
  for (const t of setA) if (setB.has(t)) overlap += 1;
  return overlap / new Set([...setA, ...setB]).size >= 0.72;
}

async function invokeGroqChat({ systemPrompt, userPrompt, temperature = 0.3, maxTokens }) {
  const apiKey = String(process.env.GROQ_API_KEY || '').trim();
  const model = String(process.env.GROQ_MODEL || '').trim();
  if (!apiKey) {
    throw new ApiError(
      'GROQ_API_KEY_MISSING',
      'Gift Genie AI is not configured (missing GROQ_API_KEY).',
      503,
    );
  }
  if (!model) {
    throw new ApiError(
      'GROQ_MODEL_MISSING',
      'Gift Genie AI is not configured (missing GROQ_MODEL).',
      503,
    );
  }
  const baseMax = Math.min(4096, Math.max(256, Number(process.env.GIFT_GENIE_MAX_TOKENS || 2048)));
  const timeoutMs = Math.min(30_000, Math.max(2000, Number(process.env.GIFT_GENIE_TIMEOUT_MS || 15_000)));
  const effectiveMax = maxTokens ? Math.min(4096, Math.max(baseMax, maxTokens)) : baseMax;

  let res;
  try {
    res = await fetch(`${GROQ_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature,
        max_tokens: effectiveMax,
        response_format: { type: 'json_object' },
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
      throw new ApiError('GROQ_TIMEOUT', 'Gift Genie AI timed out waiting for GroqCloud.', 504);
    }
    throw new ApiError('GROQ_UNAVAILABLE', 'Gift Genie AI is currently unavailable.', 503);
  }

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    const errCode = String(errBody?.error?.code || '').toLowerCase();
    if (res.status === 401 || res.status === 403 || errCode === 'invalid_api_key') {
      throw new ApiError('GROQ_INVALID_API_KEY', 'Gift Genie AI authentication failed.', 503);
    }
    if (res.status === 429 || errCode === 'rate_limit_exceeded') {
      throw new ApiError('GROQ_RATE_LIMITED', 'Gift Genie AI is temporarily rate-limited.', 429);
    }
    if (res.status === 404 || errCode === 'model_not_found') {
      throw new ApiError('GROQ_MODEL_UNAVAILABLE', 'Configured Groq model is unavailable.', 503);
    }
    throw new ApiError('GROQ_UNAVAILABLE', 'Gift Genie AI is currently unavailable.', 503);
  }

  const data = await res.json().catch(() => null);
  const text = String(data?.choices?.[0]?.message?.content || '').trim();
  if (!text) {
    throw new ApiError('INVALID_MODEL_RESPONSE', 'Groq returned an empty response.', 502);
  }
  return text;
}

function deterministicAudit(candidates, avoidCategories, budgetMax, currency) {
  const approved = [];
  const rejected = [];
  const avoids = (avoidCategories || []).map((a) => String(a).toLowerCase().trim()).filter(Boolean);

  for (const c of candidates) {
    const name = String(c?.gift_name || '').trim();
    const min = Number(c?.estimated_min_price);
    const max = Number(c?.estimated_max_price);
    const combined = `${name} ${c?.description || ''} ${c?.reason || ''}`;

    if (!name || !Number.isFinite(min) || !Number.isFinite(max) || min < 0 || max < min) {
      rejected.push({ gift_name: name || 'Unknown', reason: 'Invalid estimated price range.' });
      continue;
    }
    if (max > budgetMax) {
      rejected.push({ gift_name: name, reason: `Exceeds max budget (${currency} ${budgetMax}).` });
      continue;
    }
    if (UNSAFE_OR_RESTRICTED_PATTERNS.some((re) => re.test(combined))) {
      rejected.push({ gift_name: name, reason: 'Flagged as unsafe or restricted item.' });
      continue;
    }
    if (UNVERIFIED_CLAIM_PATTERNS.some((re) => re.test(combined))) {
      rejected.push({ gift_name: name, reason: 'Contains unverified stock or price claims.' });
      continue;
    }
    if (avoids.some((a) => combined.toLowerCase().includes(a))) {
      rejected.push({ gift_name: name, reason: 'Conflicts with recipient avoid categories.' });
      continue;
    }
    if (approved.some((kept) => areGiftNamesSimilar(kept.gift_name, name))) {
      rejected.push({ gift_name: name, reason: 'Duplicate or overly similar candidate.' });
      continue;
    }
    approved.push({
      gift_name: name,
      description: String(c.description || '').trim(),
      estimated_min_price: Math.round(min * 100) / 100,
      estimated_max_price: Math.round(max * 100) / 100,
      currency,
      interest_match: String(c.interest_match || '').trim(),
      reason: String(c.reason || '').trim(),
      personalization_tip: String(c.personalization_tip || '').trim(),
    });
  }
  return { approved, rejected, budgetCompliant: approved.length >= 3 };
}

async function runGiftGeniePipeline({
  eventCode,
  budgetMax,
  currency,
  recipientSignals,
  additionalInstructions = '',
}) {
  const numericBudget = Number(budgetMax);
  if (!Number.isFinite(numericBudget) || numericBudget <= 0) {
    throw new ApiError('MISSING_EVENT_BUDGET', 'Exchange does not have a valid max budget.', 422);
  }
  const hasSignals =
    (recipientSignals.wishlist || []).length > 0 ||
    (recipientSignals.interests || []).length > 0 ||
    (recipientSignals.hobbies || []).length > 0 ||
    (recipientSignals.giftPreferences || []).length > 0 ||
    Boolean(String(recipientSignals.shippingNote || '').trim());
  if (!hasSignals) {
    throw new ApiError(
      'MISSING_WISHLIST',
      'Your assigned recipient has not added wishlist items or gift preferences yet.',
      422,
    );
  }

  let modelCallsUsed = 0;
  let retryCount = 0;
  const stagesCompleted = [];

  // Stage 1: Recipient Intelligence
  const p1 = parseAgentJson(
    await invokeGroqChat({
      systemPrompt:
        'You are Agent 1 (Recipient Intelligence). Analyze recipient signals and return ONLY JSON: {"recipient_summary":"string","primary_interests":["string"],"secondary_interests":["string"],"preferred_gift_categories":["string"],"avoid_categories":["string"],"gift_personality":"string"}.',
      userPrompt: JSON.stringify({
        wishlist: recipientSignals.wishlist || [],
        shipping_note: recipientSignals.shippingNote || '',
        event_budget_max: numericBudget,
        currency,
        participant_instructions: additionalInstructions,
      }),
      temperature: 0.2,
      maxTokens: 550,
    }),
  );
  modelCallsUsed += 1;
  if (!p1.ok || !p1.data?.recipient_summary) {
    throw new ApiError('MALFORMED_MODEL_OUTPUT', 'Agent 1 returned invalid JSON.', 502);
  }
  const profile = p1.data;
  stagesCompleted.push('recipient_intelligence');

  // Stage 2 + 3 with 1 controlled retry if <3 approved candidates
  const runCurateAndAudit = async (auditorFeedback = null) => {
    const p2 = parseAgentJson(
      await invokeGroqChat({
        systemPrompt:
          'You are Agent 2 (Creative Gift Curator). Return ONLY JSON {"candidates":[6 distinct objects with gift_name, description, estimated_min_price, estimated_max_price, currency, interest_match, reason, personalization_tip]}. All max prices MUST be numbers <= event_budget_max. No live stock/price claims.',
        userPrompt: JSON.stringify({
          recipient_profile: profile,
          event_budget_max: numericBudget,
          currency,
          participant_instructions: additionalInstructions,
          auditor_feedback: auditorFeedback,
        }),
        temperature: 0.45,
        maxTokens: 2048,
      }),
    );
    modelCallsUsed += 1;
    const rawCandidates = p2.ok && Array.isArray(p2.data?.candidates) ? p2.data.candidates : [];
    if (rawCandidates.length < 3) {
      throw new ApiError('MALFORMED_MODEL_OUTPUT', 'Agent 2 returned too few candidates.', 502);
    }

    const p3 = parseAgentJson(
      await invokeGroqChat({
        systemPrompt:
          'You are Agent 3 (Budget & Safety Auditor). Reject over-budget, unsafe, duplicate, or off-preference ideas. Return ONLY JSON: {"approved_candidates":[...],"rejected_candidates":[{"gift_name":"string","reason":"string"}],"budget_compliant":true,"audit_summary":"string"}.',
        userPrompt: JSON.stringify({
          recipient_profile: profile,
          candidates: rawCandidates,
          event_budget_max: numericBudget,
          currency,
        }),
        temperature: 0.1,
        maxTokens: 2048,
      }),
    );
    modelCallsUsed += 1;
    const aiApprovedNames = new Set(
      (p3.ok && Array.isArray(p3.data?.approved_candidates) ? p3.data.approved_candidates : [])
        .map((c) => String(c?.gift_name || '').trim().toLowerCase())
        .filter(Boolean),
    );
    const filtered = aiApprovedNames.size
      ? rawCandidates.filter((c) => aiApprovedNames.has(String(c?.gift_name || '').trim().toLowerCase()))
      : rawCandidates;
    const checked = deterministicAudit(filtered, profile.avoid_categories, numericBudget, currency);
    return {
      approved: checked.approved,
      rejected: [
        ...(p3.ok && Array.isArray(p3.data?.rejected_candidates) ? p3.data.rejected_candidates : []),
        ...checked.rejected,
      ],
      summary: String(p3.data?.audit_summary || `${checked.approved.length} candidates passed checks.`),
    };
  };

  let audit = await runCurateAndAudit(null);
  stagesCompleted.push('creative_curator');

  if (audit.approved.length < 3) {
    retryCount = 1;
    audit = await runCurateAndAudit({
      reason: 'Fewer than 3 approved candidates passed budget and safety checks.',
      rejected_candidates: audit.rejected,
    });
  }
  stagesCompleted.push('budget_safety_auditor');

  if (audit.approved.length < 3) {
    throw new ApiError(
      'INSUFFICIENT_RECOMMENDATIONS',
      'Unable to find three budget-compliant, suitable gift recommendations.',
      422,
    );
  }

  // Stage 4: Santa Recommendation Agent (exact 3 picks)
  const p4 = parseAgentJson(
    await invokeGroqChat({
      systemPrompt:
        'You are Agent 4 (Santa Recommendation Agent). Select EXACTLY 3 distinct gifts ONLY from approved_candidates. Return ONLY JSON: {"recommendations":[{"gift_name":"string","description":"string","estimated_min_price":0,"estimated_max_price":0,"currency":"USD","why_it_matches":"string","interest_connection":"string","personalization_tip":"string"}],"overall_message":"string","budget_compliant":true}.',
      userPrompt: JSON.stringify({
        approved_candidates: audit.approved,
        recipient_profile: profile,
        event_budget_max: numericBudget,
        currency,
        audit_summary: audit.summary,
      }),
      temperature: 0.35,
      maxTokens: 1800,
    }),
  );
  modelCallsUsed += 1;
  const recs = p4.ok && Array.isArray(p4.data?.recommendations) ? p4.data.recommendations.slice(0, 3) : [];
  if (recs.length !== 3) {
    throw new ApiError('MALFORMED_MODEL_OUTPUT', 'Agent 4 did not return 3 recommendations.', 502);
  }
  stagesCompleted.push('santa_recommendation');

  return {
    requestId: crypto.randomUUID(),
    eventCode,
    budgetMax: numericBudget,
    currency,
    stagesCompleted,
    retryCount,
    modelCallsUsed,
    recipientSummary: String(profile.recipient_summary || ''),
    auditSummary: audit.summary,
    rejectedCount: audit.rejected.length,
    recommendations: recs.map((r) => ({
      gift_name: String(r.gift_name || ''),
      description: String(r.description || ''),
      estimated_min_price: Number(r.estimated_min_price || 0),
      estimated_max_price: Number(r.estimated_max_price || 0),
      currency,
      why_it_matches: String(r.why_it_matches || ''),
      interest_connection: String(r.interest_connection || ''),
      personalization_tip: String(r.personalization_tip || ''),
    })),
    overallMessage: String(p4.data?.overall_message || 'Happy Holidays from Gift Genie!'),
    budgetCompliant: true,
    source: 'groq-langgraph-multi-agent',
  };
}

// ============================================================================
// DynamoDB Repository (Table: SecretSantaGroups, Partition Key: groupId)
// ============================================================================

function mapDynamoError(err) {
  if (err instanceof ApiError) return err;
  const name = err?.name || '';
  if (name === 'ConditionalCheckFailedException') {
    return new ApiError('CONFLICT', 'The exchange was updated by another request. Please retry.', 409);
  }
  if (
    name === 'ProvisionedThroughputExceededException' ||
    name === 'ThrottlingException' ||
    name === 'RequestLimitExceeded'
  ) {
    return new ApiError('DB_THROTTLED', 'Database is temporarily busy. Please try again.', 503);
  }
  if (name === 'ResourceNotFoundException') {
    return new ApiError('DB_NOT_CONFIGURED', `DynamoDB table ${TABLE_NAME} not found.`, 503);
  }
  if (name === 'AccessDeniedException') {
    return new ApiError(
      'DB_ACCESS_DENIED',
      'Lambda execution role lacks DynamoDB permissions for SecretSantaGroups.',
      500,
    );
  }
  return new ApiError('DB_UNAVAILABLE', 'Storage service is temporarily unavailable.', 503);
}

function createDynamoRepository({ tableName = TABLE_NAME } = {}) {
  const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ maxAttempts: 3 }), {
    marshallOptions: { removeUndefinedValues: true, convertEmptyValues: false },
  });

  return {
    tableName,
    partitionKey: 'groupId',

    async getGroup(groupId) {
      try {
        const res = await ddb.send(
          new GetCommand({
            TableName: tableName,
            Key: { groupId },
            ConsistentRead: true,
          }),
        );
        return res.Item ?? null;
      } catch (err) {
        throw mapDynamoError(err);
      }
    },

    async createGroup(group) {
      const now = new Date().toISOString();
      const groupId = group.groupId || group.code;
      const item = stripUndefined({
        ...group,
        groupId,
        code: groupId,
        version: 1,
        createdAt: group.createdAt || now,
        updatedAt: now,
      });
      try {
        await ddb.send(
          new PutCommand({
            TableName: tableName,
            Item: item,
            ConditionExpression: 'attribute_not_exists(groupId)',
          }),
        );
        return item;
      } catch (err) {
        if (err?.name === 'ConditionalCheckFailedException') {
          throw new ApiError('GROUP_EXISTS', `Group code ${groupId} already exists.`, 409);
        }
        throw mapDynamoError(err);
      }
    },

    async updateGroup(group, expectedVersion) {
      const now = new Date().toISOString();
      const groupId = group.groupId || group.code;
      const nextVersion = (Number.isInteger(expectedVersion) ? expectedVersion : (group.version ?? 1)) + 1;
      const item = stripUndefined({
        ...group,
        groupId,
        code: groupId,
        version: nextVersion,
        updatedAt: now,
      });
      const params = { TableName: tableName, Item: item };
      if (Number.isInteger(expectedVersion)) {
        params.ConditionExpression = 'attribute_exists(groupId) AND #v = :expectedVersion';
        params.ExpressionAttributeNames = { '#v': 'version' };
        params.ExpressionAttributeValues = { ':expectedVersion': expectedVersion };
      } else {
        params.ConditionExpression = 'attribute_exists(groupId) AND attribute_not_exists(#v)';
        params.ExpressionAttributeNames = { '#v': 'version' };
      }
      try {
        await ddb.send(new PutCommand(params));
        return item;
      } catch (err) {
        throw mapDynamoError(err);
      }
    },

    async listGroupsForAnalytics({ maxPages = 25, pageSize = 100 } = {}) {
      const groups = [];
      let lastKey;
      let pages = 0;
      try {
        do {
          const res = await ddb.send(
            new ScanCommand({
              TableName: tableName,
              Limit: pageSize,
              ProjectionExpression: 'groupId, code, #n, #s, participants, drawnAt',
              ExpressionAttributeNames: { '#n': 'name', '#s': 'status' },
              ExclusiveStartKey: lastKey,
            }),
          );
          if (Array.isArray(res.Items)) groups.push(...res.Items);
          lastKey = res.LastEvaluatedKey;
          pages += 1;
        } while (lastKey && pages < maxPages);
        return groups;
      } catch (err) {
        throw mapDynamoError(err);
      }
    },
  };
}

// ============================================================================
// HTTP Response & Handler Factory
// ============================================================================

function parseJsonBody(event) {
  if (!event?.body) return { ok: true, data: {} };
  const raw = event.isBase64Encoded
    ? Buffer.from(event.body, 'base64').toString('utf8')
    : String(event.body);
  if (Buffer.byteLength(raw, 'utf8') > LIMITS.MAX_BODY_BYTES) {
    return { ok: false, statusCode: 413, code: 'PAYLOAD_TOO_LARGE', error: 'Request payload too large.' };
  }
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, statusCode: 400, code: 'INVALID_BODY', error: 'Request body must be a JSON object.' };
    }
    return { ok: true, data: parsed };
  } catch {
    return { ok: false, statusCode: 400, code: 'INVALID_JSON', error: 'Invalid JSON request body.' };
  }
}

function buildRevealView(group, participant) {
  const isActive = participant.status !== 'dropped';
  const assignment =
    isActive && group.status === 'drawn'
      ? (group.assignments || []).find((a) => a.giverId === participant.id)
      : null;
  const recipient = assignment
    ? (group.participants || []).find((p) => p.id === assignment.recipientId && p.status !== 'dropped')
    : null;
  return {
    group: {
      code: group.code || group.groupId,
      name: group.name,
      budgetMin: group.budgetMin,
      budgetMax: group.budgetMax,
      currency: group.currency,
      exchangeDate: group.exchangeDate,
      status: group.status,
    },
    me: {
      id: participant.id,
      name: participant.name,
      city: participant.city,
      status: participant.status,
      revealedAt: participant.revealedAt,
      giftStatus: participant.giftStatus,
      shippingNote: participant.shippingNote || '',
      wishlist: participant.wishlist || [],
      matchUpdatedByDropout: Boolean(assignment?.repairedFromDropout),
      matchUpdatedAt: assignment?.updatedAt,
    },
    recipient: recipient
      ? {
          name: recipient.name,
          city: recipient.city,
          shippingNote: recipient.shippingNote || '',
          wishlist: recipient.wishlist || [],
        }
      : null,
  };
}

function makeStoredParticipant(validated, token) {
  return {
    id: validated.id,
    name: validated.name,
    city: validated.city,
    ...(validated.emailHash ? { emailHash: validated.emailHash } : {}),
    tokenHash: hashSecret(token.toUpperCase()),
    status: 'active',
    giftStatus: 'pending',
    shippingNote: validated.shippingNote || '',
    wishlist: validated.wishlist || [],
    joinedAt: new Date().toISOString(),
  };
}

function buildIssuedTokenEntry(code, participant, token) {
  return {
    participantId: participant.id,
    name: participant.name,
    city: participant.city,
    token,
    revealPath: `/reveal?code=${encodeURIComponent(code)}&token=${encodeURIComponent(token)}`,
  };
}

export function createHandler({
  repo = createDynamoRepository(),
  rateLimiter = createRateLimiter(),
  allowedOrigin = DEFAULT_CORS_ORIGIN,
  giftGenieFn = runGiftGeniePipeline,
} = {}) {
  const json = (statusCode, body, { cacheControl = 'no-store', extraHeaders = {} } = {}) => ({
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': allowedOrigin,
      'Access-Control-Allow-Headers': 'Content-Type,Authorization,x-organizer-key,x-participant-token',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
      'Access-Control-Max-Age': '600',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer',
      'Cache-Control': cacheControl,
      ...extraHeaders,
    },
    body: JSON.stringify(body),
  });

  const tooMany = (retryAfterSec, message = 'Too many requests. Please wait before trying again.') =>
    json(
      429,
      { error: message, code: 'RATE_LIMITED' },
      { extraHeaders: { 'Retry-After': String(Math.max(1, retryAfterSec || 60)) } },
    );

  const verifyOrganizer = (group, event) =>
    verifyHashedOrLegacySecret(
      getHeader(event.headers, 'x-organizer-key'),
      group.organizerKeyHash,
      group.organizerKey,
    );

  const findParticipantByToken = (group, rawToken) => {
    const normalized = String(rawToken || '').trim().toUpperCase();
    if (!normalized || !Array.isArray(group.participants)) return -1;
    return group.participants.findIndex((p) =>
      verifyHashedOrLegacySecret(normalized, p.tokenHash, p.token ? String(p.token).toUpperCase() : ''),
    );
  };

  return async function handler(event) {
    const method = String(event?.requestContext?.http?.method || event?.httpMethod || 'GET').toUpperCase();
    const rawPath = event?.rawPath || event?.path || '/';
    const path = rawPath.length > 1 ? rawPath.replace(/\/+$/, '') : rawPath;
    const clientIpHash = getClientFingerprint(event);

    // CORS preflight
    if (method === 'OPTIONS') {
      return json(204, {});
    }

    try {
      // GET /health
      if (method === 'GET' && path === '/health') {
        return json(200, {
          ok: true,
          service: 'secret-santa-sorted',
          runtime: process.env.AWS_LAMBDA_FUNCTION_NAME ? 'aws-lambda' : 'node',
          table: repo.tableName,
          partitionKey: 'groupId',
        });
      }

      // GET /analytics/india-cities
      if (method === 'GET' && path === '/analytics/india-cities') {
        const limit = rateLimiter.check(`analytics:${clientIpHash}`, RATE_RULES.analytics);
        if (!limit.allowed) return tooMany(limit.retryAfterSec);
        const groups = await repo.listGroupsForAnalytics();
        return json(
          200,
          { source: 'aws-dynamodb-aggregated', ...aggregateIndiaCityStats(groups) },
          { cacheControl: 'public, max-age=30' },
        );
      }

      const parsedBody = parseJsonBody(event);
      if (!parsedBody.ok) {
        return json(parsedBody.statusCode, { error: parsedBody.error, code: parsedBody.code });
      }
      const body = parsedBody.data;

      // POST /groups -> create exchange group
      if (method === 'POST' && path === '/groups') {
        const limit = rateLimiter.check(`createGroup:${clientIpHash}`, RATE_RULES.createGroup);
        if (!limit.allowed) return tooMany(limit.retryAfterSec);

        let code = body.code ? normalizeCode(body.code) : '';
        if (code && !isValidGroupCode(code)) {
          return json(400, {
            error: 'Group code must be 3-32 characters (letters, numbers, hyphens).',
            code: 'INVALID_GROUP_CODE',
          });
        }
        if (!code) {
          code = `SANTA-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
        }

        const groupName = cleanText(body.name || 'Holiday Exchange', LIMITS.MAX_NAME_LENGTH);
        if (!groupName) {
          return json(400, { error: 'Exchange name is required.', code: 'INVALID_NAME' });
        }

        const budgetCheck = validateBudget(body.budgetMin ?? 25, body.budgetMax ?? 50);
        if (!budgetCheck.ok) {
          return json(400, { error: budgetCheck.error, code: 'INVALID_BUDGET' });
        }

        const currencyCheck = validateCurrency(body.currency ?? 'USD');
        if (!currencyCheck.ok) {
          return json(400, { error: currencyCheck.error, code: 'INVALID_CURRENCY' });
        }

        const exchangeDate = cleanText(body.exchangeDate || '2026-12-24', 10);
        if (!isValidDate(exchangeDate)) {
          return json(400, {
            error: 'Exchange date must be a valid YYYY-MM-DD date.',
            code: 'INVALID_DATE',
          });
        }

        const rawParticipants = Array.isArray(body.participants) ? body.participants : [];
        if (rawParticipants.length > LIMITS.MAX_PARTICIPANTS) {
          return json(400, {
            error: `Cannot exceed ${LIMITS.MAX_PARTICIPANTS} participants per group.`,
            code: 'TOO_MANY_PARTICIPANTS',
          });
        }

        const participants = [];
        const issuedTokens = [];
        const seenIds = new Set();
        const seenEmails = new Set();

        for (const rawP of rawParticipants) {
          const check = validateNewParticipant(rawP);
          if (!check.ok) return json(400, { error: check.error, code: 'INVALID_PARTICIPANT' });
          if (seenIds.has(check.participant.id)) {
            return json(400, { error: 'Duplicate participant ID.', code: 'DUPLICATE_PARTICIPANT' });
          }
          if (check.participant.emailHash) {
            if (seenEmails.has(check.participant.emailHash)) {
              return json(409, {
                error: 'Duplicate participant email address in group.',
                code: 'DUPLICATE_EMAIL',
              });
            }
            seenEmails.add(check.participant.emailHash);
          }
          seenIds.add(check.participant.id);
          const token = generateParticipantToken(check.participant.name);
          const stored = makeStoredParticipant(check.participant, token);
          participants.push(stored);
          issuedTokens.push(buildIssuedTokenEntry(code, stored, token));
        }

        const exclusionsCheck = validateExclusionsList(
          Array.isArray(body.exclusions) ? body.exclusions : [],
          seenIds,
        );
        if (!exclusionsCheck.ok) {
          return json(400, { error: exclusionsCheck.error, code: 'INVALID_EXCLUSION' });
        }

        const organizerKey = generateOrganizerKey();
        const saved = await repo.createGroup({
          groupId: code,
          code,
          organizerKeyHash: hashSecret(organizerKey),
          name: groupName,
          budgetMin: budgetCheck.budgetMin,
          budgetMax: budgetCheck.budgetMax,
          currency: currencyCheck.currency,
          exchangeDate,
          allowSelfJoin: body.allowSelfJoin !== false,
          status: 'setup',
          participants,
          exclusions: exclusionsCheck.exclusions,
          assignments: [],
          repairLogs: [],
        });

        return json(201, {
          organizerKey,
          group: sanitizeGroupForOrganizer(saved),
          issuedTokens,
        });
      }

      // Match /groups/:code...
      const groupMatch = path.match(/^\/groups\/([^/]+)(?:\/(.*))?$/);
      if (groupMatch) {
        const code = normalizeCode(decodeURIComponent(groupMatch[1]));
        const subPath = groupMatch[2] || '';
        if (!isValidGroupCode(code)) {
          return json(400, { error: 'Invalid group code format.', code: 'INVALID_GROUP_CODE' });
        }

        // GET /groups/:code/public
        if (method === 'GET' && subPath === 'public') {
          const group = await repo.getGroup(code);
          if (!group) return json(404, { error: `Group ${code} not found.`, code: 'GROUP_NOT_FOUND' });
          return json(200, { group: sanitizeGroupPublic(group) });
        }

        // POST /groups/:code/join
        if (method === 'POST' && subPath === 'join') {
          const limit = rateLimiter.check(`join:${clientIpHash}:${code}`, RATE_RULES.joinGroup);
          if (!limit.allowed) return tooMany(limit.retryAfterSec);

          const group = await repo.getGroup(code);
          if (!group) return json(404, { error: `Group ${code} not found.`, code: 'GROUP_NOT_FOUND' });
          if (group.status !== 'setup') {
            return json(409, {
              error: 'This exchange has already been matched and is closed to new participants.',
              code: 'EXCHANGE_LOCKED',
            });
          }
          if (group.allowSelfJoin === false) {
            return json(403, {
              error: 'Self-joining is disabled for this exchange. Ask the organizer to add you.',
              code: 'JOIN_DISABLED',
            });
          }
          if ((group.participants || []).length >= LIMITS.MAX_PARTICIPANTS) {
            return json(409, { error: 'Exchange has reached maximum participants.', code: 'GROUP_FULL' });
          }

          const check = validateNewParticipant(body);
          if (!check.ok) return json(400, { error: check.error, code: 'INVALID_PARTICIPANT' });
          if (
            check.participant.emailHash &&
            (group.participants || []).some((p) => p.emailHash === check.participant.emailHash)
          ) {
            return json(409, {
              error: 'Someone with this email has already joined this exchange.',
              code: 'DUPLICATE_EMAIL',
            });
          }

          const token = generateParticipantToken(check.participant.name);
          const stored = makeStoredParticipant(check.participant, token);
          const saved = await repo.updateGroup(
            { ...group, participants: [...(group.participants || []), stored] },
            group.version,
          );
          return json(201, {
            group: sanitizeGroupPublic(saved),
            participant: { id: stored.id, name: stored.name, city: stored.city, status: stored.status },
            token,
            revealPath: `/reveal?code=${encodeURIComponent(code)}&token=${encodeURIComponent(token)}`,
          });
        }

        // Organizer-authenticated endpoints
        const authRate = rateLimiter.check(`org:${clientIpHash}`, RATE_RULES.organizerAuth);
        if (!authRate.allowed) return tooMany(authRate.retryAfterSec);

        const group = await repo.getGroup(code);
        if (!group) return json(404, { error: `Group ${code} not found.`, code: 'GROUP_NOT_FOUND' });

        if (!verifyOrganizer(group, event)) {
          const failRate = rateLimiter.check(`orgFail:${clientIpHash}:${code}`, RATE_RULES.organizerAuthFail);
          if (!failRate.allowed) {
            return tooMany(failRate.retryAfterSec, 'Too many invalid organizer key attempts.');
          }
          return json(403, { error: 'Invalid or missing organizer key.', code: 'FORBIDDEN' });
        }

        // GET /groups/:code
        if (method === 'GET' && subPath === '') {
          return json(200, { group: sanitizeGroupForOrganizer(group) });
        }

        // GET /groups/:code/feasibility
        if (method === 'GET' && subPath === 'feasibility') {
          return json(200, analyzeFeasibility(group.participants, group.exclusions));
        }

        // PUT /groups/:code
        if (method === 'PUT' && subPath === '') {
          const isDrawn = group.status === 'drawn';
          const next = { ...group };

          if (body.name !== undefined) {
            const name = cleanText(body.name, LIMITS.MAX_NAME_LENGTH);
            if (!name) return json(400, { error: 'Exchange name cannot be empty.', code: 'INVALID_NAME' });
            next.name = name;
          }
          if (body.exchangeDate !== undefined) {
            const date = cleanText(body.exchangeDate, 10);
            if (!isValidDate(date)) {
              return json(400, { error: 'Exchange date must be a valid YYYY-MM-DD date.', code: 'INVALID_DATE' });
            }
            next.exchangeDate = date;
          }
          if (body.allowSelfJoin !== undefined) {
            next.allowSelfJoin = Boolean(body.allowSelfJoin);
          }

          if (body.budgetMin !== undefined || body.budgetMax !== undefined || body.currency !== undefined) {
            const changed =
              (body.budgetMin !== undefined && Number(body.budgetMin) !== group.budgetMin) ||
              (body.budgetMax !== undefined && Number(body.budgetMax) !== group.budgetMax) ||
              (body.currency !== undefined && String(body.currency).trim().toUpperCase() !== group.currency);
            if (isDrawn && changed) {
              return json(409, {
                error: 'Budget and currency are locked after matching is completed.',
                code: 'EXCHANGE_LOCKED',
              });
            }
            const budgetCheck = validateBudget(body.budgetMin ?? group.budgetMin, body.budgetMax ?? group.budgetMax);
            if (!budgetCheck.ok) return json(400, { error: budgetCheck.error, code: 'INVALID_BUDGET' });
            const currencyCheck = validateCurrency(body.currency ?? group.currency);
            if (!currencyCheck.ok) return json(400, { error: currencyCheck.error, code: 'INVALID_CURRENCY' });
            next.budgetMin = budgetCheck.budgetMin;
            next.budgetMax = budgetCheck.budgetMax;
            next.currency = currencyCheck.currency;
          }

          const issuedTokens = [];
          if (Array.isArray(body.participants)) {
            if (isDrawn) {
              const existingIds = new Set((group.participants || []).map((p) => p.id));
              const incomingIds = new Set(body.participants.map((p) => p?.id).filter(Boolean));
              const sameRoster =
                body.participants.length === (group.participants || []).length &&
                incomingIds.size === existingIds.size &&
                [...existingIds].every((id) => incomingIds.has(id));
              if (!sameRoster) {
                return json(409, {
                  error: 'Participants cannot be added or removed after matching. Use dropout repair.',
                  code: 'EXCHANGE_LOCKED',
                });
              }
              const byId = new Map((group.participants || []).map((p) => [p.id, p]));
              next.participants = body.participants.map((incoming) => {
                const prev = byId.get(incoming.id);
                return {
                  ...prev,
                  name: cleanText(incoming.name || prev.name, LIMITS.MAX_NAME_LENGTH) || prev.name,
                  city: incoming.city !== undefined ? cleanText(incoming.city, LIMITS.MAX_CITY_LENGTH) : prev.city,
                };
              });
            } else {
              if (body.participants.length > LIMITS.MAX_PARTICIPANTS) {
                return json(400, { error: `Cannot exceed ${LIMITS.MAX_PARTICIPANTS} participants.`, code: 'TOO_MANY_PARTICIPANTS' });
              }
              const existingById = new Map((group.participants || []).map((p) => [p.id, p]));
              const nextParticipants = [];
              const seenIds = new Set();
              for (const p of body.participants) {
                if (!p || typeof p !== 'object' || Array.isArray(p)) {
                  return json(400, { error: 'Each participant must be an object.', code: 'INVALID_PARTICIPANT' });
                }
                const prev = p.id ? existingById.get(p.id) : null;
                if (prev) {
                  if (seenIds.has(prev.id)) {
                    return json(400, { error: 'Duplicate participant ID.', code: 'DUPLICATE_PARTICIPANT' });
                  }
                  seenIds.add(prev.id);
                  nextParticipants.push({
                    ...prev,
                    name: cleanText(p.name || prev.name, LIMITS.MAX_NAME_LENGTH) || prev.name,
                    city: p.city !== undefined ? cleanText(p.city, LIMITS.MAX_CITY_LENGTH) : prev.city,
                  });
                } else {
                  const check = validateNewParticipant(p);
                  if (!check.ok) return json(400, { error: check.error, code: 'INVALID_PARTICIPANT' });
                  if (seenIds.has(check.participant.id)) {
                    return json(400, { error: 'Duplicate participant ID.', code: 'DUPLICATE_PARTICIPANT' });
                  }
                  seenIds.add(check.participant.id);
                  const token = generateParticipantToken(check.participant.name);
                  const stored = makeStoredParticipant(check.participant, token);
                  nextParticipants.push(stored);
                  issuedTokens.push(buildIssuedTokenEntry(code, stored, token));
                }
              }
              next.participants = nextParticipants;
              if (!Array.isArray(body.exclusions)) {
                next.exclusions = (group.exclusions || []).filter(
                  (ex) => seenIds.has(ex.fromId) && seenIds.has(ex.toId),
                );
              }
            }
          }

          if (Array.isArray(body.exclusions)) {
            if (isDrawn) {
              const prevSig = JSON.stringify(
                (group.exclusions || []).map((e) => [e.fromId, e.toId, Boolean(e.bidirectional)]).sort(),
              );
              const nextSig = JSON.stringify(
                body.exclusions.map((e) => [e?.fromId, e?.toId, Boolean(e?.bidirectional)]).sort(),
              );
              if (prevSig !== nextSig) {
                return json(409, {
                  error: 'Exclusion rules are locked after matching is completed.',
                  code: 'EXCHANGE_LOCKED',
                });
              }
            } else {
              const exCheck = validateExclusionsList(
                body.exclusions,
                new Set((next.participants || []).map((p) => p.id)),
              );
              if (!exCheck.ok) return json(400, { error: exCheck.error, code: 'INVALID_EXCLUSION' });
              next.exclusions = exCheck.exclusions;
            }
          }

          const saved = await repo.updateGroup(next, group.version);
          return json(200, {
            group: sanitizeGroupForOrganizer(saved),
            ...(issuedTokens.length > 0 ? { issuedTokens } : {}),
          });
        }

        // POST /groups/:code/participants
        if (method === 'POST' && subPath === 'participants') {
          if (group.status === 'drawn') {
            return json(409, { error: 'Cannot add participants after matching.', code: 'EXCHANGE_LOCKED' });
          }
          if ((group.participants || []).length >= LIMITS.MAX_PARTICIPANTS) {
            return json(409, { error: `Cannot exceed ${LIMITS.MAX_PARTICIPANTS} participants.`, code: 'GROUP_FULL' });
          }
          const check = validateNewParticipant(body);
          if (!check.ok) return json(400, { error: check.error, code: 'INVALID_PARTICIPANT' });
          if (
            check.participant.emailHash &&
            (group.participants || []).some((p) => p.emailHash === check.participant.emailHash)
          ) {
            return json(409, { error: 'A participant with that email already exists.', code: 'DUPLICATE_EMAIL' });
          }
          const token = generateParticipantToken(check.participant.name);
          const stored = makeStoredParticipant(check.participant, token);
          const saved = await repo.updateGroup(
            { ...group, participants: [...(group.participants || []), stored] },
            group.version,
          );
          return json(201, {
            group: sanitizeGroupForOrganizer(saved),
            participant: { id: stored.id, name: stored.name, city: stored.city, status: stored.status },
            issuedToken: buildIssuedTokenEntry(code, stored, token),
          });
        }

        // PATCH / DELETE /groups/:code/participants/:id
        const participantItemMatch = subPath.match(/^participants\/([^/]+)$/);
        if (participantItemMatch) {
          const participantId = decodeURIComponent(participantItemMatch[1]);
          const idx = (group.participants || []).findIndex((p) => p.id === participantId);
          if (idx === -1) return json(404, { error: 'Participant not found.', code: 'PARTICIPANT_NOT_FOUND' });

          if (method === 'PATCH') {
            const target = group.participants[idx];
            const nextName =
              body.name !== undefined ? cleanText(body.name, LIMITS.MAX_NAME_LENGTH) : target.name;
            if (!nextName) return json(400, { error: 'Participant name cannot be empty.', code: 'INVALID_NAME' });
            const nextCity =
              body.city !== undefined ? cleanText(body.city, LIMITS.MAX_CITY_LENGTH) : target.city;
            const updated = [...group.participants];
            updated[idx] = { ...target, name: nextName, city: nextCity };
            const saved = await repo.updateGroup({ ...group, participants: updated }, group.version);
            return json(200, { group: sanitizeGroupForOrganizer(saved) });
          }

          if (method === 'DELETE') {
            if (group.status === 'drawn') {
              return json(409, {
                error: 'Cannot delete participants after matching. Use dropout repair instead.',
                code: 'EXCHANGE_LOCKED',
              });
            }
            const saved = await repo.updateGroup(
              {
                ...group,
                participants: group.participants.filter((p) => p.id !== participantId),
                exclusions: (group.exclusions || []).filter(
                  (ex) => ex.fromId !== participantId && ex.toId !== participantId,
                ),
              },
              group.version,
            );
            return json(200, { group: sanitizeGroupForOrganizer(saved) });
          }
        }

        // POST /groups/:code/draw
        if (method === 'POST' && subPath === 'draw') {
          if (group.status === 'drawn' && body.forceRedraw !== true) {
            return json(409, {
              error: 'Matching draw has already been executed. Pass forceRedraw: true to explicitly re-run.',
              code: 'ALREADY_DRAWN',
            });
          }
          const result = generateValidDraw(group.participants, group.exclusions);
          if (!result.ok) return json(422, { error: result.reason, code: 'INFEASIBLE_DRAW' });
          const saved = await repo.updateGroup(
            {
              ...group,
              status: 'drawn',
              drawnAt: new Date().toISOString(),
              assignments: result.assignments,
              participants: (group.participants || []).map((p) => ({
                ...p,
                revealedAt: undefined,
                giftStatus: 'pending',
              })),
              repairLogs: [],
            },
            group.version,
          );
          return json(200, { group: sanitizeGroupForOrganizer(saved) });
        }

        // POST /groups/:code/participants/:id/dropout
        const dropoutMatch = subPath.match(/^participants\/([^/]+)\/dropout$/);
        if (method === 'POST' && dropoutMatch) {
          const participantId = decodeURIComponent(dropoutMatch[1]);
          if (group.status !== 'drawn') {
            return json(400, { error: 'Cannot run dropout repair before draw is executed.', code: 'DRAW_NOT_READY' });
          }
          const repaired = repairDrawAfterDropout(
            group.participants,
            group.exclusions,
            group.assignments,
            participantId,
          );
          if (!repaired.ok) return json(422, { error: repaired.reason, code: 'REPAIR_FAILED' });
          const saved = await repo.updateGroup(
            {
              ...group,
              participants: group.participants.map((p) =>
                p.id === participantId ? { ...p, status: 'dropped' } : p,
              ),
              assignments: repaired.assignments,
              repairLogs: [repaired.repairLog, ...(group.repairLogs || [])].slice(0, 50),
            },
            group.version,
          );
          return json(200, {
            group: sanitizeGroupForOrganizer(saved),
            repairLog: repaired.repairLog,
          });
        }
      }

      // Participant Reveal, Wishlist & Gift Status endpoints
      if (path === '/reveal' || path === '/reveal/wishlist' || path === '/reveal/gift-status') {
        const revealRate = rateLimiter.check(`reveal:${clientIpHash}`, RATE_RULES.reveal);
        if (!revealRate.allowed) return tooMany(revealRate.retryAfterSec);

        const code = normalizeCode(body.code);
        const token = (
          getHeader(event.headers, 'x-participant-token') ||
          extractBearerToken(event.headers) ||
          String(body.token || '')
        )
          .trim()
          .toUpperCase();

        if (!code || !token || !isValidGroupCode(code)) {
          return json(400, {
            error: 'Both valid Group Code and Secret Token are required.',
            code: 'INVALID_CREDENTIALS',
          });
        }

        const group = await repo.getGroup(code);
        if (!group) return json(404, { error: `Group ${code} not found.`, code: 'GROUP_NOT_FOUND' });

        const idx = findParticipantByToken(group, token);
        if (idx === -1) {
          const failRate = rateLimiter.check(`revealFail:${clientIpHash}:${code}`, RATE_RULES.revealFail);
          if (!failRate.allowed) return tooMany(failRate.retryAfterSec, 'Too many invalid token attempts.');
          return json(403, { error: 'Invalid Secret Token for this group.', code: 'FORBIDDEN' });
        }

        const participant = group.participants[idx];
        if (participant.status === 'dropped') {
          return json(403, {
            error: 'This participant has dropped out of the exchange.',
            code: 'PARTICIPANT_DROPPED',
          });
        }

        if (method === 'POST' && path === '/reveal') {
          if (body.markRevealed && group.status === 'drawn' && !participant.revealedAt) {
            const updated = [...group.participants];
            updated[idx] = { ...participant, revealedAt: new Date().toISOString() };
            const saved = await repo.updateGroup({ ...group, participants: updated }, group.version);
            return json(200, buildRevealView(saved, saved.participants[idx]));
          }
          return json(200, buildRevealView(group, participant));
        }

        if (method === 'PUT' && path === '/reveal/wishlist') {
          let nextWishlist = participant.wishlist || [];
          if (body.wishlist !== undefined) {
            const wlCheck = validateWishlistItems(body.wishlist);
            if (!wlCheck.ok) return json(400, { error: wlCheck.error, code: 'INVALID_WISHLIST' });
            nextWishlist = wlCheck.wishlist;
          }
          const updated = [...group.participants];
          updated[idx] = {
            ...participant,
            wishlist: nextWishlist,
            shippingNote:
              body.shippingNote !== undefined
                ? cleanText(body.shippingNote, LIMITS.MAX_SHIPPING_NOTE_LENGTH)
                : participant.shippingNote || '',
            city:
              body.city !== undefined
                ? cleanText(body.city, LIMITS.MAX_CITY_LENGTH)
                : participant.city,
          };
          const saved = await repo.updateGroup({ ...group, participants: updated }, group.version);
          return json(200, buildRevealView(saved, saved.participants[idx]));
        }

        if (method === 'PUT' && path === '/reveal/gift-status') {
          if (group.status !== 'drawn') {
            return json(409, {
              error: 'Gift status can only be updated after matching is completed.',
              code: 'DRAW_NOT_READY',
            });
          }
          if (!ALLOWED_GIFT_STATUSES.has(body.giftStatus)) {
            return json(400, { error: 'Invalid gift status.', code: 'INVALID_GIFT_STATUS' });
          }
          const updated = [...group.participants];
          updated[idx] = { ...participant, giftStatus: body.giftStatus };
          const saved = await repo.updateGroup({ ...group, participants: updated }, group.version);
          return json(200, buildRevealView(saved, saved.participants[idx]));
        }
      }

      // POST /gift-genie/recommendations (GroqCloud multi-agent)
      if (method === 'POST' && path === '/gift-genie/recommendations') {
        const eventCode = normalizeCode(body.eventCode);
        const participantToken = (
          extractBearerToken(event.headers) ||
          getHeader(event.headers, 'x-participant-token') ||
          String(body.participantToken || '')
        )
          .trim()
          .toUpperCase();
        const additionalInstructions =
          body.additionalInstructions == null ? '' : String(body.additionalInstructions).trim();

        if (!eventCode || eventCode.length > 32) {
          return json(400, { error: 'A valid eventCode is required.', code: 'INVALID_EVENT_CODE' });
        }
        if (!participantToken || participantToken.length > 64) {
          return json(401, {
            error: 'Participant session is missing or expired. Please authenticate to continue.',
            code: 'UNAUTHORIZED_PARTICIPANT',
          });
        }
        if (additionalInstructions.length > LIMITS.MAX_GENIE_INSTRUCTIONS_LENGTH) {
          return json(400, {
            error: `additionalInstructions must be at most ${LIMITS.MAX_GENIE_INSTRUCTIONS_LENGTH} characters.`,
            code: 'INSTRUCTIONS_TOO_LONG',
          });
        }

        const genieRate = rateLimiter.check(
          `genie:${hashSecret(`${eventCode}:${participantToken}`).slice(0, 16)}`,
          RATE_RULES.genie,
        );
        if (!genieRate.allowed) {
          return tooMany(genieRate.retryAfterSec, 'Too many Gift Genie requests. Please wait a minute.');
        }

        const group = await repo.getGroup(eventCode);
        if (!group) return json(404, { error: `Group ${eventCode} not found.`, code: 'GROUP_NOT_FOUND' });

        const pIdx = findParticipantByToken(group, participantToken);
        const participant = pIdx >= 0 ? group.participants[pIdx] : null;
        if (!participant || participant.status === 'dropped') {
          return json(403, {
            error: 'Participant is not authorized for this exchange.',
            code: 'UNAUTHORIZED_PARTICIPANT',
          });
        }
        if (group.status !== 'drawn') {
          return json(422, {
            error: 'Matching draw has not been completed for this exchange yet.',
            code: 'DRAW_NOT_READY',
          });
        }

        const assignment = (group.assignments || []).find((a) => a.giverId === participant.id);
        const recipient = assignment
          ? (group.participants || []).find((p) => p.id === assignment.recipientId && p.status !== 'dropped')
          : null;
        if (!recipient) {
          return json(404, {
            error: 'Authorized recipient assignment could not be found.',
            code: 'ASSIGNMENT_NOT_FOUND',
          });
        }

        const result = await giftGenieFn({
          eventCode: group.code || group.groupId,
          budgetMax: group.budgetMax,
          currency: group.currency,
          recipientSignals: {
            wishlist: recipient.wishlist || [],
            shippingNote: recipient.shippingNote || '',
            interests: Array.isArray(recipient.interests) ? recipient.interests : [],
            hobbies: Array.isArray(recipient.hobbies) ? recipient.hobbies : [],
            giftPreferences: Array.isArray(recipient.giftPreferences) ? recipient.giftPreferences : [],
          },
          additionalInstructions,
        });
        return json(200, result);
      }

      return json(404, { error: 'Route not found.', code: 'NOT_FOUND' });
    } catch (err) {
      if (err instanceof ApiError) {
        return json(err.statusCode, { error: err.message, code: err.code });
      }
      console.error('Unhandled Lambda error:', err?.name || 'Error');
      return json(500, { error: 'Internal server error.', code: 'INTERNAL_ERROR' });
    }
  };
}

export const handler = createHandler();
