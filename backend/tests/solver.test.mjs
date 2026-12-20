import assert from 'node:assert/strict';
import test from 'node:test';
import {
  analyzeFeasibility,
  generateValidDraw,
  repairDrawAfterDropout,
  sanitizeGroupForOrganizer,
} from '../src/solver.mjs';

const makeParticipants = (names) =>
  names.map((name, idx) => ({
    id: `p${idx + 1}`,
    name,
    city: `City ${idx + 1}`,
    token: `ELF-${name.toUpperCase()}`,
    status: 'active',
    giftStatus: 'pending',
    wishlist: [],
  }));

function assertValidBijection(assignments, activeIds, exclusions) {
  assert.equal(assignments.length, activeIds.length);
  const givers = new Set(assignments.map((a) => a.giverId));
  const recipients = new Set(assignments.map((a) => a.recipientId));
  assert.equal(givers.size, activeIds.length, 'Every active participant gives once');
  assert.equal(recipients.size, activeIds.length, 'Every active participant receives once');

  for (const id of activeIds) {
    assert.ok(givers.has(id));
    assert.ok(recipients.has(id));
  }

  for (const edge of assignments) {
    assert.notEqual(edge.giverId, edge.recipientId, 'No self-assignment');
    for (const rule of exclusions) {
      if (rule.fromId === edge.giverId && rule.toId === edge.recipientId) {
        assert.fail(`Violated exclusion ${rule.fromId} -> ${rule.toId}`);
      }
      if (rule.bidirectional && rule.toId === edge.giverId && rule.fromId === edge.recipientId) {
        assert.fail(`Violated bidirectional exclusion ${rule.toId} -> ${rule.fromId}`);
      }
    }
  }
}

test('generateValidDraw respects bidirectional and directional exclusions', () => {
  const participants = makeParticipants(['Alice', 'Bob', 'Carol', 'Dave', 'Eve', 'Frank']);
  const exclusions = [
    { id: 'e1', fromId: 'p1', toId: 'p2', bidirectional: true, reason: 'Partners' },
    { id: 'e2', fromId: 'p3', toId: 'p4', bidirectional: true, reason: 'Roommates' },
    { id: 'e3', fromId: 'p5', toId: 'p6', bidirectional: false, reason: 'Last year match' },
  ];

  for (let run = 0; run < 20; run++) {
    const res = generateValidDraw(participants, exclusions);
    assert.equal(res.ok, true);
    assertValidBijection(
      res.assignments,
      participants.map((p) => p.id),
      exclusions,
    );
  }
});

test('analyzeFeasibility detects impossible constraint graph cleanly', () => {
  const participants = makeParticipants(['Alice', 'Bob', 'Carol', 'Dave']);
  const exclusions = [
    { id: 'e1', fromId: 'p1', toId: 'p2', bidirectional: false },
    { id: 'e2', fromId: 'p1', toId: 'p3', bidirectional: false },
    { id: 'e3', fromId: 'p1', toId: 'p4', bidirectional: false },
  ];

  const diag = analyzeFeasibility(participants, exclusions);
  assert.equal(diag.feasible, false);
  assert.ok(diag.issues[0].includes('Alice'));
});

test('repairDrawAfterDropout uses direct bridge when G -> R is allowed (1 envelope updated)', () => {
  const participants = makeParticipants(['Alice', 'Bob', 'Carol', 'Dave', 'Eve']);
  participants[0].revealedAt = '2026-12-10T10:00:00Z';
  participants[1].revealedAt = '2026-12-10T10:05:00Z';

  // Ring: p1 -> p2 -> p3 -> p4 -> p5 -> p1
  const current = [
    { giverId: 'p1', recipientId: 'p2' },
    { giverId: 'p2', recipientId: 'p3' },
    { giverId: 'p3', recipientId: 'p4' },
    { giverId: 'p4', recipientId: 'p5' },
    { giverId: 'p5', recipientId: 'p1' },
  ];

  // p3 (Carol) drops out; G = p2, R = p4 (allowed!)
  const res = repairDrawAfterDropout(participants, [], current, 'p3');
  assert.equal(res.ok, true);
  assert.equal(res.repairLog.strategy, 'direct-bridge');
  assert.equal(res.repairLog.affectedCount, 1);
  assert.equal(res.repairLog.preservedCount, 3);

  const p2Edge = res.assignments.find((a) => a.giverId === 'p2');
  assert.equal(p2Edge.recipientId, 'p4');
  assert.equal(p2Edge.repairedFromDropout, true);

  // Already-revealed p1 -> p2 must stay untouched!
  const p1Edge = res.assignments.find((a) => a.giverId === 'p1');
  assert.equal(p1Edge.recipientId, 'p2');
  assert.equal(Boolean(p1Edge.repairedFromDropout), false);

  assertValidBijection(res.assignments, ['p1', 'p2', 'p4', 'p5'], []);
});

test('repairDrawAfterDropout performs minimal swap via unrevealed helper without touching revealed matches', () => {
  const participants = makeParticipants(['Alice', 'Bob', 'Carol', 'Dave', 'Eve', 'Frank']);
  participants[0].revealedAt = '2026-12-10T10:00:00Z'; // Alice revealed
  participants[4].revealedAt = '2026-12-10T10:10:00Z'; // Eve revealed

  // Ring: p1 -> p2 -> p3 -> p4 -> p5 -> p6 -> p1
  const current = [
    { giverId: 'p1', recipientId: 'p2' },
    { giverId: 'p2', recipientId: 'p3' },
    { giverId: 'p3', recipientId: 'p4' },
    { giverId: 'p4', recipientId: 'p5' },
    { giverId: 'p5', recipientId: 'p6' },
    { giverId: 'p6', recipientId: 'p1' },
  ];

  // p3 drops out, and p2 <-> p4 are partners (blocked!)
  const exclusions = [
    { id: 'e1', fromId: 'p2', toId: 'p4', bidirectional: true, reason: 'Partners' },
  ];

  const res = repairDrawAfterDropout(participants, exclusions, current, 'p3');
  assert.equal(res.ok, true);
  assert.equal(res.repairLog.strategy, 'minimal-swap');
  assert.equal(res.repairLog.affectedCount, 2);
  assert.equal(res.repairLog.preservedCount, 3);

  // Both revealed matches p1 -> p2 and p5 -> p6 must be preserved!
  assert.equal(res.assignments.find((a) => a.giverId === 'p1').recipientId, 'p2');
  assert.equal(res.assignments.find((a) => a.giverId === 'p5').recipientId, 'p6');
  assertValidBijection(res.assignments, ['p1', 'p2', 'p4', 'p5', 'p6'], exclusions);
});

test('repairDrawAfterDropout falls back cleanly when unrevealed edges alone cannot resolve blocked bridge', () => {
  const participants = makeParticipants(['Alice', 'Bob', 'Carol', 'Dave', 'Eve']);
  participants[0].revealedAt = '2026-12-10T10:00:00Z';
  participants[4].revealedAt = '2026-12-10T10:10:00Z';

  const current = [
    { giverId: 'p1', recipientId: 'p2' },
    { giverId: 'p2', recipientId: 'p3' },
    { giverId: 'p3', recipientId: 'p4' },
    { giverId: 'p4', recipientId: 'p5' },
    { giverId: 'p5', recipientId: 'p1' },
  ];

  const exclusions = [
    { id: 'e1', fromId: 'p2', toId: 'p4', bidirectional: true, reason: 'Partners' },
  ];

  const res = repairDrawAfterDropout(participants, exclusions, current, 'p3');
  assert.equal(res.ok, true);
  assert.equal(res.repairLog.affectedCount, 2);
  assertValidBijection(res.assignments, ['p1', 'p2', 'p4', 'p5'], exclusions);
});

test('sanitizeGroupForOrganizer strictly omits assignments, keys, tokens, and PII', () => {
  const group = {
    code: 'WINTER-24',
    organizerKey: 'super-secret-key',
    organizerKeyHash: 'deadbeefhash',
    name: 'Test Group',
    budgetMin: 25,
    budgetMax: 50,
    currency: 'USD',
    exchangeDate: '2026-12-24',
    status: 'drawn',
    participants: makeParticipants(['Alice', 'Bob', 'Carol']).map((p) => ({
      ...p,
      tokenHash: 'tok-hash-secret',
      emailHash: 'email-hash-secret',
      shippingNote: 'Apt 42, Secret Street',
    })),
    exclusions: [],
    assignments: [
      { giverId: 'p1', recipientId: 'p2' },
      { giverId: 'p2', recipientId: 'p3' },
      { giverId: 'p3', recipientId: 'p1' },
    ],
    repairLogs: [],
  };

  const sanitized = sanitizeGroupForOrganizer(group);
  const serialized = JSON.stringify(sanitized);
  assert.equal('assignments' in sanitized, false);
  assert.equal('organizerKey' in sanitized, false);
  assert.equal('organizerKeyHash' in sanitized, false);
  assert.equal(serialized.includes('recipientId'), false);
  assert.equal(serialized.includes('ELF-'), false);
  assert.equal(serialized.includes('tok-hash-secret'), false);
  assert.equal(serialized.includes('email-hash-secret'), false);
  assert.equal(serialized.includes('Secret Street'), false);
  assert.equal(sanitized.assignmentCount, 3);
});

test('repairDrawAfterDropout rejects already-dropped participants', () => {
  const participants = makeParticipants(['Alice', 'Bob', 'Carol', 'Dave']);
  participants[1].status = 'dropped';
  const res = repairDrawAfterDropout(
    participants,
    [],
    [
      { giverId: 'p1', recipientId: 'p3' },
      { giverId: 'p3', recipientId: 'p4' },
      { giverId: 'p4', recipientId: 'p1' },
    ],
    'p2',
  );
  assert.equal(res.ok, false);
  assert.match(res.reason, /already dropped/i);
});
