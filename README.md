# Bedrock Converse playground

Small **Vite + React** chat UI and **Express** API that calls **Amazon Bedrock `Converse`** in **`us-east-1`** by default. Built for experimenting with models you enable in the Bedrock console.

## Prerequisites

- Node 20+ recommended
- AWS credentials on the machine (or the deploy target) with **`bedrock:Converse`** on the models or inference profiles you use
- Model access enabled in **Bedrock → Model access** for your account in **us-east-1** (or set `AWS_REGION`)

## Local development

```bash
cd bedrock-converse-playground
cp .env.example .env
# Optional: set BEDROCK_MODEL_ALLOWLIST to comma-separated model IDs from the console
npm install
npm run dev
```

Open the URL Vite prints (e.g. **http://localhost:5173**). API requests are proxied to the Express server on port **8787**.

Ensure `aws sts get-caller-identity` works (or equivalent) so the AWS SDK can sign Bedrock calls.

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
| `MAX_OUTPUT_TOKENS_CAP` | Upper bound for the UI’s max tokens (default `8192`) |
| `PORT` | HTTP port for production |

Edit **`server/allowedModels.ts`** if you want different default IDs checked into git.

## IAM (deploy)

Grant the runtime role (or your user, for local dev) permission to invoke the resources you need, for example **`bedrock:Converse`** scoped to specific foundation models or application inference profiles. Follow current AWS documentation for the ARNs in your region.

## Security note

There is **no authentication** on this app. Do not expose it publicly without adding your own auth or network controls.

## Git

Push this repo to your remote and connect your AWS deployment (pipeline, Amplify custom build, App Runner from GitHub, etc.) to the branch you prefer. Typical build command: **`npm ci && npm run build`**, start command: **`npm start`**.
