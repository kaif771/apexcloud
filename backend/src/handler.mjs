import {
  analyzeFeasibility,
  generateValidDraw,
  repairDrawAfterDropout,
  sanitizeGroupForOrganizer,
  sanitizeGroupPublic,
} from './solver.mjs';
import { aggregateIndiaCityStats } from './services/indiaAnalyticsService.mjs';
import { GroqServiceError } from './services/groqService.mjs';
import { orchestrateGiftGenie } from './services/giftGenieOrchestrator.mjs';
import {
  createDynamoGroupRepository,
  RepositoryError,
} from './services/groupRepository.mjs';
import { validateGiftGenieRequest } from './validators/giftGenieValidator.mjs';
import {
  ALLOWED_GIFT_STATUSES,
  LIMITS,
  cleanText,
  createRateLimiter,
  generateOrganizerKey,
  generateParticipantToken,
  getClientFingerprint,
  hashSecret,
  isValidDate,
  isValidGroupCode,
  normalizeCode,
  validateBudget,
  validateCurrency,
  validateExclusionsList,
  validateNewParticipant,
  validateWishlistItems,
  verifyHashedOrLegacySecret,
} from './utils/security.mjs';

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

function getHeader(headers, name) {
  if (!headers || typeof headers !== 'object') return '';
  const target = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === target && typeof v === 'string') {
      return v.trim();
    }
  }
  return '';
}

function buildHeaders(origin, cacheControl = 'no-store') {
  return {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'Content-Type,Authorization,x-organizer-key,x-participant-token',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Cache-Control': cacheControl,
  };
}

function parseJsonBody(event) {
  if (!event.body) return { ok: true, data: {} };
  const raw = event.isBase64Encoded
    ? Buffer.from(event.body, 'base64').toString('utf8')
    : String(event.body);
  if (Buffer.byteLength(raw, 'utf8') > LIMITS.MAX_BODY_BYTES) {
    return {
      ok: false,
      statusCode: 413,
      code: 'PAYLOAD_TOO_LARGE',
      error: 'Request payload too large.',
    };
  }
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {
        ok: false,
        statusCode: 400,
        code: 'INVALID_BODY',
        error: 'Request body must be a JSON object.',
      };
    }
    return { ok: true, data: parsed };
  } catch {
    return {
      ok: false,
      statusCode: 400,
      code: 'INVALID_JSON',
      error: 'Invalid JSON request body.',
    };
  }
}

function verifyOrganizer(group, event) {
  const provided = getHeader(event.headers, 'x-organizer-key');
  return verifyHashedOrLegacySecret(provided, group.organizerKeyHash, group.organizerKey);
}

function findParticipantByToken(group, rawToken) {
  const normalized = String(rawToken || '').trim().toUpperCase();
  if (!normalized || !Array.isArray(group.participants)) return -1;
  return group.participants.findIndex((p) =>
    verifyHashedOrLegacySecret(normalized, p.tokenHash, p.token ? String(p.token).toUpperCase() : ''),
  );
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
      code: group.code,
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

function makeStoredParticipant(validated, { token }) {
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
  repo = createDynamoGroupRepository(),
  rateLimiter = createRateLimiter(),
  allowedOrigin = process.env.CORS_ALLOWED_ORIGIN || '*',
  giftGenieFn = orchestrateGiftGenie,
} = {}) {
  function json(statusCode, body, { cacheControl = 'no-store', extraHeaders = {} } = {}) {
    return {
      statusCode,
      headers: {
        ...buildHeaders(allowedOrigin, cacheControl),
        ...extraHeaders,
      },
      body: JSON.stringify(body),
    };
  }

  function tooMany(retryAfterSec, message = 'Too many requests. Please wait before trying again.') {
    return json(
      429,
      { error: message, code: 'RATE_LIMITED' },
      { extraHeaders: { 'Retry-After': String(Math.max(1, retryAfterSec || 60)) } }
    );
  }

  return async function handler(event) {
    const method = String(event?.requestContext?.http?.method || event?.httpMethod || 'GET').toUpperCase();
    const rawPath = event?.rawPath || event?.path || '/';
    const path = rawPath.length > 1 ? rawPath.replace(/\/+$/, '') : rawPath;
    const clientIpHash = getClientFingerprint(event);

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
        });
      }

      // GET /analytics/india-cities (privacy-safe server-side city aggregation)
      if (method === 'GET' && path === '/analytics/india-cities') {
        const limit = rateLimiter.check(`analytics:${clientIpHash}`, RATE_RULES.analytics);
        if (!limit.allowed) {
          return tooMany(limit.retryAfterSec);
        }
        const groups = await repo.listGroupsForAnalytics();
        return json(
          200,
          {
            source: 'aws-dynamodb-aggregated',
            ...aggregateIndiaCityStats(groups),
          },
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
        if (!limit.allowed) {
          return tooMany(limit.retryAfterSec);
        }

        const requestedCode = body.code ? normalizeCode(body.code) : '';
        let code = requestedCode;
        if (code && !isValidGroupCode(code)) {
          return json(400, {
            error: 'Group code must be 3-32 characters (letters, numbers, hyphens).',
            code: 'INVALID_GROUP_CODE',
          });
        }
        if (!code) {
          code = `SANTA-${Date.now().toString(36).slice(-4).toUpperCase()}`;
          if (!isValidGroupCode(code)) {
            code = `SANTA-${generateOrganizerKey().slice(0, 6).toUpperCase()}`;
          }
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
          if (!check.ok) {
            return json(400, { error: check.error, code: 'INVALID_PARTICIPANT' });
          }
          if (seenIds.has(check.participant.id)) {
            return json(400, { error: 'Duplicate participant ID.', code: 'DUPLICATE_PARTICIPANT' });
          }
          if (check.participant.emailHash) {
            if (seenEmails.has(check.participant.emailHash)) {
              return json(400, {
                error: 'Duplicate participant email address in group.',
                code: 'DUPLICATE_EMAIL',
              });
            }
            seenEmails.add(check.participant.emailHash);
          }
          seenIds.add(check.participant.id);
          const token = generateParticipantToken(check.participant.name);
          const stored = makeStoredParticipant(check.participant, { token });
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
        const group = {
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
        };

        const saved = await repo.createGroup(group);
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

        // Public invite preview: GET /groups/:code/public
        if (method === 'GET' && subPath === 'public') {
          const group = await repo.getGroup(code);
          if (!group) {
            return json(404, { error: `Group ${code} not found.`, code: 'GROUP_NOT_FOUND' });
          }
          return json(200, { group: sanitizeGroupPublic(group) });
        }

        // Public participant self-join: POST /groups/:code/join
        if (method === 'POST' && subPath === 'join') {
          const limit = rateLimiter.check(`join:${clientIpHash}:${code}`, RATE_RULES.joinGroup);
          if (!limit.allowed) {
            return tooMany(limit.retryAfterSec);
          }

          const group = await repo.getGroup(code);
          if (!group) {
            return json(404, { error: `Group ${code} not found.`, code: 'GROUP_NOT_FOUND' });
          }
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
            return json(409, {
              error: 'This exchange has reached its maximum participant limit.',
              code: 'GROUP_FULL',
            });
          }

          const check = validateNewParticipant({
            name: body.name,
            city: body.city,
            email: body.email,
            shippingNote: body.shippingNote,
            wishlist: body.wishlist,
          });
          if (!check.ok) {
            return json(400, { error: check.error, code: 'INVALID_PARTICIPANT' });
          }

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
          const stored = makeStoredParticipant(check.participant, { token });
          const nextGroup = {
            ...group,
            participants: [...(group.participants || []), stored],
          };
          const saved = await repo.updateGroup(nextGroup, group.version);

          return json(201, {
            group: sanitizeGroupPublic(saved),
            participant: {
              id: stored.id,
              name: stored.name,
              city: stored.city,
              status: stored.status,
            },
            token,
            revealPath: `/reveal?code=${encodeURIComponent(code)}&token=${encodeURIComponent(token)}`,
          });
        }

        // Everything else under /groups/:code requires organizer authentication
        const authRate = rateLimiter.check(`org:${clientIpHash}`, RATE_RULES.organizerAuth);
        if (!authRate.allowed) {
          return tooMany(authRate.retryAfterSec);
        }

        const failKey = `orgFail:${clientIpHash}:${code}`;
        const group = await repo.getGroup(code);
        if (!group) {
          return json(404, { error: `Group ${code} not found.`, code: 'GROUP_NOT_FOUND' });
        }

        if (!verifyOrganizer(group, event)) {
          const failRate = rateLimiter.check(failKey, RATE_RULES.organizerAuthFail);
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

        // PUT /groups/:code -> update exchange metadata (and roster/exclusions only before draw)
        if (method === 'PUT' && subPath === '') {
          const isDrawn = group.status === 'drawn';
          const next = { ...group };

          if (body.name !== undefined) {
            const name = cleanText(body.name, LIMITS.MAX_NAME_LENGTH);
            if (!name) {
              return json(400, { error: 'Exchange name cannot be empty.', code: 'INVALID_NAME' });
            }
            next.name = name;
          }

          if (body.exchangeDate !== undefined) {
            const date = cleanText(body.exchangeDate, 10);
            if (!isValidDate(date)) {
              return json(400, {
                error: 'Exchange date must be a valid YYYY-MM-DD date.',
                code: 'INVALID_DATE',
              });
            }
            next.exchangeDate = date;
          }

          if (body.allowSelfJoin !== undefined) {
            next.allowSelfJoin = Boolean(body.allowSelfJoin);
          }

          const wantsBudgetChange =
            body.budgetMin !== undefined ||
            body.budgetMax !== undefined ||
            body.currency !== undefined;

          if (wantsBudgetChange) {
            const budgetChanged =
              (body.budgetMin !== undefined && Number(body.budgetMin) !== group.budgetMin) ||
              (body.budgetMax !== undefined && Number(body.budgetMax) !== group.budgetMax) ||
              (body.currency !== undefined &&
                String(body.currency).trim().toUpperCase() !== group.currency);

            if (isDrawn && budgetChanged) {
              return json(409, {
                error: 'Budget and currency are locked after matching is completed.',
                code: 'EXCHANGE_LOCKED',
              });
            }
            const budgetCheck = validateBudget(
              body.budgetMin ?? group.budgetMin,
              body.budgetMax ?? group.budgetMax,
            );
            if (!budgetCheck.ok) {
              return json(400, { error: budgetCheck.error, code: 'INVALID_BUDGET' });
            }
            const currencyCheck = validateCurrency(body.currency ?? group.currency);
            if (!currencyCheck.ok) {
              return json(400, { error: currencyCheck.error, code: 'INVALID_CURRENCY' });
            }
            next.budgetMin = budgetCheck.budgetMin;
            next.budgetMax = budgetCheck.budgetMax;
            next.currency = currencyCheck.currency;
          }

          const issuedTokens = [];

          if (Array.isArray(body.participants)) {
            if (isDrawn) {
              // Allow harmless metadata-only payload if the roster IDs match exactly
              const existingIds = new Set((group.participants || []).map((p) => p.id));
              const incomingIds = new Set(body.participants.map((p) => p?.id).filter(Boolean));
              const sameRoster =
                body.participants.length === (group.participants || []).length &&
                incomingIds.size === existingIds.size &&
                [...existingIds].every((id) => incomingIds.has(id));

              if (!sameRoster) {
                return json(409, {
                  error:
                    'Participants cannot be added or removed after matching. Use dropout repair for late withdrawals.',
                  code: 'EXCHANGE_LOCKED',
                });
              }

              const byId = new Map((group.participants || []).map((p) => [p.id, p]));
              next.participants = body.participants.map((incoming) => {
                const prev = byId.get(incoming.id);
                return {
                  ...prev,
                  name: cleanText(incoming.name || prev.name, LIMITS.MAX_NAME_LENGTH) || prev.name,
                  city:
                    incoming.city !== undefined
                      ? cleanText(incoming.city, LIMITS.MAX_CITY_LENGTH)
                      : prev.city,
                };
              });
            } else {
              if (body.participants.length > LIMITS.MAX_PARTICIPANTS) {
                return json(400, {
                  error: `Cannot exceed ${LIMITS.MAX_PARTICIPANTS} participants.`,
                  code: 'TOO_MANY_PARTICIPANTS',
                });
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
                  if (!check.ok) {
                    return json(400, { error: check.error, code: 'INVALID_PARTICIPANT' });
                  }
                  if (seenIds.has(check.participant.id)) {
                    return json(400, { error: 'Duplicate participant ID.', code: 'DUPLICATE_PARTICIPANT' });
                  }
                  seenIds.add(check.participant.id);
                  const token = generateParticipantToken(check.participant.name);
                  const stored = makeStoredParticipant(check.participant, { token });
                  nextParticipants.push(stored);
                  issuedTokens.push(buildIssuedTokenEntry(code, stored, token));
                }
              }

              next.participants = nextParticipants;
              // Drop any exclusions referencing removed participants if exclusions weren't sent
              if (!Array.isArray(body.exclusions)) {
                next.exclusions = (group.exclusions || []).filter(
                  (ex) => seenIds.has(ex.fromId) && seenIds.has(ex.toId),
                );
              }
            }
          }

          if (Array.isArray(body.exclusions)) {
            if (isDrawn) {
              const prevSerialized = JSON.stringify(
                (group.exclusions || []).map((e) => [e.fromId, e.toId, Boolean(e.bidirectional)]).sort(),
              );
              const nextSerialized = JSON.stringify(
                body.exclusions.map((e) => [e?.fromId, e?.toId, Boolean(e?.bidirectional)]).sort(),
              );
              if (prevSerialized !== nextSerialized) {
                return json(409, {
                  error: 'Exclusion rules are locked after matching is completed.',
                  code: 'EXCHANGE_LOCKED',
                });
              }
            } else {
              const participantIds = new Set((next.participants || []).map((p) => p.id));
              const exCheck = validateExclusionsList(body.exclusions, participantIds);
              if (!exCheck.ok) {
                return json(400, { error: exCheck.error, code: 'INVALID_EXCLUSION' });
              }
              next.exclusions = exCheck.exclusions;
            }
          }

          const saved = await repo.updateGroup(next, group.version);
          return json(200, {
            group: sanitizeGroupForOrganizer(saved),
            ...(issuedTokens.length > 0 ? { issuedTokens } : {}),
          });
        }

        // POST /groups/:code/participants -> add a single participant (setup only)
        if (method === 'POST' && subPath === 'participants') {
          if (group.status === 'drawn') {
            return json(409, {
              error: 'Cannot add participants after matching is completed.',
              code: 'EXCHANGE_LOCKED',
            });
          }
          if ((group.participants || []).length >= LIMITS.MAX_PARTICIPANTS) {
            return json(409, {
              error: `Cannot exceed ${LIMITS.MAX_PARTICIPANTS} participants.`,
              code: 'GROUP_FULL',
            });
          }
          const check = validateNewParticipant(body);
          if (!check.ok) {
            return json(400, { error: check.error, code: 'INVALID_PARTICIPANT' });
          }
          if (
            check.participant.emailHash &&
            (group.participants || []).some((p) => p.emailHash === check.participant.emailHash)
          ) {
            return json(409, {
              error: 'A participant with that email already exists.',
              code: 'DUPLICATE_EMAIL',
            });
          }

          const token = generateParticipantToken(check.participant.name);
          const stored = makeStoredParticipant(check.participant, { token });
          const next = {
            ...group,
            participants: [...(group.participants || []), stored],
          };
          const saved = await repo.updateGroup(next, group.version);
          return json(201, {
            group: sanitizeGroupForOrganizer(saved),
            participant: {
              id: stored.id,
              name: stored.name,
              city: stored.city,
              status: stored.status,
            },
            issuedToken: buildIssuedTokenEntry(code, stored, token),
          });
        }

        // PATCH /groups/:code/participants/:id -> update safe participant metadata
        const participantItemMatch = subPath.match(/^participants\/([^/]+)$/);
        if (participantItemMatch) {
          const participantId = decodeURIComponent(participantItemMatch[1]);
          const idx = (group.participants || []).findIndex((p) => p.id === participantId);
          if (idx === -1) {
            return json(404, { error: 'Participant not found.', code: 'PARTICIPANT_NOT_FOUND' });
          }

          if (method === 'PATCH') {
            const target = group.participants[idx];
            const nextName =
              body.name !== undefined
                ? cleanText(body.name, LIMITS.MAX_NAME_LENGTH)
                : target.name;
            if (!nextName) {
              return json(400, { error: 'Participant name cannot be empty.', code: 'INVALID_NAME' });
            }
            const nextCity =
              body.city !== undefined
                ? cleanText(body.city, LIMITS.MAX_CITY_LENGTH)
                : target.city;

            const updatedParticipants = [...group.participants];
            updatedParticipants[idx] = { ...target, name: nextName, city: nextCity };
            const saved = await repo.updateGroup(
              { ...group, participants: updatedParticipants },
              group.version,
            );
            return json(200, { group: sanitizeGroupForOrganizer(saved) });
          }

          if (method === 'DELETE') {
            if (group.status === 'drawn') {
              return json(409, {
                error:
                  'Cannot delete participants after matching. Use dropout repair instead.',
                code: 'EXCHANGE_LOCKED',
              });
            }
            const updatedParticipants = group.participants.filter((p) => p.id !== participantId);
            const updatedExclusions = (group.exclusions || []).filter(
              (ex) => ex.fromId !== participantId && ex.toId !== participantId,
            );
            const saved = await repo.updateGroup(
              {
                ...group,
                participants: updatedParticipants,
                exclusions: updatedExclusions,
              },
              group.version,
            );
            return json(200, { group: sanitizeGroupForOrganizer(saved) });
          }
        }

        // POST /groups/:code/draw -> execute Secret Santa matching
        if (method === 'POST' && subPath === 'draw') {
          if (group.status === 'drawn' && body.forceRedraw !== true) {
            return json(409, {
              error:
                'Matching draw has already been executed. Pass forceRedraw: true to explicitly re-run.',
              code: 'ALREADY_DRAWN',
            });
          }

          const result = generateValidDraw(group.participants, group.exclusions);
          if (!result.ok) {
            return json(422, { error: result.reason, code: 'INFEASIBLE_DRAW' });
          }
          const now = new Date().toISOString();
          const next = {
            ...group,
            status: 'drawn',
            drawnAt: now,
            assignments: result.assignments,
            participants: (group.participants || []).map((p) => ({
              ...p,
              revealedAt: undefined,
              giftStatus: 'pending',
            })),
            repairLogs: [],
          };
          const saved = await repo.updateGroup(next, group.version);
          return json(200, { group: sanitizeGroupForOrganizer(saved) });
        }

        // POST /groups/:code/participants/:id/dropout -> zero-spoil repair
        const dropoutMatch = subPath.match(/^participants\/([^/]+)\/dropout$/);
        if (method === 'POST' && dropoutMatch) {
          const participantId = decodeURIComponent(dropoutMatch[1]);
          if (group.status !== 'drawn') {
            return json(400, {
              error: 'Cannot run dropout repair before draw is executed.',
              code: 'DRAW_NOT_READY',
            });
          }
          const repaired = repairDrawAfterDropout(
            group.participants,
            group.exclusions,
            group.assignments,
            participantId,
          );
          if (!repaired.ok) {
            return json(422, { error: repaired.reason, code: 'REPAIR_FAILED' });
          }
          const next = {
            ...group,
            participants: group.participants.map((p) =>
              p.id === participantId ? { ...p, status: 'dropped' } : p,
            ),
            assignments: repaired.assignments,
            repairLogs: [repaired.repairLog, ...(group.repairLogs || [])].slice(0, 50),
          };
          const saved = await repo.updateGroup(next, group.version);
          return json(200, {
            group: sanitizeGroupForOrganizer(saved),
            repairLog: repaired.repairLog,
          });
        }
      }

      // Participant Reveal, Wishlist & Gift Status endpoints
      if (path === '/reveal' || path === '/reveal/wishlist' || path === '/reveal/gift-status') {
        const revealRate = rateLimiter.check(`reveal:${clientIpHash}`, RATE_RULES.reveal);
        if (!revealRate.allowed) {
          return tooMany(revealRate.retryAfterSec);
        }

        const code = normalizeCode(body.code);
        const token = (
          getHeader(event.headers, 'x-participant-token') ||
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
        if (!group) {
          return json(404, { error: `Group ${code} not found.`, code: 'GROUP_NOT_FOUND' });
        }

        const idx = findParticipantByToken(group, token);
        if (idx === -1) {
          const failRate = rateLimiter.check(
            `revealFail:${clientIpHash}:${code}`,
            RATE_RULES.revealFail,
          );
          if (!failRate.allowed) {
            return tooMany(failRate.retryAfterSec, 'Too many invalid token attempts.');
          }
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
            const updatedParticipants = [...group.participants];
            updatedParticipants[idx] = {
              ...participant,
              revealedAt: new Date().toISOString(),
            };
            const saved = await repo.updateGroup(
              { ...group, participants: updatedParticipants },
              group.version,
            );
            return json(200, buildRevealView(saved, saved.participants[idx]));
          }
          return json(200, buildRevealView(group, participant));
        }

        if (method === 'PUT' && path === '/reveal/wishlist') {
          let nextWishlist = participant.wishlist || [];
          if (body.wishlist !== undefined) {
            const wlCheck = validateWishlistItems(body.wishlist);
            if (!wlCheck.ok) {
              return json(400, { error: wlCheck.error, code: 'INVALID_WISHLIST' });
            }
            nextWishlist = wlCheck.wishlist;
          }

          const nextShippingNote =
            body.shippingNote !== undefined
              ? cleanText(body.shippingNote, LIMITS.MAX_SHIPPING_NOTE_LENGTH)
              : participant.shippingNote || '';
          const nextCity =
            body.city !== undefined
              ? cleanText(body.city, LIMITS.MAX_CITY_LENGTH)
              : participant.city;

          const updatedParticipants = [...group.participants];
          updatedParticipants[idx] = {
            ...participant,
            wishlist: nextWishlist,
            shippingNote: nextShippingNote,
            city: nextCity,
          };
          const saved = await repo.updateGroup(
            { ...group, participants: updatedParticipants },
            group.version,
          );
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

          const updatedParticipants = [...group.participants];
          updatedParticipants[idx] = {
            ...participant,
            giftStatus: body.giftStatus,
          };
          const saved = await repo.updateGroup(
            { ...group, participants: updatedParticipants },
            group.version,
          );
          return json(200, buildRevealView(saved, saved.participants[idx]));
        }
      }

      // Multi-Agent Gift Genie endpoint
      if (method === 'POST' && path === '/gift-genie/recommendations') {
        const reqCheck = validateGiftGenieRequest(body, event.headers);
        if (!reqCheck.ok) {
          return json(reqCheck.statusCode, { error: reqCheck.error, code: reqCheck.code });
        }

        const { eventCode, participantToken, additionalInstructions } = reqCheck.value;
        const tokenHashKey = hashSecret(`${eventCode}:${participantToken}`).slice(0, 16);
        const genieRate = rateLimiter.check(`genie:${tokenHashKey}`, RATE_RULES.genie);
        if (!genieRate.allowed) {
          return tooMany(
            genieRate.retryAfterSec,
            'Too many Gift Genie requests. Please wait a minute before trying again.',
          );
        }

        const group = await repo.getGroup(eventCode);
        if (!group) {
          return json(404, { error: `Group ${eventCode} not found.`, code: 'GROUP_NOT_FOUND' });
        }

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

        const assignment = (group.assignments || []).find(
          (a) => a.giverId === participant.id,
        );
        const recipient = assignment
          ? (group.participants || []).find(
              (p) => p.id === assignment.recipientId && p.status !== 'dropped',
            )
          : null;

        if (!recipient) {
          return json(404, {
            error: 'Authorized recipient assignment could not be found.',
            code: 'ASSIGNMENT_NOT_FOUND',
          });
        }

        try {
          const result = await giftGenieFn({
            eventCode: group.code,
            budgetMax: group.budgetMax,
            currency: group.currency,
            recipientSignals: {
              wishlist: recipient.wishlist || [],
              shippingNote: recipient.shippingNote || '',
              interests: Array.isArray(recipient.interests) ? recipient.interests : [],
              hobbies: Array.isArray(recipient.hobbies) ? recipient.hobbies : [],
              giftPreferences: Array.isArray(recipient.giftPreferences)
                ? recipient.giftPreferences
                : [],
            },
            additionalInstructions,
          });
          return json(200, result);
        } catch (err) {
          if (err instanceof GroqServiceError) {
            return json(err.statusCode, { error: err.message, code: err.code });
          }
          return json(503, {
            error: 'Gift Genie AI is currently unavailable. Please try again later.',
            code: 'GROQ_UNAVAILABLE',
          });
        }
      }

      return json(404, { error: 'Route not found.', code: 'NOT_FOUND' });
    } catch (err) {
      if (err instanceof RepositoryError) {
        return json(err.statusCode, { error: err.message, code: err.code });
      }
      console.error('Unhandled backend error:', err?.name || 'Error');
      return json(500, { error: 'Internal server error.', code: 'INTERNAL_ERROR' });
    }
  };
}

export const handler = createHandler();
