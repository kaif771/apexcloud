import assert from 'node:assert/strict';
import test from 'node:test';
import { createHandler } from '../src/handler.mjs';
import { createInMemoryGroupRepository, RepositoryError } from '../src/services/groupRepository.mjs';
import { createRateLimiter } from '../src/utils/security.mjs';

function makeEvent({ method, path, body, headers = {}, ip = '203.0.113.10' }) {
  return {
    rawPath: path,
    httpMethod: method,
    headers: { 'content-type': 'application/json', ...headers },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    requestContext: { http: { method, sourceIp: ip } },
  };
}

function parse(res) {
  return JSON.parse(res.body);
}

function createTestApi(overrides = {}) {
  const repo = overrides.repo ?? createInMemoryGroupRepository();
  const rateLimiter = overrides.rateLimiter ?? createRateLimiter();
  const handler = createHandler({ repo, rateLimiter, ...overrides });
  const call = async (opts) => {
    const res = await handler(makeEvent(opts));
    return { status: res.statusCode, headers: res.headers, body: parse(res) };
  };
  return { repo, rateLimiter, handler, call };
}

test('GET /health returns ok with security headers', async () => {
  const { call } = createTestApi();
  const res = await call({ method: 'GET', path: '/health' });
  assert.equal(res.status, 200);
  assert.equal(res.body.ok, true);
  assert.equal(res.headers['X-Content-Type-Options'], 'nosniff');
  assert.equal(res.headers['X-Frame-Options'], 'DENY');
  assert.equal(res.headers['Cache-Control'], 'no-store');
});

test('Full exchange lifecycle: create, join, manage, feasibility, draw, reveal, wishlist, status, dropout repair, analytics', async () => {
  const { call, repo } = createTestApi();

  // 1. Create exchange with 3 participants
  const createRes = await call({
    method: 'POST',
    path: '/groups',
    body: {
      code: 'india-26',
      name: 'Mumbai Pune Gift Swap',
      budgetMin: 500,
      budgetMax: 1500,
      currency: 'INR',
      exchangeDate: '2026-12-24',
      participants: [
        { name: 'Alice', city: 'Mumbai, MH', email: 'alice@example.com' },
        { name: 'Bob', city: 'Pune, MH', email: 'bob@example.com' },
        { name: 'Carol', city: 'Bengaluru, KA', email: 'carol@example.com' },
      ],
    },
  });
  assert.equal(createRes.status, 201);
  const { organizerKey, group: createdGroup, issuedTokens } = createRes.body;
  assert.equal(createdGroup.code, 'INDIA-26');
  assert.ok(organizerKey.length >= 32);
  assert.equal(issuedTokens.length, 3);
  assert.equal(JSON.stringify(createdGroup).includes('token'), false);
  assert.equal(JSON.stringify(createdGroup).includes('alice@example.com'), false);
  assert.equal(JSON.stringify(createdGroup).includes('organizerKey'), false);

  // Raw stored record must hash organizerKey and participant tokens
  const rawStored = await repo.getGroup('INDIA-26');
  assert.equal('organizerKey' in rawStored, false);
  assert.ok(rawStored.organizerKeyHash);
  assert.ok(rawStored.participants.every((p) => !p.token && Boolean(p.tokenHash)));

  // Duplicate group code rejected
  const dupRes = await call({
    method: 'POST',
    path: '/groups',
    body: { code: 'INDIA-26', name: 'Duplicate' },
  });
  assert.equal(dupRes.status, 409);

  // 2. Public preview never leaks PII or tokens
  const pubRes = await call({ method: 'GET', path: '/groups/INDIA-26/public' });
  assert.equal(pubRes.status, 200);
  assert.equal(pubRes.body.group.joinOpen, true);
  assert.equal(pubRes.body.group.participantCount, 3);
  assert.equal('participants' in pubRes.body.group, false);

  // 3. Self-join adds Dave and returns ONLY his token
  const joinRes = await call({
    method: 'POST',
    path: '/groups/INDIA-26/join',
    body: {
      name: 'Dave',
      city: 'Mumbai',
      email: 'dave@example.com',
      shippingNote: 'Flat 12B, Bandra West',
    },
  });
  assert.equal(joinRes.status, 201);
  const daveToken = joinRes.body.token;
  const daveId = joinRes.body.participant.id;
  assert.ok(daveToken);
  assert.equal(JSON.stringify(joinRes.body).includes('alice@example.com'), false);

  // Duplicate email join rejected
  const dupEmailJoin = await call({
    method: 'POST',
    path: '/groups/INDIA-26/join',
    body: { name: 'Dave 2', city: 'Mumbai', email: 'dave@example.com' },
  });
  assert.equal(dupEmailJoin.status, 409);

  // 4. Organizer GET requires valid key & never returns tokens/assignments/emails/shipping notes
  const badAuth = await call({
    method: 'GET',
    path: '/groups/INDIA-26',
    headers: { 'x-organizer-key': 'wrong-key' },
  });
  assert.equal(badAuth.status, 403);

  const orgGet = await call({
    method: 'GET',
    path: '/groups/INDIA-26',
    headers: { 'x-organizer-key': organizerKey },
  });
  assert.equal(orgGet.status, 200);
  const orgJson = JSON.stringify(orgGet.body);
  assert.equal(orgGet.body.group.participants.length, 4);
  assert.equal(orgJson.includes(daveToken), false);
  assert.equal(orgJson.includes('Bandra West'), false);
  assert.equal(orgJson.includes('dave@example.com'), false);
  assert.equal(orgJson.includes('assignments'), false);

  // 5. Manage participants via dedicated endpoints in setup mode
  const addEve = await call({
    method: 'POST',
    path: '/groups/INDIA-26/participants',
    headers: { 'x-organizer-key': organizerKey },
    body: { name: 'Eve', city: 'Pune' },
  });
  assert.equal(addEve.status, 201);
  const eveId = addEve.body.participant.id;
  const eveToken = addEve.body.issuedToken.token;
  assert.ok(eveToken);

  const patchEve = await call({
    method: 'PATCH',
    path: `/groups/INDIA-26/participants/${eveId}`,
    headers: { 'x-organizer-key': organizerKey },
    body: { city: 'Pune, Maharashtra' },
  });
  assert.equal(patchEve.status, 200);
  assert.equal(
    patchEve.body.group.participants.find((p) => p.id === eveId).city,
    'Pune, Maharashtra',
  );

  // 6. Add exclusion rule via PUT before draw
  const aliceId = issuedTokens[0].participantId;
  const bobId = issuedTokens[1].participantId;
  const updateEx = await call({
    method: 'PUT',
    path: '/groups/INDIA-26',
    headers: { 'x-organizer-key': organizerKey },
    body: {
      exclusions: [{ fromId: aliceId, toId: bobId, bidirectional: true, reason: 'Partners' }],
    },
  });
  assert.equal(updateEx.status, 200);
  assert.equal(updateEx.body.group.exclusions.length, 1);

  // 7. Feasibility check
  const feasRes = await call({
    method: 'GET',
    path: '/groups/INDIA-26/feasibility',
    headers: { 'x-organizer-key': organizerKey },
  });
  assert.equal(feasRes.status, 200);
  assert.equal(feasRes.body.feasible, true);
  assert.equal(feasRes.body.activeCount, 5);

  // 8. Run draw
  const drawRes = await call({
    method: 'POST',
    path: '/groups/INDIA-26/draw',
    headers: { 'x-organizer-key': organizerKey },
    body: {},
  });
  assert.equal(drawRes.status, 200);
  assert.equal(drawRes.body.group.status, 'drawn');
  assert.equal(drawRes.body.group.assignmentCount, 5);
  assert.equal(JSON.stringify(drawRes.body).includes('recipientId'), false);

  // Re-running draw without forceRedraw is rejected
  const accidentalRedraw = await call({
    method: 'POST',
    path: '/groups/INDIA-26/draw',
    headers: { 'x-organizer-key': organizerKey },
    body: {},
  });
  assert.equal(accidentalRedraw.status, 409);

  // 9. Post-draw modifications are locked
  const joinAfterDraw = await call({
    method: 'POST',
    path: '/groups/INDIA-26/join',
    body: { name: 'Late Guest', city: 'Jaipur' },
  });
  assert.equal(joinAfterDraw.status, 409);

  const delAfterDraw = await call({
    method: 'DELETE',
    path: `/groups/INDIA-26/participants/${eveId}`,
    headers: { 'x-organizer-key': organizerKey },
  });
  assert.equal(delAfterDraw.status, 409);

  const budgetAfterDraw = await call({
    method: 'PUT',
    path: '/groups/INDIA-26',
    headers: { 'x-organizer-key': organizerKey },
    body: { budgetMax: 9999 },
  });
  assert.equal(budgetAfterDraw.status, 409);

  // Safe metadata change still succeeds after draw
  const safeNameUpdate = await call({
    method: 'PUT',
    path: '/groups/INDIA-26',
    headers: { 'x-organizer-key': organizerKey },
    body: { name: 'Mumbai Pune Winter Swap' },
  });
  assert.equal(safeNameUpdate.status, 200);
  assert.equal(safeNameUpdate.body.group.name, 'Mumbai Pune Winter Swap');

  // 10. Reveal recipient using x-participant-token header
  const aliceToken = issuedTokens[0].token;
  const revealAlice = await call({
    method: 'POST',
    path: '/reveal',
    headers: { 'x-participant-token': aliceToken },
    body: { code: 'INDIA-26', markRevealed: true },
  });
  assert.equal(revealAlice.status, 200);
  assert.ok(revealAlice.body.recipient?.name);
  assert.notEqual(revealAlice.body.recipient.name, 'Alice');
  assert.notEqual(revealAlice.body.recipient.name, 'Bob'); // bidirectional exclusion respected!
  assert.ok(revealAlice.body.me.revealedAt);

  // Unauthorized reveal attempt fails
  const badReveal = await call({
    method: 'POST',
    path: '/reveal',
    headers: { 'x-participant-token': 'FAKE-TOKEN' },
    body: { code: 'INDIA-26' },
  });
  assert.equal(badReveal.status, 403);

  // 11. Update wishlist (blocks javascript: URLs)
  const badWishlist = await call({
    method: 'PUT',
    path: '/reveal/wishlist',
    headers: { 'x-participant-token': aliceToken },
    body: {
      code: 'INDIA-26',
      wishlist: [{ title: 'XSS', estimatedPrice: 10, url: 'javascript:alert(1)' }],
    },
  });
  assert.equal(badWishlist.status, 400);

  const okWishlist = await call({
    method: 'PUT',
    path: '/reveal/wishlist',
    headers: { 'x-participant-token': aliceToken },
    body: {
      code: 'INDIA-26',
      city: 'Mumbai',
      shippingNote: 'Leave with lobby',
      wishlist: [
        {
          title: 'Artisan Coffee Beans',
          estimatedPrice: 700,
          url: 'https://example.com/coffee',
          priority: 'must-have',
        },
      ],
    },
  });
  assert.equal(okWishlist.status, 200);
  assert.equal(okWishlist.body.me.wishlist.length, 1);

  // 12. Update gift status
  const statusRes = await call({
    method: 'PUT',
    path: '/reveal/gift-status',
    headers: { 'x-participant-token': aliceToken },
    body: { code: 'INDIA-26', giftStatus: 'purchased' },
  });
  assert.equal(statusRes.status, 200);
  assert.equal(statusRes.body.me.giftStatus, 'purchased');

  // 13. Dropout repair
  const dropoutRes = await call({
    method: 'POST',
    path: `/groups/INDIA-26/participants/${daveId}/dropout`,
    headers: { 'x-organizer-key': organizerKey },
  });
  assert.equal(dropoutRes.status, 200);
  assert.equal(dropoutRes.body.group.assignmentCount, 4);
  assert.ok(dropoutRes.body.repairLog.strategy);
  assert.equal(JSON.stringify(dropoutRes.body).includes('recipientId'), false);

  // Dropped participant can no longer reveal or mutate
  const droppedReveal = await call({
    method: 'POST',
    path: '/reveal',
    headers: { 'x-participant-token': daveToken },
    body: { code: 'INDIA-26' },
  });
  assert.equal(droppedReveal.status, 403);

  // 14. Privacy-safe India city analytics from actual event data
  const analyticsRes = await call({ method: 'GET', path: '/analytics/india-cities' });
  assert.equal(analyticsRes.status, 200);
  assert.equal(analyticsRes.body.totalGroups, 1);
  assert.equal(analyticsRes.body.totalParticipants, 4); // Dave dropped
  assert.equal(analyticsRes.body.cities[0].city, 'Mumbai');
  assert.equal(analyticsRes.body.cities[0].participantCount, 1);
  assert.equal(analyticsRes.body.cities[0].wishlistCompletedCount, 1);
  assert.equal(analyticsRes.body.cities[1].city, 'Pune');
  assert.equal(analyticsRes.body.cities[1].participantCount, 2);

  const analyticsJson = JSON.stringify(analyticsRes.body);
  for (const forbidden of [
    'Alice',
    'Bob',
    'Carol',
    'Dave',
    'Eve',
    'alice@example.com',
    'dave@example.com',
    aliceToken,
    daveToken,
    eveToken,
    'Bandra West',
    'recipientId',
    'giverId',
    organizerKey,
  ]) {
    const escaped = forbidden.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp(`\\b${escaped}\\b`);
    assert.equal(pattern.test(analyticsJson), false, `Analytics leaked: ${forbidden}`);
  }
});

test('Rate limiter blocks repeated invalid reveal token attempts with 429', async () => {
  const { call } = createTestApi();
  await call({
    method: 'POST',
    path: '/groups',
    body: {
      code: 'RATE-1',
      name: 'Rate Limit Test',
      budgetMin: 10,
      budgetMax: 20,
      currency: 'USD',
      exchangeDate: '2026-12-24',
      participants: [
        { name: 'A', city: 'Mumbai' },
        { name: 'B', city: 'Pune' },
        { name: 'C', city: 'Delhi' },
      ],
    },
  });

  let saw429 = false;
  for (let i = 0; i < 15; i++) {
    const res = await call({
      method: 'POST',
      path: '/reveal',
      body: { code: 'RATE-1', token: `GUESS-${i}` },
      ip: '198.51.100.7',
    });
    if (res.status === 429) {
      saw429 = true;
      assert.ok(res.headers['Retry-After']);
      break;
    }
    assert.equal(res.status, 403);
  }
  assert.equal(saw429, true);
});

test('Optimistic locking rejects stale concurrent updates with 409', async () => {
  const repo = createInMemoryGroupRepository();
  const created = await repo.createGroup({
    code: 'LOCK-1',
    name: 'Lock Test',
    status: 'setup',
    participants: [],
    exclusions: [],
    assignments: [],
    repairLogs: [],
  });
  assert.equal(created.version, 1);

  const updated = await repo.updateGroup({ ...created, name: 'Updated Once' }, 1);
  assert.equal(updated.version, 2);

  await assert.rejects(
    () => repo.updateGroup({ ...created, name: 'Stale Write' }, 1),
    (err) => err instanceof RepositoryError && err.statusCode === 409,
  );
});

test('Gift Genie authenticates hashed participant token and enforces drawn state', async () => {
  let calledWith = null;
  const { call } = createTestApi({
    giftGenieFn: async (input) => {
      calledWith = input;
      return {
        requestId: 'req-1',
        eventCode: input.eventCode,
        budgetMax: input.budgetMax,
        currency: input.currency,
        stagesCompleted: ['recipient_intelligence'],
        retryCount: 0,
        modelCallsUsed: 4,
        recipientSummary: 'Coffee fan',
        auditSummary: 'OK',
        rejectedCount: 0,
        recommendations: [],
        overallMessage: 'Happy Holidays',
        budgetCompliant: true,
        source: 'aws-bedrock-multi-agent',
      };
    },
  });

  const createRes = await call({
    method: 'POST',
    path: '/groups',
    body: {
      code: 'GENIE-1',
      name: 'Genie Test',
      budgetMin: 20,
      budgetMax: 50,
      currency: 'USD',
      exchangeDate: '2026-12-24',
      participants: [
        { name: 'A', city: 'Mumbai', wishlist: [{ title: 'Mug', estimatedPrice: 25 }] },
        { name: 'B', city: 'Pune', wishlist: [{ title: 'Book', estimatedPrice: 20 }] },
        { name: 'C', city: 'Delhi', wishlist: [{ title: 'Tea', estimatedPrice: 18 }] },
      ],
    },
  });
  const tokenA = createRes.body.issuedTokens[0].token;

  // Before draw -> 422
  const earlyRes = await call({
    method: 'POST',
    path: '/gift-genie/recommendations',
    body: { eventCode: 'GENIE-1', participantToken: tokenA },
  });
  assert.equal(earlyRes.status, 422);

  // Run draw -> 200
  await call({
    method: 'POST',
    path: '/groups/GENIE-1/draw',
    headers: { 'x-organizer-key': createRes.body.organizerKey },
    body: {},
  });

  const okRes = await call({
    method: 'POST',
    path: '/gift-genie/recommendations',
    body: { eventCode: 'GENIE-1', participantToken: tokenA },
  });
  assert.equal(okRes.status, 200);
  assert.equal(calledWith.eventCode, 'GENIE-1');
  assert.equal(calledWith.recipientSignals.wishlist.length, 1);
});
