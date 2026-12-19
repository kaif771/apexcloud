import crypto from 'node:crypto';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, PutCommand, ScanCommand } from '@aws-sdk/lib-dynamodb';
import {
  generateValidDraw,
  repairDrawAfterDropout,
  sanitizeGroupForOrganizer,
} from './solver.mjs';
import { aggregateIndiaCityStats } from './services/indiaAnalyticsService.mjs';
import { BedrockServiceError } from './services/bedrockService.mjs';
import { orchestrateGiftGenie } from './services/giftGenieOrchestrator.mjs';
import { validateGiftGenieRequest } from './validators/giftGenieValidator.mjs';

const TABLE_NAME = process.env.TABLE_NAME || 'SecretSantaGroups';
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const genieRateBucket = new Map();
const GENIE_RATE_LIMIT_WINDOW_MS = 60_000;
const GENIE_RATE_LIMIT_MAX = 6;

function checkGenieRateLimit(key) {
  const now = Date.now();
  const timestamps = (genieRateBucket.get(key) || []).filter(
    (t) => now - t < GENIE_RATE_LIMIT_WINDOW_MS,
  );
  if (timestamps.length >= GENIE_RATE_LIMIT_MAX) {
    return false;
  }
  timestamps.push(now);
  genieRateBucket.set(key, timestamps);
  return true;
}

function json(statusCode, body) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type,x-organizer-key',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS',
    },
    body: JSON.stringify(body),
  };
}

function parseBody(event) {
  if (!event.body) return {};
  try {
    return JSON.parse(event.body);
  } catch {
    return null;
  }
}

function normalizeCode(raw) {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '');
}

function makeToken(name) {
  const prefix = String(name || 'ELF')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 4) || 'ELF';
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `${prefix}-${suffix}`;
}

async function getGroup(code) {
  const res = await ddb.send(
    new GetCommand({
      TableName: TABLE_NAME,
      Key: { code },
    }),
  );
  return res.Item ?? null;
}

async function saveGroup(group) {
  await ddb.send(
    new PutCommand({
      TableName: TABLE_NAME,
      Item: group,
    }),
  );
}

function verifyOrganizer(group, event) {
  const headers = event.headers || {};
  const provided =
    headers['x-organizer-key'] || headers['X-Organizer-Key'] || '';
  return provided && provided === group.organizerKey;
}

function buildRevealView(group, participant) {
  const assignment = (group.assignments || []).find(
    (a) => a.giverId === participant.id,
  );
  const recipient = assignment
    ? (group.participants || []).find((p) => p.id === assignment.recipientId)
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
      token: participant.token,
      status: participant.status,
      revealedAt: participant.revealedAt,
      giftStatus: participant.giftStatus,
      shippingNote: participant.shippingNote,
      wishlist: participant.wishlist || [],
      matchUpdatedByDropout: Boolean(assignment?.repairedFromDropout),
      matchUpdatedAt: assignment?.updatedAt,
    },
    recipient: recipient
      ? {
          name: recipient.name,
          city: recipient.city,
          shippingNote: recipient.shippingNote,
          wishlist: recipient.wishlist || [],
        }
      : null,
  };
}

export async function handler(event) {
  const method = event.requestContext?.http?.method || event.httpMethod || 'GET';
  const path = event.rawPath || event.path || '/';

  if (method === 'OPTIONS') {
    return json(204, {});
  }

  if (method === 'GET' && path === '/health') {
    return json(200, {
      ok: true,
      service: 'secret-santa-sorted',
      runtime: 'aws-lambda',
      table: TABLE_NAME,
    });
  }

  // Read-only server-side city aggregation for 3D India Christmas Network
  if (method === 'GET' && path === '/analytics/india-cities') {
    const groups = [];
    let lastEvaluatedKey;
    do {
      const scanRes = await ddb.send(
        new ScanCommand({
          TableName: TABLE_NAME,
          ProjectionExpression: 'code, #n, #s, participants, drawnAt',
          ExpressionAttributeNames: { '#n': 'name', '#s': 'status' },
          ExclusiveStartKey: lastEvaluatedKey,
        }),
      );
      if (Array.isArray(scanRes.Items)) {
        groups.push(...scanRes.Items);
      }
      lastEvaluatedKey = scanRes.LastEvaluatedKey;
    } while (lastEvaluatedKey);

    return json(200, {
      source: 'aws-dynamodb-aggregated',
      ...aggregateIndiaCityStats(groups),
    });
  }

  if (event.body && String(event.body).length > 16384) {
    return json(413, { error: 'Request payload too large.', code: 'PAYLOAD_TOO_LARGE' });
  }

  const body = parseBody(event);
  if (body === null) {
    return json(400, { error: 'Invalid JSON request body.' });
  }

  // POST /groups -> create exchange group
  if (method === 'POST' && path === '/groups') {
    const code = normalizeCode(body.code) || `SANTA-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const existing = await getGroup(code);
    if (existing) {
      return json(409, { error: `Group code ${code} already exists.` });
    }

    const organizerKey = crypto.randomBytes(12).toString('hex');
    const participants = (Array.isArray(body.participants) ? body.participants : []).map((p, idx) => ({
      id: p.id || `p-${idx + 1}-${crypto.randomBytes(2).toString('hex')}`,
      name: String(p.name || 'Participant').trim(),
      city: String(p.city || '').trim(),
      token: p.token ? String(p.token).trim().toUpperCase() : makeToken(p.name),
      status: 'active',
      giftStatus: 'pending',
      shippingNote: p.shippingNote || '',
      wishlist: Array.isArray(p.wishlist) ? p.wishlist : [],
    }));

    const group = {
      code,
      organizerKey,
      name: String(body.name || 'Holiday Exchange').trim(),
      budgetMin: Number(body.budgetMin ?? 25),
      budgetMax: Number(body.budgetMax ?? 50),
      currency: String(body.currency || 'USD'),
      exchangeDate: String(body.exchangeDate || '2026-12-24'),
      status: 'setup',
      participants,
      exclusions: Array.isArray(body.exclusions) ? body.exclusions : [],
      assignments: [],
      repairLogs: [],
    };

    await saveGroup(group);
    return json(201, {
      organizerKey,
      group: sanitizeGroupForOrganizer(group),
    });
  }

  // Match /groups/:code...
  const groupMatch = path.match(/^\/groups\/([^/]+)(?:\/(.*))?$/);
  if (groupMatch) {
    const code = normalizeCode(decodeURIComponent(groupMatch[1]));
    const subPath = groupMatch[2] || '';
    const group = await getGroup(code);
    if (!group) {
      return json(404, { error: `Group ${code} not found.` });
    }
    if (!verifyOrganizer(group, event)) {
      return json(403, { error: 'Invalid or missing organizer key.' });
    }

    if (method === 'GET' && subPath === '') {
      return json(200, { group: sanitizeGroupForOrganizer(group) });
    }

    if (method === 'PUT' && subPath === '') {
      group.name = body.name !== undefined ? String(body.name).trim() : group.name;
      group.budgetMin = body.budgetMin !== undefined ? Number(body.budgetMin) : group.budgetMin;
      group.budgetMax = body.budgetMax !== undefined ? Number(body.budgetMax) : group.budgetMax;
      group.currency = body.currency !== undefined ? String(body.currency) : group.currency;
      group.exchangeDate = body.exchangeDate !== undefined ? String(body.exchangeDate) : group.exchangeDate;

      if (Array.isArray(body.participants)) {
        const existingById = new Map(group.participants.map((p) => [p.id, p]));
        group.participants = body.participants.map((p) => {
          const prev = existingById.get(p.id);
          return prev
            ? {
                ...prev,
                name: String(p.name || prev.name).trim(),
                city: String(p.city ?? prev.city).trim(),
              }
            : {
                id: p.id || `p-${crypto.randomBytes(3).toString('hex')}`,
                name: String(p.name || 'Participant').trim(),
                city: String(p.city || '').trim(),
                token: p.token ? String(p.token).trim().toUpperCase() : makeToken(p.name),
                status: 'active',
                giftStatus: 'pending',
                shippingNote: '',
                wishlist: [],
              };
        });
      }

      if (Array.isArray(body.exclusions)) {
        group.exclusions = body.exclusions;
      }

      await saveGroup(group);
      return json(200, { group: sanitizeGroupForOrganizer(group) });
    }

    if (method === 'POST' && subPath === 'draw') {
      const result = generateValidDraw(group.participants, group.exclusions);
      if (!result.ok) {
        return json(422, { error: result.reason });
      }
      const now = new Date().toISOString();
      group.status = 'drawn';
      group.drawnAt = now;
      group.assignments = result.assignments;
      group.participants = group.participants.map((p) => ({
        ...p,
        revealedAt: undefined,
        giftStatus: 'pending',
      }));
      group.repairLogs = [];
      await saveGroup(group);
      return json(200, { group: sanitizeGroupForOrganizer(group) });
    }

    const dropoutMatch = subPath.match(/^participants\/([^/]+)\/dropout$/);
    if (method === 'POST' && dropoutMatch) {
      const participantId = decodeURIComponent(dropoutMatch[1]);
      if (group.status !== 'drawn') {
        return json(400, { error: 'Cannot run dropout repair before draw is executed.' });
      }
      const repaired = repairDrawAfterDropout(
        group.participants,
        group.exclusions,
        group.assignments,
        participantId,
      );
      if (!repaired.ok) {
        return json(422, { error: repaired.reason });
      }
      group.participants = group.participants.map((p) =>
        p.id === participantId ? { ...p, status: 'dropped' } : p,
      );
      group.assignments = repaired.assignments;
      group.repairLogs = [repaired.repairLog, ...(group.repairLogs || [])];
      await saveGroup(group);
      return json(200, {
        group: sanitizeGroupForOrganizer(group),
        repairLog: repaired.repairLog,
      });
    }
  }

  // Participant Reveal & Private Wishlist endpoints
  if (path.startsWith('/reveal')) {
    const code = normalizeCode(body.code);
    const token = String(body.token || '').trim().toUpperCase();
    if (!code || !token) {
      return json(400, { error: 'Both Group Code and Secret Token are required.' });
    }

    const group = await getGroup(code);
    if (!group) {
      return json(404, { error: `Group ${code} not found.` });
    }

    const idx = group.participants.findIndex((p) => p.token.toUpperCase() === token);
    if (idx === -1) {
      return json(403, { error: 'Invalid Secret Token for this group.' });
    }

    const participant = group.participants[idx];

    if (method === 'POST' && path === '/reveal') {
      if (body.markRevealed && group.status === 'drawn' && !participant.revealedAt) {
        group.participants[idx] = {
          ...participant,
          revealedAt: new Date().toISOString(),
        };
        await saveGroup(group);
      }
      return json(200, buildRevealView(group, group.participants[idx]));
    }

    if (method === 'PUT' && path === '/reveal/wishlist') {
      group.participants[idx] = {
        ...participant,
        wishlist: Array.isArray(body.wishlist) ? body.wishlist : participant.wishlist,
        shippingNote:
          body.shippingNote !== undefined
            ? String(body.shippingNote)
            : participant.shippingNote,
        city: body.city !== undefined ? String(body.city).trim() : participant.city,
      };
      await saveGroup(group);
      return json(200, buildRevealView(group, group.participants[idx]));
    }

    if (method === 'PUT' && path === '/reveal/gift-status') {
      const allowed = new Set(['pending', 'purchased', 'shipped']);
      if (!allowed.has(body.giftStatus)) {
        return json(400, { error: 'Invalid gift status.' });
      }
      group.participants[idx] = {
        ...participant,
        giftStatus: body.giftStatus,
      };
      await saveGroup(group);
      return json(200, buildRevealView(group, group.participants[idx]));
    }
  }

  // Multi-Agent Gift Genie endpoint (additive)
  if (method === 'POST' && path === '/gift-genie/recommendations') {
    const reqCheck = validateGiftGenieRequest(body);
    if (!reqCheck.ok) {
      return json(reqCheck.statusCode, { error: reqCheck.error, code: reqCheck.code });
    }

    const { eventCode, participantToken, additionalInstructions } = reqCheck.value;
    const tokenHash = crypto
      .createHash('sha256')
      .update(`${eventCode}:${participantToken}`)
      .digest('hex')
      .slice(0, 16);

    if (!checkGenieRateLimit(tokenHash)) {
      return json(429, {
        error: 'Too many Gift Genie requests. Please wait a minute before trying again.',
        code: 'RATE_LIMITED',
      });
    }

    const group = await getGroup(eventCode);
    if (!group) {
      return json(404, { error: `Group ${eventCode} not found.`, code: 'GROUP_NOT_FOUND' });
    }

    const participant = (group.participants || []).find(
      (p) => String(p.token || '').trim().toUpperCase() === participantToken,
    );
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
      ? (group.participants || []).find((p) => p.id === assignment.recipientId)
      : null;

    if (!recipient) {
      return json(404, {
        error: 'Authorized recipient assignment could not be found.',
        code: 'ASSIGNMENT_NOT_FOUND',
      });
    }

    try {
      const result = await orchestrateGiftGenie({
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
      if (err instanceof BedrockServiceError) {
        return json(err.statusCode, { error: err.message, code: err.code });
      }
      return json(503, {
        error: 'Gift Genie AI is currently unavailable. Please try again later.',
        code: 'BEDROCK_UNAVAILABLE',
      });
    }
  }

  return json(404, { error: 'Route not found.' });
}
