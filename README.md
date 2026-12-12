<img src="public/icon.svg" width="64" alt="Fitlog icon">

# Fitlog

Log a set between exercises, record a meal from ChatGPT, then open the dashboard to see the whole day. Fitlog is a personal project built with **Next.js, TypeScript and Supabase**. The web app, its built-in AI chat and a private custom GPT use the same fitness records.

[ChatGPT setup](#connect-chatgpt) · [Run locally](#run-locally) · [OpenAPI schema](docs/openapi-spec.yaml) · [Tests](#verification)

## A workout in three messages

| Example request | What the integration does |
| --- | --- |
| “Start a Pull workout.” | Checks the active session and starts or reuses the appropriate workout. |
| “Seated row, 40 kg, 10 reps, 2 reps in reserve.” | Records one set against the session. |
| “Show today’s workout without changing anything.” | Retrieves the saved sets so you can check the result. |

These examples use synthetic data. You can also maintain a food catalog, log meals and body weight, record daily check-ins, and compare training volume and estimated strength over time. An optional expense tracker lives alongside the fitness dashboard.

## How it works

```mermaid
flowchart LR
  GPT["ChatGPT · GPT Actions"] --> API["Six OpenAPI operations"]
  Client["Other API clients"] --> API
  API --> Auth["Fitlog API key"]
  Auth --> Router["Action router · Zod"]
  Chat["In-app chat · NVIDIA"] --> Router
  Router --> Services["Fitness services"]
  UI["Next.js dashboard"] --> Services
  Services --> DB[("Supabase · PostgreSQL")]
```

- **Two AI paths.** ChatGPT calls the API directly. The in-app chat uses an NVIDIA model for tool calls. Both paths pass through the [same router](lib/services/ai/action-router.ts) and [27 action definitions](lib/services/ai/validators.ts).
- **Concurrent logging.** A [PostgreSQL function](supabase/migrations/006_workout_api_v2.sql) takes a per-user transaction lock before it looks up or creates an active workout. Two session starts for the same person are handled in sequence. Individual set and meal submissions can still be duplicated if a client retries blindly.
- **Personal access.** [Fitlog keys](lib/services/auth/api-keys.ts) are associated with one user. The database stores a SHA-256 digest and a display prefix. Keys can be revoked in Settings.

## Connect ChatGPT

Use a deployment you control with a public HTTPS origin and a test account. The schema describes the API. A personal key gives the GPT access to read and change that account’s records.

1. [Set up Fitlog](#run-locally). Before deployment, run `npm run sync:openapi -- https://your-fitlog.example` with **your actual HTTPS origin**. This updates the source schema and both hosted copies. Rebuild and deploy.
2. Open `/docs/openapi-spec.yaml` in a signed-out browser. Check that it returns YAML and that `servers[0].url` is your own deployment.
3. In Fitlog **Settings**, create a personal key for this GPT. Save it securely. Never paste the key into chat, instructions, the schema or a commit.
4. In a private custom GPT, use the prompt from Fitlog Settings or the fenced block in the [GPT guide](docs/gpt-system-prompt.md). Add an Action and import your hosted schema or paste the edited YAML.
5. Choose **API Key** authentication with **Bearer** and enter only the Fitlog key. Keep the GPT private. A shared GPT using the same key could act on your account.
6. Check the six operations below. First ask for today’s workout without any changes. Then try one test set and verify it in Fitlog. If a write times out, read back the log before trying again.

| GPT operation | POST path under `/api/fitness/actions/` | Purpose |
| --- | --- | --- |
| `manageSession` | `session` | Start or end a workout |
| `logSet` | `log-set` | Save an exercise set |
| `logMeal` | `log-meal` | Record foods and macros |
| `manageFoodCatalog` | `food-catalog` | Search, save or remove a food |
| `logWeight` | `log-weight` | Record body weight in kilograms |
| `queryContext` | `query` | Read history, update check-ins or correct records |

Some `queryContext` actions modify or delete records. Review the selected action and target. Reimport the schema after changes and update the GPT instructions separately. Revoke the key when retiring the integration.

### Use another client

Set `FITLOG_URL` to your HTTPS origin and `FITLOG_KEY` to a personal key in your client environment. This read-only example uses a POSIX shell.

```sh
curl --fail-with-body "$FITLOG_URL/api/fitness/actions/query" \
  -H "Authorization: Bearer $FITLOG_KEY" \
  -H "Content-Type: application/json" \
  -d '{"action":"get_today_workout"}'
```

A 401 usually means a missing or invalid key. For a 400, check the action name and required fields in the schema.

## Run locally

Use Node.js 24 LTS, npm and a new Supabase project.

1. Run [schema.sql](supabase/schema.sql) once in the Supabase SQL editor, then apply [migrations 001 through 006](supabase/migrations/) in numerical order before allowing sign-ins. For a database with existing expenses or categories, assign ownership before applying 001. Do not replay the bootstrap scripts on an existing installation.
2. Create a test user in Supabase Auth with email and password. Copy [.env.example](.env.example) to `.env.local`. Fill in the project URL, publishable key and server-only service role key.
3. Leave both legacy `FITNESS_*` variables blank for personal keys. Only the in-app AI chat needs `NVIDIA_API_KEY`. The model override is optional.
4. Run the following commands and sign in at [localhost:3000](http://localhost:3000).

```sh
npm ci
npm run dev
```

## Verification

```sh
npm test
npm run typecheck
npm run lint
npm run build
```

[Contract tests](tests/actions.test.mjs) check the schema copies, the six operation mappings, sample payloads and coverage of the router’s action names. They run without a database or model credentials. For end-to-end testing, use a separate account and the [GPT evaluation cases](docs/gpt-system-prompt.md).

## Sharing a demo

Use synthetic records. Keep local environment files and exports private. When using an AI integration, relevant messages or tool results can be sent to the chosen provider. Review the data you include before connecting an account.

Exercise illustrations come from [Free Exercise DB](https://github.com/yuhonas/free-exercise-db). The anatomical view uses [react-body-highlighter](https://www.npmjs.com/package/react-body-highlighter).
