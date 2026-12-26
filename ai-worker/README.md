# Gamma AI Gateway v0.2

Cloudflare Worker backend for the Gamma Linux website assistant.

## Architecture

- Static frontend: GitHub Pages at https://gamma-linux.is-local.org/ai/
- Gateway: this Cloudflare Worker
- Provider routing: Groq, Cloudflare Workers AI, and Gemini
- Default provider order: Groq -> Workers AI -> Gemini
- Knowledge retrieval: Gamma repository documents, latest published release notes, and curated Debian/Linux notes
- Conversation memory: browser session only; the Worker does not persist chat history

The browser never receives provider API keys. The gateway keeps the existing `/chat` request and response shape, so the current website client does not need a provider-specific implementation.

## Providers

### Groq (recommended primary)

Create a Groq API key and add it as a Worker secret:

~~~bash
npx wrangler secret put GROQ_API_KEY
~~~

The default model is `openai/gpt-oss-120b`. Override it with the `GROQ_MODEL` variable if needed.

### Cloudflare Workers AI

The `[ai]` binding in `wrangler.toml` exposes the native `env.AI` binding. No API key is stored in the Worker for this provider.

The default model is `@cf/google/gemma-4-26b-a4b-it`. Override it with `CLOUDFLARE_MODEL` if needed. Workers AI usage is subject to the account's current free allocation, quotas, and pricing; check the Cloudflare dashboard before enabling public traffic.

The Gamma AI website can load the account's current text-generation model catalog through `GET /models`. Set `CLOUDFLARE_ACCOUNT_ID` in `wrangler.toml` and add a separate API token as the Worker secret `CLOUDFLARE_AI_CATALOG_TOKEN`. The token needs the `Workers AI Metadata Read` permission. It is used only by the Worker to list models; it is never sent to the browser. The catalog is cached at the edge for one hour and filtered to Workers AI text-generation models.

### Gemini (optional fallback)

Add a Gemini API key as a Worker secret:

~~~bash
npx wrangler secret put GEMINI_API_KEY
~~~

Set `GEMINI_MODEL` in `wrangler.toml` to a model enabled for the Google AI Studio account. Optional comma-separated model fallbacks can be set with `GEMINI_FALLBACK_MODELS`.

## Provider routing

The Worker reads `AI_PROVIDER_ORDER`, a comma-separated list of provider names. The default is:

~~~toml
AI_PROVIDER_ORDER = "groq,cloudflare,gemini"
~~~

Providers that are not configured are skipped. If a configured provider returns an error, a network failure, or an empty response, the gateway tries the next configured provider. The response includes the provider and model that succeeded, but never exposes credentials.

This is failover, not guaranteed 24/7 availability. Provider outages, account quotas, model retirement, network issues, and Cloudflare service limits can still make every provider unavailable. The providers may also have different response quality and privacy terms.

## Prerequisites

- A Cloudflare account with Workers, Workers AI (if enabled), and KV.
- Node.js and npm.
- Wrangler CLI (use `npx wrangler`).
- At least one configured AI provider.

## Isolated Workers AI smoke test

This test runs the small `smoke-test.js` worker locally and connects only its AI binding to Cloudflare's remote Workers AI service. It does not deploy or change the production Worker, does not need the gateway KV namespace, and does not require a provider API key.

From the repository root:

~~~bash
cd ai-worker
npx wrangler dev --config wrangler.smoke.toml
~~~

Sign in to Cloudflare if Wrangler prompts you. In a second terminal, send one test prompt:

~~~bash
curl -sS http://127.0.0.1:8787/ \
  -H 'Content-Type: application/json' \
  --data '{"prompt":"Reply exactly: Gamma Workers AI is working."}'
~~~

A successful response has `"ok": true`, the model ID, and the generated reply. Stop the local server with Ctrl+C when finished. The inference request runs on Cloudflare and consumes Workers AI usage from the signed-in account; local development does not make inference free.

## 1. Configure provider order and models

Edit `wrangler.toml`:

- `AI_PROVIDER_ORDER`: automatic provider priority. Gemini is always moved to the end of automatic fallback.
- `GROQ_MODEL`: Groq model ID.
- `CLOUDFLARE_MODEL`: default Workers AI model ID.
- `CLOUDFLARE_ACCOUNT_ID`: Cloudflare account ID for the model catalog.
- `GEMINI_MODEL`: Gemini model ID.

The chat UI supports three modes: Auto (Groq → Cloudflare → Gemini), Manual (only the selected provider), and Manual + fallback (selected provider first, then the automatic order). The Cloudflare model selector is populated from the live account catalog. Provider API errors that indicate invalid client requests (for example HTTP 400 or 401) are not retried against another provider; transient errors, rate limits, server errors, and empty replies may trigger fallback.

Do not put API keys in `wrangler.toml`, frontend JavaScript, HTML, or Git.

## 2. Configure the rate limiter

The Worker uses a SQLite-backed Durable Object named `GammaRateLimiter`. Its `RATE_LIMITER` binding and SQLite export are declared in `wrangler.toml`.

For Termux, deploy directly through the Cloudflare API without Wrangler:

~~~bash
cd ai-worker
export ACCOUNT_ID="YOUR_CLOUDFLARE_ACCOUNT_ID"
export API_TOKEN="YOUR_WORKERS_SCRIPTS_READ_WRITE_TOKEN"
bash deploy-api.sh
~~~

The script reads the current Worker settings first, preserves existing non-secret bindings and all secret bindings, adds the Durable Object binding and declarative SQLite export. Cloudflare provisions the namespace on first deployment. It then checks `/health` and `/models`. Do not paste API tokens into chat or commit them.

The current policy is:
- 5 valid chat requests per IP per minute.
- 60 valid chat requests per IP per hour.
- Invalid JSON, invalid message shapes, and invalid provider modes are rejected before consuming quota.
- HTTP 429 responses include `Retry-After`.

Durable Objects serialize access to their own storage, and the limiter updates both counters in one storage transaction. This avoids the KV read/modify/write race in the previous implementation. The IP is SHA-256 hashed before it is used as the Durable Object name. Users sharing one public IP may share the same quota; this is an abuse-control mechanism, not user authentication.
## 3. Add provider secrets

Add only the keys for providers you intend to use:

~~~bash
npx wrangler secret put GROQ_API_KEY
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret put CLOUDFLARE_AI_CATALOG_TOKEN
~~~

The Workers AI binding does not require a provider API key. Paste secrets only into Wrangler's secure prompt. Never commit them.

## 4. Test locally

For local development, temporarily set `ALLOW_LOCAL_DEV = "true"` in `wrangler.toml`, then run:

~~~bash
npx wrangler dev
~~~

Set the frontend endpoint in `ai/config.js` to the local Worker URL, normally `http://localhost:8787`. Serve the static site on port 8000 so the local origin allow-list matches.

Before production, set `ALLOW_LOCAL_DEV = "false"` again.

## 5. Deploy

~~~bash
npx wrangler deploy
~~~

Test the health endpoint:

~~~bash
curl https://YOUR-WORKER-URL/health
~~~

The response reports which providers are configured and whether rate-limit KV is configured. It does not expose API keys. The status is `ready` when at least one provider and the KV binding are configured.

## Website analytics endpoint

The Worker exposes a read-only `GET /analytics?days=365` endpoint for the Gamma Linux website. It proxies Open Domains Analytics so the API token never reaches browser JavaScript.

1. Create an Open Domains API token with the `analytics:read` permission for `gamma-linux.is-local.org`.
2. Add it as a Cloudflare Worker secret:

~~~bash
npx wrangler secret put OPEN_DOMAINS_API_TOKEN
~~~

3. Paste the token only into Wrangler's secure prompt. Never put it in this repository, HTML, or frontend JavaScript.
4. Deploy the updated Worker using `npx wrangler deploy`.

The endpoint supports 30-day and 365-day reporting windows, uses the Africa/Algiers timezone, and caches upstream responses for five minutes. Production CORS remains restricted to the Gamma Linux website origin.

## 6. Connect the website

Edit `ai/config.js` and set `endpoint` to the deployed Worker base URL, without a trailing slash. The endpoint is public configuration; provider keys remain Worker secrets.

## Security and privacy notes

- Production CORS accepts only `https://gamma-linux.is-local.org`.
- Keep the `RATE_LIMITER` Durable Object binding configured before enabling public traffic.
- Provider API keys are only read by the Worker.
- Chat history is kept only in the browser tab memory and is cleared on refresh or when the page is closed.
- A SHA-256 hash derived from the client IP identifies a rate-limiter Durable Object; chat text is not stored in its storage.
- Each provider has its own data handling, retention, and privacy terms. Review them before routing public user prompts to that provider.
- Do not send passwords, private keys, or sensitive personal data.
- The assistant provides guidance only. It cannot execute commands on a user's computer.

## Knowledge sources

The Worker retrieves and ranks relevant chunks from:

- Gamma Linux README.md
- Gamma Linux CONTRIBUTING.md
- `ai/knowledge/linux-basics.md`
- `ai/knowledge/debian-system.md`
- `ai/knowledge/desktop-hardware.md`
- `ai/knowledge/gamma-project.md`
- The latest published GitHub release notes and asset names

The retrieval system uses lightweight keyword matching, not a vector database. It can be upgraded later without changing the chat interface.
