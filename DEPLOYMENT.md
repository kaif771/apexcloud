# Deploying Secret Santa, Sorted on AWS

This project uses a **serverless AWS architecture** designed for the **Build for Winter, Run It on AWS** hackathon:

- **Frontend Hosting**: AWS Amplify Hosting (or Amazon S3 + CloudFront) via `amplify.yml`
- **API Layer**: Amazon API Gateway (HTTP API v2)
- **Compute**: AWS Lambda (Node.js 20.x) running the constraint-satisfying draw solver and zero-spoil dropout repair engine
- **Persistence**: Amazon DynamoDB (`PAY_PER_REQUEST` single-table group store)

---

## 1. Deploy the Backend (API Gateway + Lambda + DynamoDB)

Prerequisites: [AWS CLI](https://aws.amazon.com/cli/) configured (`aws configure`) and [AWS SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html).

```bash
cd backend
npm install
cd ..
sam build
sam deploy --guided
```

During `sam deploy --guided`, note the **`ApiEndpoint`** output URL (for example: `https://abc123xyz.execute-api.us-east-1.amazonaws.com`).

---

## 2. Deploy the Frontend Live on AWS (Amplify or S3)

### Option A: AWS Amplify Hosting (Recommended)
1. Push this repository to GitHub.
2. Open **AWS Amplify** → **Create new app** → connect your repository (`amplify.yml` is already configured).
3. Add environment variable:
   - `VITE_API_URL` = your `ApiEndpoint` URL from Step 1.
4. Deploy and share your live `https://main.<app-id>.amplifyapp.com` link!

### Option B: Build Locally and Upload to S3
```bash
# PowerShell
$env:VITE_API_URL="https://YOUR_API_ID.execute-api.us-east-1.amazonaws.com"
npm run build
aws s3 sync dist/ s3://your-secret-santa-bucket --delete
```

---

## 3. Local Development & Demo Mode

If `VITE_API_URL` is omitted, the frontend automatically runs in **Demo Mode** using the exact same TypeScript solver and zero-spoil repair engine in-browser with `localStorage` persistence and a pre-seeded multi-city group (`WINTER-24`).

Run the backend solver unit tests locally:
```bash
node --test backend/tests/solver.test.mjs
```
