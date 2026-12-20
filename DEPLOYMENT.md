# Deploying Secret Santa, Sorted on AWS

This project uses a **serverless AWS architecture**:

- **Frontend Hosting**: AWS Amplify Hosting (or Amazon S3 + CloudFront) via `amplify.yml`
- **API Layer**: Amazon API Gateway (HTTP API v2) with throttling and CORS
- **Compute**: AWS Lambda (Node.js 20.x) running the constraint-satisfying draw solver, zero-spoil dropout repair engine, privacy-safe analytics, and optional Amazon Bedrock Gift Genie
- **Persistence**: Amazon DynamoDB (`PAY_PER_REQUEST`, SSE enabled, Point-in-Time Recovery enabled, optimistic locking via `version`)

---

## Security Model

- **Zero-spoiler organizer views**: `GET /groups/{code}` and all organizer mutations strictly omit `assignments`, `organizerKeyHash`, participant `token` / `tokenHash`, `emailHash`, and `shippingNote`.
- **Hashed secrets**: Organizer keys and participant reveal tokens are stored only as SHA-256 hashes and verified with `crypto.timingSafeEqual`.
- **One-time token issuance**: Participant reveal tokens are returned only once when a participant is created (`POST /groups`, `POST /groups/{code}/participants`, `PUT /groups/{code}`) or when a participant self-joins (`POST /groups/{code}/join`).
- **Post-draw locking**: Once matching runs (`status: "drawn"`), participants, exclusions, budget, and currency are locked against arbitrary edits (`409 EXCHANGE_LOCKED`). Late withdrawals must go through `POST /groups/{code}/participants/{id}/dropout`.
- **Privacy-safe analytics**: `GET /analytics/india-cities` uses a DynamoDB `ProjectionExpression` that excludes assignments and keys and returns only city-level aggregate counts.
- **Rate limiting & validation**: Sliding-window rate limiting on auth, reveal, join, create, analytics, and Gift Genie routes, plus strict input validation (including `http`/`https`-only wishlist URLs and payload size caps).

---

## API Endpoints

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Service health check |
| `GET` | `/analytics/india-cities` | Public | Aggregated, privacy-safe Indian city stats |
| `POST` | `/groups` | Public | Create exchange group (returns `organizerKey` + one-time `issuedTokens`) |
| `GET` | `/groups/{code}/public` | Public | Non-sensitive invite preview for join page |
| `POST` | `/groups/{code}/join` | Public | Self-join an open exchange (returns participant's own secret `token`) |
| `GET` | `/groups/{code}` | `x-organizer-key` | Retrieve sanitized exchange details |
| `PUT` | `/groups/{code}` | `x-organizer-key` | Update exchange details (roster/exclusions/budget locked after draw) |
| `GET` | `/groups/{code}/feasibility` | `x-organizer-key` | Check matching feasibility without exposing assignments |
| `POST` | `/groups/{code}/participants` | `x-organizer-key` | Add participant (setup only) |
| `PATCH` | `/groups/{code}/participants/{id}` | `x-organizer-key` | Update participant name/city |
| `DELETE` | `/groups/{code}/participants/{id}` | `x-organizer-key` | Remove participant (setup only) |
| `POST` | `/groups/{code}/draw` | `x-organizer-key` | Execute Secret Santa matching (`forceRedraw: true` to re-run) |
| `POST` | `/groups/{code}/participants/{id}/dropout` | `x-organizer-key` | Mark dropout & run zero-spoil repair |
| `POST` | `/reveal` | `x-participant-token` or `body.token` | Reveal assigned recipient |
| `PUT` | `/reveal/wishlist` | `x-participant-token` or `body.token` | Update own wishlist, city & shipping note |
| `PUT` | `/reveal/gift-status` | `x-participant-token` or `body.token` | Update own gift status (`pending`/`purchased`/`shipped`) |
| `POST` | `/gift-genie/recommendations` | `body.participantToken` | Multi-agent Bedrock gift suggestions |

---

## 1. Local Development

### Run the Backend API Locally (In-Memory or DynamoDB Local)

```bash
cd backend
npm install
npm run dev
```

This starts the real Lambda handler at `http://localhost:3001` with a seeded `WINTER-24` group (organizer key: `demo-organizer-winter-24`).

To test with DynamoDB Local instead:

```bash
# PowerShell
$env:USE_DYNAMODB="true"
$env:DYNAMODB_ENDPOINT="http://localhost:8000"
$env:TABLE_NAME="SecretSantaGroups"
npm --prefix backend run dev
```

### Run the Frontend Connected to the Local API

```bash
# PowerShell
$env:VITE_API_URL="http://localhost:3001"
npm run dev
```

If `VITE_API_URL` is omitted, the frontend automatically runs in **Demo Mode** using `localStorage`.

---

## 2. Deploy the Backend to AWS (SAM)

Prerequisites: [AWS CLI](https://aws.amazon.com/cli/) configured (`aws configure`) and [AWS SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html).

```bash
cd backend
npm install
npm test
cd ..
sam build
sam deploy --guided
```

Optional SAM parameters:
- `AllowedOrigin` — set to your Amplify/CloudFront URL (e.g. `https://main.<app-id>.amplifyapp.com`)
- `GiftGenieEnabled` — `true` only after enabling the model in Amazon Bedrock
- `BedrockRegion` / `BedrockModelId` — region and model ID for Gift Genie

Note the **`ApiEndpoint`** output URL.

---

## 3. Deploy the Frontend to AWS (Amplify or S3)

### Option A: AWS Amplify Hosting
1. Push this repository to GitHub.
2. Open **AWS Amplify** → **Create new app** → connect your repository (`amplify.yml` is already configured).
3. Add environment variable: `VITE_API_URL` = your `ApiEndpoint` URL from Step 2.
4. Deploy.

### Option B: Build Locally and Upload to S3
```powershell
$env:VITE_API_URL="https://YOUR_API_ID.execute-api.us-east-1.amazonaws.com"
npm run build
aws s3 sync dist/ s3://your-secret-santa-bucket --delete
```

---

## 4. Verification Commands

```bash
npm --prefix backend test
npx tsc --noEmit
npm run build
```

---

## 4. Gift Genie (GroqCloud + LangGraph) Configuration

Gift Genie uses **GroqCloud** (`https://api.groq.com/openai/v1`) and **LangGraph.js** (`@langchain/langgraph`).

1. Copy `backend/.env.example` and set:
   ```bash
   GROQ_API_KEY=your_groq_api_key
   GROQ_MODEL=your_verified_free_tier_model_id
   ```
2. Verify available models on your Groq account before selecting `GROQ_MODEL`:
   ```bash
   curl -s https://api.groq.com/openai/v1/models -H "Authorization: Bearer $GROQ_API_KEY"
   ```
3. Run the optional live integration test locally (requires `GROQ_API_KEY` and `GROQ_MODEL`):
   ```bash
   node backend/tests/groqLive.manual.mjs
   ```
