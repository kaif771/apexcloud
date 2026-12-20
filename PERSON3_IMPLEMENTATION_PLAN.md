# PERSON 3 — COMPLETE FEATURE DEVELOPMENT PLAN

**Project:** Secret Santa, Sorted  
**Scope:** End-to-End Completion of:
1. **3D India Christmas Network**
2. **Multi-Agent AI Gift Genie**

> **Constraint Check:** Audit & planning phase only. No code changes, dependency installations, or AWS deployments were performed in this step.

---

## 1. Current Implementation Status (Code-Verified Classification)

### A. Multi-Agent AI Gift Genie

| Component | File(s) | Classification | Code-Verified Notes |
| --- | --- | --- | --- |
| Agent 1 (Recipient Intelligence) | `backend/src/agents/recipientIntelligenceAgent.mjs` | **Implemented and tested (mocked)** | Calls `invokeBedrockConverse` (`temp: 0.2`, `maxTokens: 550`), parses via `parseAgentJson`, validates 6-field schema via `validateRecipientProfile`. Tested only with mocked `converseFn`. |
| Agent 2 (Creative Gift Curator) | `backend/src/agents/creativeGiftCurator.mjs` | **Implemented and tested (mocked)** | Generates >= 5 candidates (`temp: 0.45`, `maxTokens: 900`), supports `auditorFeedback` on controlled retry, validated via `validateCuratorCandidates`. |
| Agent 3 (Budget & Safety Auditor) | `backend/src/agents/budgetSafetyAuditor.mjs` | **Implemented and tested (mocked)** | Combines AI audit (`temp: 0.1`) with deterministic backend enforcement (`deterministicAuditCandidates`) for budget cap, currency, avoid categories, unsafe terms, unverified claims, and duplicate names. |
| Agent 4 (Santa Recommendation Agent) | `backend/src/agents/santaRecommendationAgent.mjs` | **Implemented and tested (mocked)** | Selects exact 3 distinct approved gifts (`temp: 0.35`, `maxTokens: 900`), validated via `validateFinalRecommendations`. |
| Multi-Agent Orchestrator | `backend/src/services/giftGenieOrchestrator.mjs` | **Implemented but incomplete (No LangGraph)** | Implements a manual sequential JS pipeline with shared workflow state and max 1 retry. **Does not use `@langchain/langgraph` (`StateGraph`) yet.** |
| Amazon Bedrock Service | `backend/src/services/bedrockService.mjs` | **Implemented, untested live** | Uses `@aws-sdk/client-bedrock-runtime` (`ConverseCommand`), timeout via `AbortSignal.timeout`, and error mapping (`BEDROCK_THROTTLED`, `BEDROCK_MODEL_UNAVAILABLE`, `AGENT_TIMEOUT`). Not tested against live AWS Bedrock. |
| Validators | `backend/src/validators/giftGenieValidator.mjs` | **Fully implemented and tested** | Request validation, fenced/raw JSON extraction, schema checks, `areGiftNamesSimilar`, and deterministic budget/safety filters. |
| Backend API Route | `backend/src/handler.mjs` (`POST /gift-genie/recommendations`) | **Implemented, untested live** | Resolves group & recipient server-side via `eventCode` + `participantToken`, enforces payload size (`16384` bytes) and per-instance rate limit (`6 req / 60s`). Not covered by an HTTP handler integration test yet. |
| Backend Unit Tests | `backend/tests/giftGenie.test.mjs` | **Implemented (10 tests passing)** | Covers validators, orchestrator, 1-retry limit, missing wishlist, unauthorized token, and Bedrock error mapping using mocked `converseFn`. |
| Gift Genie Frontend UI | `src/pages/participant/GiftGeniePage.tsx` | **Implemented but incomplete** | Winter Wonderland UI, 4-stage pipeline display, explicit Generate / Generate Again, 3 recommendation cards, budget check, Save Favourite (`localStorage`), and opt-in Demo Fallback. Lacks auto-handoff of active `/reveal` session token & live reveal integration. |
| Gift Genie API Client | `src/services/giftGenieClient.ts` | **Implemented** | Calls `POST ${API_BASE_URL}/gift-genie/recommendations` when `IS_LIVE_AWS` is true; otherwise throws `BEDROCK_NOT_CONFIGURED` cleanly without faking AI output. |

### B. 3D India Christmas Network

| Component | File(s) | Classification | Code-Verified Notes |
| --- | --- | --- | --- |
| 3D India Map Renderer | `src/components/admin/IndiaChristmasNetwork3D.tsx` | **Implemented but incomplete** | Lazy-loaded Three.js scene extruding 35 Indian states/UTs from `indiaStates.geo.json`, `OrbitControls`, active gold/red beacons, subdued reference dots, decorative arcs with moving gift parcels, snowfall, and WebGL fallback. Has 60fps React label re-render performance issue. |
| India Map Admin Page | `src/pages/admin/WorldMapPage.tsx` | **Implemented but incomplete** | City search, Mumbai/Pune prioritized quick-select pills, desktop side panel, mobile bottom sheet, camera controls, decorative arc disclaimer. Missing event-filter dropdown, clearer empty-state overlay on canvas, and map legend. |
| India States GeoJSON | `src/data/indiaStates.geo.json` | **Fully implemented** | Simplified 35-feature MultiPolygon GeoJSON (`57,859` bytes) derived from `geohacker/india` (`india_telengana.geojson`). |
| Verified Cities Dataset | `src/data/indiaCities.ts` | **Fully implemented** | 30 Indian cities with verified WGS84 coordinates, state names, aliases, tiers, and attribution constant. |
| Frontend Network Service | `src/services/indiaNetworkService.ts` | **Implemented** | Fetches `GET /analytics/india-cities` in live AWS mode or aggregates `localStorage` (`secret_santa_sorted_groups_v1`) in local mode without fake data. |
| Backend Analytics Service | `backend/src/services/indiaAnalyticsService.mjs` | **Fully implemented and tested** | `matchIndianCity` and `aggregateIndiaCityStats` aggregate counts, wishlist rates, reveal counts, and event names without PII. |
| Backend Analytics Route | `backend/src/handler.mjs` (`GET /analytics/india-cities`) | **Implemented but incomplete** | Paginated DynamoDB `ScanCommand` with non-sensitive `ProjectionExpression`. Lacks admin/organizer auth guard, rate-limit protection, and handler-level integration test. |
| Analytics Unit Tests | `backend/tests/indiaAnalytics.test.mjs` | **Implemented (3 tests passing)** | Tests city alias matching, PII-free aggregation, and empty-city handling. |
| Legacy Cleanup Candidates | `src/components/admin/MumbaiPuneDiorama3D.tsx`, `src/services/cityMapAdapter.ts` | **Unused leftover code** | Replaced by `IndiaChristmasNetwork3D.tsx` and `indiaNetworkService.ts`; still present in repo. |

---

## 2. Missing Frontend Features

1. **Gift Genie Session Continuity (`/app/gift-genie`):**
   - Automatically read active `eventCode` / `participantToken` from session/reveal state (if the user already unlocked their match on `/reveal` or `/app/mystery`) so they don't have to re-type credentials manually.
   - Surface a clear **"Reveal First" / "Unlocked Match Ready"** status indicator before calling the backend.
2. **Gift Genie Stage Streaming / Granular Progress:**
   - Currently, all 4 stages flip to `Completed` together when the single `POST /gift-genie/recommendations` call resolves. Add clearer per-stage latency/status feedback (e.g., elapsed timer and retry badge when Agent 3 triggers a regeneration).
3. **India 3D Map UX Polish (`WorldMapPage.tsx`):**
   - Add a **Legend** pill/card explaining Gold Beacon (Mumbai/Pune active), Red Beacon (other active cities), Icy Dot (reference city with 0 participants), and Decorative Event Arcs.
   - Add an explicit **Empty State Banner** over the canvas when `mappedParticipantsCount === 0` so judges/admins immediately understand why no glowing beacons appear yet.
   - Add a **Toggle Labels** button and **Toggle Decorative Arcs** button to keep dense regions uncluttered.
4. **Dead Code Removal:**
   - Remove unused `MumbaiPuneDiorama3D.tsx` and `cityMapAdapter.ts` after verifying no other files import them.

---

## 3. Missing Backend Features

1. **LangGraph Orchestration (`giftGenieOrchestrator.mjs`):**
   - Replace the manual imperative sequence in `giftGenieOrchestrator.mjs` with a real **`@langchain/langgraph` `StateGraph`** defining explicit nodes (`recipient_intelligence`, `creative_curator`, `budget_safety_auditor`, `controlled_regeneration`, `santa_recommendation`), typed state annotations, and conditional edges (`shouldRegenerateOrFinish` / `insufficientRecommendations`).
2. **Recipient Interest/Preference Fields in Participant Profile:**
   - `handler.mjs` reads `recipient.interests`, `recipient.hobbies`, and `recipient.giftPreferences`, but `PUT /reveal/wishlist` and `POST /groups` currently only persist `wishlist`, `shippingNote`, and `city`. (Coordinate with Person 2 before altering any shared group/participant schema.)
3. **Handler-Level Integration Tests:**
   - `backend/tests/` currently tests `solver.mjs`, `giftGenieOrchestrator.mjs`, and `indiaAnalyticsService.mjs` directly, but does **not** invoke `handler(event)` in `backend/src/handler.mjs` to test HTTP routing, `401/403/404/413/429` status codes, or `GET /analytics/india-cities` projection behavior.
4. **India Analytics Caching / Safeguards:**
   - `GET /analytics/india-cities` performs a full table `ScanCommand` on every request. Adding a short in-memory TTL cache (e.g., `15–30s`) in the Lambda container reduces DynamoDB read load.

---

## 4. Missing API Integrations

1. **Live Amazon Bedrock Model Verification:**
   - `aws configure list` confirmed no AWS credentials or region are configured locally, and `GIFT_GENIE_ENABLED` is `'false'` in `template.yaml`.
   - Before production use, Person 2 / deployment owner must verify foundation model availability (e.g., Anthropic Claude or Amazon Nova via Converse API) in the target region (such as `ap-south-1` Mumbai vs `us-east-1`), set `BEDROCK_MODEL_ID` and `BEDROCK_REGION`, and enable `GIFT_GENIE_ENABLED=true`.
2. **Frontend `GiftGeniePage` ↔ `RevealPage` Integration:**
   - Connect `RevealPage` / `exchangeClient` session context (when a participant has authenticated with `code` + `token`) to pre-populate `GiftGeniePage` cleanly.

---

## 5. Required Dependencies

- **Backend (`backend/package.json`):**
  - `@langchain/langgraph` (for LangGraph `StateGraph` orchestration)
  - `@langchain/core` (peer/core types required by `@langchain/langgraph`)
  - Already installed: `@aws-sdk/client-bedrock-runtime`, `@aws-sdk/client-dynamodb`, `@aws-sdk/lib-dynamodb`.
- **Frontend (`package.json`):**
  - **None required.** `three` (`^0.187.0`), `@types/three`, `framer-motion`, and `lucide-react` are already installed.

---

## 6. Existing Bugs & Performance Issues

1. **60fps React State Re-renders in `IndiaChristmasNetwork3D.tsx`:**
   - Inside `requestAnimationFrame`, `setLabels(nextLabels)` is called every frame even when the camera is idle, causing ~60 React re-renders/sec. Fix: compare projected `(x, y, visible, isSelected)` against previous ref values and only call `setLabels` when a label changes by `>= 0.5px` or visibility/selection changes.
2. **Conditional IAM Policy Bug Risk in `template.yaml`:**
   - `Resource: !Sub 'arn:aws:bedrock:${BedrockRegion}::foundation-model/${BedrockModelId}'` produces an invalid/empty ARN suffix (`arn:aws:bedrock:::foundation-model/`) when `BedrockRegion` and `BedrockModelId` default to `''`. Should be guarded with a CloudFormation `Condition` (coordinate with Person 2).
3. **Micro-enclave Omission in `indiaStates.geo.json`:**
   - 1 of 36 features from the source GeoJSON (`< 0.08°` bounding box) was dropped during simplification; acceptable for 3D visual scale, should be noted in attribution.
4. **Unused Leftover Files:**
   - `src/components/admin/MumbaiPuneDiorama3D.tsx` and `src/services/cityMapAdapter.ts` are orphaned and should be removed.

---

## 7. Security Issues

1. **Unauthenticated `GET /analytics/india-cities` Scan (`handler.mjs`):**
   - Currently any unauthenticated caller can trigger a DynamoDB `ScanCommand` and read `eventNames` (group names) and city counts. Coordinate with Person 2 on whether `/analytics/india-cities` should require an organizer/admin token or omit `eventNames` for public/unauthenticated calls.
2. **In-Memory Rate Limiter Scope (`handler.mjs`):**
   - `genieRateBucket` only protects a single Lambda execution environment and resets on cold start. API Gateway `DefaultRouteSettings` throttling (`template.yaml`) provides the primary distributed protection.
3. **Prompt / PII Hygiene (Verified Good, Maintain Strictness):**
   - Currently `handler.mjs` does NOT log `participantToken`, `recipient.name`, or full Bedrock prompts. Preserve this rule when refactoring orchestration into LangGraph.
4. **Frontend Bundle Hygiene (Verified Good):**
   - No AWS credentials or Bedrock SDK code exist in `dist/assets/*.js`.

---

## 8. Testing Requirements

1. **LangGraph Orchestration Tests (`backend/tests/giftGenie.test.mjs`):**
   - Verify `StateGraph` transitions: normal 4-node flow (4 model calls), conditional 1-retry regeneration loop (6 model calls max), termination with `INSUFFICIENT_RECOMMENDATIONS` when `< 3` approved candidates remain, and `MISSING_WISHLIST` early exit (0 model calls).
2. **Lambda Handler HTTP Tests (`backend/tests/handler.test.mjs` or `giftGenie.test.mjs`):**
   - Mock DynamoDB `ddb.send` (or inject store) to test `POST /gift-genie/recommendations` (`400`, `401`, `403`, `404`, `413`, `422`, `429`, `200`) and `GET /analytics/india-cities` (`200` with zero PII leaked).
3. **India 3D Map & Performance Verification:**
   - Test `IndiaChristmasNetwork3D.tsx` label-throttling logic (no excessive re-renders when camera is static), empty-database state (`0` active cities), city search & selection, and mobile responsive bottom sheet (`375px` and `1440px`).
4. **Regression Checks:**
   - Re-run `npm run build` (`tsc -b && vite build`) and `node --test backend/tests/*.test.mjs` (all `19+` tests must pass).

---

## 9. Exact Implementation Order

1. **Coordinate with Person 2** on:
   - Adding `@langchain/langgraph` & `@langchain/core` to `backend/package.json`.
   - Whether `GET /analytics/india-cities` should strip `eventNames` or require auth, and guarding the Bedrock IAM policy in `template.yaml` with a `Condition`.
2. **Refactor `giftGenieOrchestrator.mjs` to LangGraph `StateGraph`:**
   - Define `Annotation.Root` state, 4 agent nodes + conditional retry edge, preserving the exact API response contract (`stagesCompleted`, `retryCount`, `modelCallsUsed`, `recommendations`).
3. **Add `handler.mjs` Integration Tests & Short TTL Cache:**
   - Add handler-level tests for `/gift-genie/recommendations` and `/analytics/india-cities`, plus a short in-memory TTL cache for `/analytics/india-cities`.
4. **Optimize `IndiaChristmasNetwork3D.tsx` & Polish `WorldMapPage.tsx`:**
   - Throttle/diff 2D label projections to eliminate 60fps React re-renders.
   - Add map legend, label/arc toggles, and clear empty-state canvas banner.
   - Remove orphaned `MumbaiPuneDiorama3D.tsx` and `cityMapAdapter.ts`.
5. **Connect `GiftGeniePage.tsx` Session Handoff:**
   - Pre-fill `eventCode` / `participantToken` when already authenticated in the current session while keeping manual input available.
6. **Full Verification:**
   - Run `npm run build` and `node --test backend/tests/*.test.mjs`.
   - Verify `/app/gift-genie` and `/admin/map` in browser across desktop (`1440px`) and mobile (`375px`).

---

## 10. Files Person 3 Can Safely Modify

### Safe to Modify Directly (Feature-Owned)
- `backend/src/agents/recipientIntelligenceAgent.mjs`
- `backend/src/agents/creativeGiftCurator.mjs`
- `backend/src/agents/budgetSafetyAuditor.mjs`
- `backend/src/agents/santaRecommendationAgent.mjs`
- `backend/src/services/bedrockService.mjs`
- `backend/src/services/giftGenieOrchestrator.mjs`
- `backend/src/services/indiaAnalyticsService.mjs`
- `backend/src/validators/giftGenieValidator.mjs`
- `backend/tests/giftGenie.test.mjs`
- `backend/tests/indiaAnalytics.test.mjs`
- `src/pages/participant/GiftGeniePage.tsx`
- `src/services/giftGenieClient.ts`
- `src/components/admin/IndiaChristmasNetwork3D.tsx`
- `src/pages/admin/WorldMapPage.tsx`
- `src/data/indiaCities.ts`
- `src/data/indiaStates.geo.json`
- `src/services/indiaNetworkService.ts`
- Cleanup of orphaned files: `src/components/admin/MumbaiPuneDiorama3D.tsx`, `src/services/cityMapAdapter.ts`

### Modify Only After Coordinating with Person 2 (Shared Backend / Infra)
- `backend/package.json` (adding `@langchain/langgraph`, `@langchain/core`)
- `backend/src/handler.mjs` (shared Lambda router, auth/projection rules on `/analytics/india-cities`)
- `template.yaml` (SAM parameters, Bedrock IAM condition, API routes)

### Do Not Modify Independently
- `backend/src/solver.mjs` & `backend/tests/solver.test.mjs` (core matching solver)
- `src/core/solver.ts`, `src/core/types.ts`, `src/core/demoSeed.ts`, `src/services/exchangeClient.ts`
- Shared layouts/navigation owned by Person 1 (`src/components/layout/*`, `src/styles/index.css`, `src/pages/LandingPage.tsx`) without coordination.
