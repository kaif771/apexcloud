import test from 'node:test';
import assert from 'node:assert/strict';
import {
  deterministicAuditCandidates,
  parseAgentJson,
  validateCuratorCandidates,
  validateFinalRecommendations,
  validateGiftGenieRequest,
  validateRecipientProfile,
} from '../src/validators/giftGenieValidator.mjs';
import {
  GroqServiceError,
  invokeGroqChat,
  mapGroqHttpError,
} from '../src/services/groqService.mjs';
import { orchestrateGiftGenie } from '../src/services/giftGenieOrchestrator.mjs';

const VALID_PROFILE = {
  recipient_summary: 'Enjoys pour-over coffee, cozy winter reading, and warm cabin textures.',
  primary_interests: ['pour-over coffee', 'mystery novels'],
  secondary_interests: ['beeswax candles'],
  preferred_gift_categories: ['Artisan Food', 'Books & Culture', 'Cozy & Warm'],
  avoid_categories: ['fragrance', 'alcohol'],
  gift_personality: 'Thoughtful, tactile, and practical for quiet winter evenings.',
};

function makeCandidate(name, min, max, overrides = {}) {
  return {
    gift_name: name,
    description: `Thoughtful winter gift: ${name}`,
    estimated_min_price: min,
    estimated_max_price: max,
    currency: 'USD',
    interest_match: 'Coffee & reading',
    reason: 'Connects directly to cozy winter morning and reading habits.',
    personalization_tip: 'Include a handwritten holiday note.',
    ...overrides,
  };
}

function makeGroqReply(content) {
  return {
    choices: [{ message: { content } }],
    usage: { total_tokens: 180 },
    model: 'llama-3.3-70b-versatile',
  };
}

test('validateRecipientProfile validates structured Agent 1 output and rejects incomplete profiles', () => {
  const ok = validateRecipientProfile(VALID_PROFILE);
  assert.equal(ok.ok, true);
  assert.deepEqual(ok.value.primary_interests, ['pour-over coffee', 'mystery novels']);

  const missing = validateRecipientProfile({ recipient_summary: 'Coffee fan' });
  assert.equal(missing.ok, false);
});

test('parseAgentJson parses plain JSON, fenced JSON, and rejects malformed output', () => {
  const plain = parseAgentJson('{"hello":"world"}');
  assert.equal(plain.ok, true);
  assert.equal(plain.data.hello, 'world');

  const fenced = parseAgentJson('```json\n{"count": 3}\n```');
  assert.equal(fenced.ok, true);
  assert.equal(fenced.data.count, 3);

  const malformed = parseAgentJson('Here is my answer: {not valid json');
  assert.equal(malformed.ok, false);
});

test('validateCuratorCandidates enforces minimum 5 valid candidates and price bounds', () => {
  const five = [
    makeCandidate('Stoneware Mug', 20, 35),
    makeCandidate('Mystery Anthology', 18, 28),
    makeCandidate('Merino Socks', 15, 24),
    makeCandidate('Brass Bookmark', 12, 18),
    makeCandidate('Pour-Over Dripper', 25, 42),
  ];
  assert.equal(validateCuratorCandidates({ candidates: five }, 'USD', 5).ok, true);
  assert.equal(validateCuratorCandidates({ candidates: five.slice(0, 4) }, 'USD', 5).ok, false);

  const invertedPrice = [
    ...five.slice(0, 4),
    makeCandidate('Broken Price', 50, 20),
  ];
  assert.equal(validateCuratorCandidates({ candidates: invertedPrice }, 'USD', 5).ok, false);
});

test('deterministicAuditCandidates rejects out-of-budget, duplicate, avoid-category, and fabricated-claim gifts', () => {
  const candidates = [
    makeCandidate('Stoneware Pour-Over Set', 25, 45),
    makeCandidate('Over Budget Espresso Machine', 80, 120),
    makeCandidate('Stoneware Pour Over Set', 24, 44), // duplicate
    makeCandidate('Luxury Fragrance Gift Box', 20, 40), // avoid_category
    makeCandidate('Cozy Blanket', 20, 35, {
      description: 'Soft throw blanket currently available and in stock with verified price.',
    }),
    makeCandidate('Clothbound Mystery Book', 15, 26),
    makeCandidate('Merino Wool Socks', 18, 28),
  ];

  const audit = deterministicAuditCandidates(candidates, VALID_PROFILE, 50, 'USD');
  assert.equal(audit.budgetCompliant, true);
  assert.equal(audit.approvedCandidates.length, 3);
  assert.equal(audit.rejectedCandidates.length, 4);
  assert.ok(
    audit.rejectedCandidates.some((r) => r.gift_name === 'Over Budget Espresso Machine'),
  );
  assert.ok(
    audit.rejectedCandidates.some((r) => r.gift_name === 'Luxury Fragrance Gift Box'),
  );
  assert.ok(audit.rejectedCandidates.some((r) => r.gift_name === 'Cozy Blanket'));
});

test('validateFinalRecommendations enforces exact 3 distinct budget-compliant recommendations', () => {
  const recs = [
    {
      gift_name: 'Stoneware Mug',
      description: 'Hand-glazed mug.',
      estimated_min_price: 20,
      estimated_max_price: 35,
      currency: 'USD',
      why_it_matches: 'Matches coffee interest.',
      interest_connection: 'Coffee',
      personalization_tip: 'Add coffee beans.',
    },
    {
      gift_name: 'Mystery Novel',
      description: 'Hardcover winter mystery.',
      estimated_min_price: 18,
      estimated_max_price: 28,
      currency: 'USD',
      why_it_matches: 'Matches reading interest.',
      interest_connection: 'Reading',
      personalization_tip: 'Write a riddle.',
    },
    {
      gift_name: 'Merino Socks',
      description: 'Warm winter socks.',
      estimated_min_price: 15,
      estimated_max_price: 25,
      currency: 'USD',
      why_it_matches: 'Matches cozy winter style.',
      interest_connection: 'Winter comfort',
      personalization_tip: 'Tie with twine.',
    },
  ];

  assert.equal(
    validateFinalRecommendations({ recommendations: recs, overall_message: 'Happy Holidays!' }, 50, 'USD').ok,
    true,
  );
  assert.equal(
    validateFinalRecommendations({ recommendations: recs.slice(0, 2), overall_message: 'Short' }, 50, 'USD').ok,
    false,
  );
  assert.equal(
    validateFinalRecommendations({ recommendations: [...recs, recs[0]], overall_message: 'Four' }, 50, 'USD').ok,
    false,
  );
});

test('orchestrateGiftGenie runs LangGraph StateGraph across all 4 agents via Groq and returns 3 recommendations without PII', async () => {
  let callIndex = 0;
  const mockResponses = [
    JSON.stringify(VALID_PROFILE),
    JSON.stringify({
      candidates: [
        makeCandidate('Stoneware Mug', 20, 35),
        makeCandidate('Mystery Anthology', 18, 28),
        makeCandidate('Merino Socks', 15, 24),
        makeCandidate('Brass Bookmark', 12, 18),
        makeCandidate('Pour-Over Dripper', 25, 42),
      ],
    }),
    JSON.stringify({
      approved_candidates: [
        makeCandidate('Stoneware Mug', 20, 35),
        makeCandidate('Mystery Anthology', 18, 28),
        makeCandidate('Merino Socks', 15, 24),
        makeCandidate('Pour-Over Dripper', 25, 42),
      ],
      rejected_candidates: [],
      budget_compliant: true,
      audit_summary: '4 candidates passed budget and safety checks.',
    }),
    JSON.stringify({
      recommendations: [
        {
          gift_name: 'Stoneware Mug',
          description: 'Matte ceramic mug.',
          estimated_min_price: 20,
          estimated_max_price: 35,
          currency: 'USD',
          why_it_matches: 'Ideal for daily coffee.',
          interest_connection: 'Pour-over coffee',
          personalization_tip: 'Add a kraft gift tag.',
        },
        {
          gift_name: 'Mystery Anthology',
          description: 'Classic winter whodunits.',
          estimated_min_price: 18,
          estimated_max_price: 28,
          currency: 'USD',
          why_it_matches: 'Fits fireside reading.',
          interest_connection: 'Mystery novels',
          personalization_tip: 'Include a brass clip.',
        },
        {
          gift_name: 'Merino Socks',
          description: 'Warm breathable cabin socks.',
          estimated_min_price: 15,
          estimated_max_price: 24,
          currency: 'USD',
          why_it_matches: 'Cozy winter essential.',
          interest_connection: 'Winter comfort',
          personalization_tip: 'Pair with pine ribbon.',
        },
      ],
      overall_message: 'Three thoughtful, budget-checked surprises ready for wrapping!',
      budget_compliant: true,
    }),
  ];

  const result = await orchestrateGiftGenie({
    eventCode: 'WINTER-2026',
    budgetMax: 50,
    currency: 'USD',
    recipientSignals: { wishlist: [{ title: 'Pour-over coffee gear' }] },
    completionFn: async () => makeGroqReply(mockResponses[callIndex++]),
  });

  assert.equal(result.source, 'groq-langgraph-multi-agent');
  assert.equal(result.modelCallsUsed, 4);
  assert.equal(result.retryCount, 0);
  assert.equal(result.recommendations.length, 3);
  assert.deepEqual(result.stagesCompleted, [
    'recipient_intelligence',
    'creative_curator',
    'budget_safety_auditor',
    'santa_recommendation',
  ]);
  assert.equal(JSON.stringify(result).includes('GROQ_API_KEY'), false);
});

test('orchestrateGiftGenie LangGraph controlled regeneration stops after 1 retry if <3 approved remain', async () => {
  let calls = 0;
  const underTwoCandidates = [
    makeCandidate('Valid Gift 1', 15, 25),
    makeCandidate('Over Budget 1', 60, 80),
    makeCandidate('Over Budget 2', 70, 90),
    makeCandidate('Over Budget 3', 75, 95),
    makeCandidate('Over Budget 4', 85, 110),
  ];

  const responses = [
    JSON.stringify(VALID_PROFILE),
    JSON.stringify({ candidates: underTwoCandidates }),
    JSON.stringify({
      approved_candidates: underTwoCandidates,
      rejected_candidates: [],
      budget_compliant: false,
      audit_summary: 'Only 1 candidate within budget.',
    }),
    // Controlled retry #1 still fails budget
    JSON.stringify({ candidates: underTwoCandidates }),
    JSON.stringify({
      approved_candidates: underTwoCandidates,
      rejected_candidates: [],
      budget_compliant: false,
      audit_summary: 'Still only 1 candidate within budget.',
    }),
  ];

  await assert.rejects(
    () =>
      orchestrateGiftGenie({
        eventCode: 'WINTER-2026',
        budgetMax: 50,
        currency: 'USD',
        recipientSignals: { wishlist: [{ title: 'Coffee' }] },
        completionFn: async () => makeGroqReply(responses[calls++]),
      }),
    (err) => err instanceof GroqServiceError && err.code === 'INSUFFICIENT_RECOMMENDATIONS',
  );

  // 1 (Agent1) + 2 (Agent2+3) + 2 (1 controlled retry of Agent2+3) = 5 calls max
  assert.equal(calls, 5);
});

test('validateGiftGenieRequest extracts Bearer token from Authorization header and rejects missing tokens', () => {
  const bearerOk = validateGiftGenieRequest(
    { eventCode: 'WINTER-2026', additionalInstructions: 'Cozy gift' },
    { Authorization: 'Bearer ELF-MAYA' },
  );
  assert.equal(bearerOk.ok, true);
  assert.equal(bearerOk.value.participantToken, 'ELF-MAYA');

  const missingToken = validateGiftGenieRequest({ eventCode: 'WINTER-2026' }, {});
  assert.equal(missingToken.ok, false);
  assert.equal(missingToken.statusCode, 401);
  assert.equal(missingToken.code, 'UNAUTHORIZED_PARTICIPANT');
});

test('orchestrateGiftGenie rejects missing recipient wishlist without calling Groq', async () => {
  let called = false;
  await assert.rejects(
    () =>
      orchestrateGiftGenie({
        eventCode: 'WINTER-2026',
        budgetMax: 50,
        currency: 'USD',
        recipientSignals: { wishlist: [], shippingNote: '' },
        completionFn: async () => {
          called = true;
          return {};
        },
      }),
    (err) => err instanceof GroqServiceError && err.code === 'MISSING_WISHLIST',
  );
  assert.equal(called, false);
});

test('Groq missing key, invalid key, rate limit, timeout, model unavailable, invalid response, and malformed JSON map cleanly', async () => {
  await assert.rejects(
    () =>
      invokeGroqChat({
        systemPrompt: 'sys',
        userPrompt: 'usr',
        env: { GROQ_API_KEY: '', GROQ_MODEL: 'llama-3.3-70b-versatile' },
      }),
    (err) => err instanceof GroqServiceError && err.code === 'GROQ_API_KEY_MISSING',
  );

  await assert.rejects(
    () =>
      invokeGroqChat({
        systemPrompt: 'sys',
        userPrompt: 'usr',
        env: { GROQ_API_KEY: 'gsk_test', GROQ_MODEL: '' },
      }),
    (err) => err instanceof GroqServiceError && err.code === 'GROQ_MODEL_MISSING',
  );

  assert.equal(mapGroqHttpError(401).code, 'GROQ_INVALID_API_KEY');
  assert.equal(mapGroqHttpError(429).code, 'GROQ_RATE_LIMITED');
  assert.equal(mapGroqHttpError(404, { error: { code: 'model_not_found' } }).code, 'GROQ_MODEL_UNAVAILABLE');

  await assert.rejects(
    () =>
      invokeGroqChat({
        systemPrompt: 'sys',
        userPrompt: 'usr',
        env: { GROQ_API_KEY: 'gsk_test', GROQ_MODEL: 'test-model' },
        completionFn: async () => {
          const err = new Error('Timed out');
          err.name = 'TimeoutError';
          throw err;
        },
      }),
    (err) => err instanceof GroqServiceError && err.code === 'GROQ_TIMEOUT',
  );

  await assert.rejects(
    () =>
      invokeGroqChat({
        systemPrompt: 'sys',
        userPrompt: 'usr',
        env: { GROQ_API_KEY: 'gsk_test', GROQ_MODEL: 'test-model' },
        completionFn: async () => ({ choices: [] }),
      }),
    (err) => err instanceof GroqServiceError && err.code === 'INVALID_MODEL_RESPONSE',
  );

  await assert.rejects(
    () =>
      orchestrateGiftGenie({
        eventCode: 'WINTER-2026',
        budgetMax: 50,
        currency: 'USD',
        recipientSignals: { wishlist: [{ title: 'Tea' }] },
        completionFn: async () => makeGroqReply('not valid json at all'),
      }),
    (err) => err instanceof GroqServiceError && err.code === 'MALFORMED_MODEL_OUTPUT',
  );
});
