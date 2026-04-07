# Bedrock Converse playground

Small **Vite + React** chat UI and **Express** API that calls **Amazon Bedrock `Converse`** in **`us-east-1`** by default. Built for experimenting with models you enable in the Bedrock console.

## Prerequisites

- Node 20+ recommended
- AWS credentials on the machine (or the deploy target) with **`bedrock:Converse`** on the models or inference profiles you use
- Model access enabled in **Bedrock → Model access** for your account in **us-east-1** (or set `AWS_REGION`)

## Enable models and IAM (us-east-1)

Do this in the AWS console (or IaC) before the app can call **Converse**:

1. **Region** — Switch to **US East (N. Virginia) `us-east-1`** (or set `AWS_REGION` to match where you enabled models).
2. **Model access** — Open **Amazon Bedrock → Model access** (or **Bedrock configurations** → model access, depending on console version). Request access for each provider/model you want (e.g. Amazon Nova, Anthropic Claude). Wait until status is **Access granted**.
3. **Model IDs** — In **Chat / Text** playground or model catalog, copy the **model ID** or **inference profile ID** you need. Put them in `.env` as **`BEDROCK_MODEL_ALLOWLIST`** (comma-separated) or edit **`server/allowedModels.ts`**.
4. **IAM** — Attach a policy that allows **`bedrock:Converse`** (and **`bedrock:ConverseStream`** if you add streaming later) on those resources. See **`iam/bedrock-converse-playground-policy.json`**: replace **`YOUR_ACCOUNT_ID`** with your 12-digit account ID for inference profiles; tighten `foundation-model/*` to specific model ARNs when you know them.
5. **Sanity check** — With AWS CLI v2 installed and logged in, run **`npm run check-setup`** — it prints **STS** identity and tries **`aws bedrock list-foundation-models`** in your region (optional; may fail if you omit list permission).

Local dev uses the same credential chain as **`aws sts get-caller-identity`** (profiles, SSO, env vars). The deploy target (EC2 role, Lambda role, etc.) needs the Bedrock IAM policy instead.

## Local development

```bash
cd bedrock-converse-playground
cp .env.example .env
# Optional: set BEDROCK_MODEL_ALLOWLIST to comma-separated model IDs from the console
npm install
npm run dev
```

Open the URL Vite prints (e.g. **http://localhost:5173**). API requests are proxied to the Express server on port **8787**.

Ensure `aws sts get-caller-identity` works (or equivalent) so the AWS SDK can sign Bedrock calls. Optionally run **`npm run check-setup`** first.

## Production build

```bash
npm run build
npm start
```

`start` runs **`node server-dist/index.js`**, serves **`dist/`** on **`PORT`** (default **8787**). Use one process on App Runner, Elastic Beanstalk, EC2, a container, etc.

## Configuration

| Env | Purpose |
|-----|---------|
| `AWS_REGION` | Bedrock region (default `us-east-1`) |
| `BEDROCK_MODEL_ALLOWLIST` | Comma-separated model IDs; overrides defaults in `server/allowedModels.ts` |
| `CONVERSE_MAX_OUTPUT_TOKENS` | Server-side `Converse` max output tokens (default `1024`, clamped by cap below) |
| `MAX_OUTPUT_TOKENS_CAP` | Upper bound for `CONVERSE_MAX_OUTPUT_TOKENS` (default `8192`) |
| `PORT` | HTTP port for production |

Edit **`server/allowedModels.ts`** if you want different default IDs checked into git.

## IAM (deploy)

Grant the runtime role (or your user, for local dev) permission to invoke the resources you need, for example **`bedrock:Converse`** scoped to specific foundation models or application inference profiles. Follow current AWS documentation for the ARNs in your region.

## Security note

There is **no authentication** on this app. Do not expose it publicly without adding your own auth or network controls.

## Cost guardrails (recommended)

Bedrock charges by **model and usage** (tokens); there is no unlimited free tier. For a prototype:

1. **AWS Budgets** — In **Billing → Budgets**, create a **cost budget** (e.g. monthly) with an **actual** or **forecasted** threshold and an **SNS** or email notification so you get alerted before spend surprises.
2. **Scope** — Filter the budget by service **Amazon Bedrock** if you want alerts only for Bedrock.
3. **Operational** — Keep **`BEDROCK_MODEL_ALLOWLIST`** small, tune **`CONVERSE_MAX_OUTPUT_TOKENS`** / **`MAX_OUTPUT_TOKENS_CAP`** on the server, and avoid leaving a **public** deployment running without auth (anyone with the URL could drive usage).
4. **Later** — Add API Gateway throttling, Lambda reserved concurrency limits, or Cognito if you move beyond a private experiment.

## Git

Push this repo to your remote and connect your AWS deployment (pipeline, Amplify custom build, App Runner from GitHub, etc.) to the branch you prefer. Typical build command: **`npm ci && npm run build`**, start command: **`npm start`**.
