# Documentation of Remaining Issues & Limitations

This document records the known limitations, unimplemented features, and operational/security follow-ups remaining in **Secret Santa, Sorted** after completing the backend API, DynamoDB repository, matching/privacy hardening, and AWS SAM configuration.

---

## 1. High Priority (Security & Production Readiness)

### 1.1 Mock Authentication in the Portal UI (`src/services/authService.ts`, `src/routes/RouteGuard.tsx`)
- The `/login`, `/register`, `/app/*`, and `/admin/*` route guards currently use **simulated local session state** (`localStorage` key `auth_user`) rather than real server-side authentication.
- Anyone can switch roles between `participant` and `admin` in the browser to view the portal UI.
- **Note**: Real exchange data on the backend is still protected by hashed `x-organizer-key` and `x-participant-token` credentials, so portal route access does **not** bypass API authorization.
- **Recommended fix**: Integrate **Amazon Cognito** (User Pool + JWT verification in API Gateway HTTP API authorizer or Lambda) for real user sessions and role-based access.

### 1.2 In-Memory Rate Limiting Only (`backend/src/utils/security.mjs`)
- The sliding-window rate limiter stores counters in Lambda memory (`Map`).
- Limits are **per warm Lambda container**, not shared across concurrent instances or cold starts.
- API Gateway stage throttling (`ThrottlingBurstLimit: 25`, `ThrottlingRateLimit: 12`) provides global baseline protection, but brute-force limits per IP/code are not globally synchronized.
- **Recommended fix**: Add **AWS WAF** rate-based rules on API Gateway/CloudFront, or back critical auth-failure counters with DynamoDB TTL items.

### 1.3 Token Recovery / Rotation & Distribution
- Because participant tokens are stored only as SHA-256 hashes and returned **once** at creation/join, if a participant loses their reveal link before opening it, there is currently **no self-service recovery or email delivery flow**.
- **Recommended fix**: Add **Amazon SES** email delivery on group creation / invite join so tokens go directly to participants' verified emails (never seen by the organizer), plus a participant-initiated magic-link reset flow.

### 1.4 Token Exposure in URL Query Strings (`/reveal?code=...&token=...`)
- Reveal links pass the participant's secret token in the URL query string (`?token=...`), which can end up in browser history, screenshots, or referer/proxy logs if shared improperly.
- API calls themselves already send the token via the `x-participant-token` header and `Referrer-Policy: no-referrer` is set.
- **Recommended fix**: Use a URL fragment (`#token=...`) instead of a query string so browsers never transmit tokens in page GET requests.

### 1.5 Default Wildcard CORS Origin (`template.yaml`)
- `AllowedOrigin` defaults to `'*'` for easy initial deployment.
- **Recommended fix**: Set `AllowedOrigin` explicitly to your deployed Amplify/CloudFront domain in production.

---

## 2. Medium Priority (Data Architecture & Live Feature Gaps)

### 2.1 Secondary Frontend Pages Still Use Mock Data (`localStorage`)
Several restored portal views are still backed by `src/data/mockData.ts` / `exchangeService.ts` / `aiService.ts` instead of the live REST API:
- `src/pages/admin/AdminDashboardPage.tsx` (dashboard KPIs & activity feed)
- `src/pages/admin/AdminEventsPage.tsx` (events list — only `/admin/live-draw` calls the live backend)
- `src/pages/admin/AdminParticipantsPage.tsx` (demo participant roster)
- `src/pages/admin/AdminMatchingPage.tsx` (mock rule validator; links to `/admin/live-draw` for real draw)
- `src/pages/admin/AdminAiCopilotPage.tsx` (uses `MockAiService` in `src/services/aiService.ts`)
- `src/pages/admin/AdminSettingsPage.tsx`
- `src/pages/participant/ParticipantDashboardPage.tsx`, `MysteryPage.tsx`, `MessagesPage.tsx`, `WishlistPage.tsx`, `ProfilePage.tsx`

### 2.2 Anonymous Messaging & Mystery Clues Have No Backend Endpoints
- The `MessagesPage` and `MysteryPage` features (anonymous Santa ↔ recipient Q&A, clue unlocking, missions) are currently client-side only (`localStorage`).
- No DynamoDB schema or Lambda routes exist yet for anonymous message threads or mission state.

### 2.3 DynamoDB Single-Item Size & Analytics Scan Scaling
- Each exchange group (metadata, participants, wishlists, exclusions, assignments, repair logs) is stored in a **single DynamoDB item** (`code` hash key). With `MAX_PARTICIPANTS = 200`, very large wishlists/notes could approach DynamoDB's **400 KB item size limit**.
- `GET /analytics/india-cities` performs a paginated DynamoDB `ScanCommand` (capped at `maxPages = 25`, `pageSize = 100`). As the table grows beyond ~2,500 groups, scans will become slow and incomplete.
- **Recommended fix**:
  - Migrate to a multi-item single-table design (`PK = GROUP#<code>`, `SK = META | P#<id> | ASSIGN#<id> | LOG#<ts>`) if exchanges exceed ~100–200 participants.
  - Maintain a pre-aggregated `ANALYTICS#INDIA_CITIES` summary item (updated on writes or via DynamoDB Streams) instead of scanning the whole table.

### 2.4 Legacy Plaintext Record Compatibility
- `verifyHashedOrLegacySecret()` supports legacy items storing plaintext `organizerKey` or `token`, and `updateGroup()` supports legacy items without a `version` attribute.
- Once all existing records are migrated to hashed secrets + `version`, this compatibility branch should be removed.

### 2.5 Gift Genie (Amazon Bedrock) Not Tested Live Against AWS
- `POST /gift-genie/recommendations` is implemented and unit-tested with mocked Converse responses (`backend/tests/giftGenie.test.mjs`, `backend/tests/handler.test.mjs`).
- Live Bedrock execution requires setting `GIFT_GENIE_ENABLED=true`, `BEDROCK_REGION`, and `BEDROCK_MODEL_ID` in an AWS account with model access enabled; **end-to-end live Bedrock calls have not been verified in this environment**.

### 2.6 Local Deployment / AWS Validation Not Run in This Environment
- `sam build`, `sam validate`, and `sam deploy` were **not executed** here (no AWS CLI/SAM credentials or live AWS account access).
- DynamoDB Local integration was **not executed** here; repository behavior was verified with `createInMemoryGroupRepository` mirroring conditional writes and optimistic locking.

---

## 3. Low Priority (Code Hygiene & Tooling)

### 3.1 Large Frontend Bundle Chunks (Vite Build Warning)
- `npm run build` succeeds, but emits chunk-size warnings:
  - `dist/assets/index-*.js`: ~631 kB (gzip ~178 kB)
  - `dist/assets/IndiaChristmasNetwork3D-*.js`: ~652 kB (gzip ~169 kB)
- **Recommended fix**: Add `build.rollupOptions.output.manualChunks` in `vite.config.ts` to split vendor libs (`three`, `globe.gl`, `leaflet`, `framer-motion`) and lazy-load heavy routes.

### 3.2 Missing ESLint Configuration & Frontend Automated Tests
- `package.json` defines `"lint": "eslint ."`, but `eslint` is not listed in `devDependencies` and no ESLint config file exists in the repository root.
- Automated tests currently cover the **backend only** (`npm --prefix backend test`: 25 tests). There are no frontend unit tests (Vitest/Testing Library) or browser E2E tests (Playwright).

### 3.3 Unused/Stray Dependency in Root `package.json`
- Root `package.json` lists `"i": "^0.3.7"` in `dependencies`, which appears to be an accidental install and can be removed after verification.

### 3.4 Duplicate Solver Implementations
- The matching & dropout-repair logic is maintained in two places: `backend/src/solver.mjs` (Node ESM) and `src/core/solver.ts` (browser TypeScript Demo Mode).
- Changes must be kept manually synchronized between both files to prevent drift.
- **Recommended fix**: Extract into a shared workspace package or generate one from the other during build.

### 3.5 `POST /groups/{code}/draw` Re-Draw Safety & Audit Trail
- Re-running a draw with `forceRedraw: true` overwrites `assignments`, resets `revealedAt` and `giftStatus`, and clears `repairLogs`. There is no archive of previous draws or per-participant notification when a draw is re-run or repaired after a dropout.

### 3.6 `repairLog.id` Timestamp Collision Risk
- In `backend/src/solver.mjs`, `repairLog.id` uses `` `repair-${Date.now()}` ``, which could collide if two repairs happen within the same millisecond (e.g., in automated tests).
- **Recommended fix**: Switch to `crypto.randomUUID()` or append a short random suffix.

### 3.7 `emailHash` Uniqueness Only Applies When Email Is Provided
- Self-joining with no email is allowed; duplicate detection only prevents duplicate **provided** emails. Also, participants joining with different casing/whitespace are normalized, but Gmail `+alias` normalization is not applied.

### 3.8 Missing `GET /analytics/india-cities` Error Fallback & Pagination Warning
- `WorldMapPage.tsx` surfaces errors from `fetchIndiaNetworkSnapshot()`, but does not indicate if the backend scan hit its `maxPages = 25` safety cap (`truncated: true`).
- `aggregateIndiaCityStats` uses a fixed catalog of 30 Indian cities; participants in unlisted Indian cities are counted in `unmappedParticipantsCount`.

### 3.9 `localServer.mjs` In-Memory Data Persistence
- `backend/src/localServer.mjs` uses in-memory storage unless `USE_DYNAMODB=true` and `DYNAMODB_ENDPOINT` are set, so local changes reset on server restart.
