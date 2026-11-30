# Gamma AI Gateway v0.1

Cloudflare Worker backend for the Gamma Linux website assistant.

## Architecture

- Static frontend: GitHub Pages at https://gamma-linux.is-local.org/ai/
- Gateway: this Cloudflare Worker
- AI provider: Google Gemini API
- Knowledge retrieval: Gamma repository documents, latest published release notes, and curated Debian/Linux notes
- Conversation memory: browser session only; the Worker does not persist chat history

The browser never receives the Gemini API key.

## Prerequisites

- A Cloudflare account with Workers and KV enabled.
- A Google Gemini API key from Google AI Studio.
- Node.js and npm.
- Wrangler CLI (use npx wrangler).

## 1. Configure the model

Edit wrangler.toml and replace SET_YOUR_GEMINI_MODEL with a model ID currently available in your Google AI Studio account.

Do not put the API key in wrangler.toml, frontend JavaScript, HTML, or Git.

## 2. Create the rate-limit KV namespace

From this directory:

~~~bash
npx wrangler kv namespace create RATE_LIMIT_KV
~~~

Copy the returned namespace ID into wrangler.toml, then uncomment:

~~~toml
[[kv_namespaces]]
binding = "RATE_LIMIT_KV"
id = "YOUR_CLOUDFLARE_KV_NAMESPACE_ID"
~~~

The /chat endpoint deliberately stays disabled until this binding exists. The current limit is 10 requests per IP per 10 minutes. KV read/modify/write rate limiting is approximate under simultaneous requests; it is an abuse barrier, not an authentication system.

## 3. Add the API key as a Worker secret

~~~bash
npx wrangler secret put GEMINI_API_KEY
~~~

Paste the key when prompted. Never commit it.

## 4. Test locally

For local development, temporarily set ALLOW_LOCAL_DEV = "true" in wrangler.toml, then run:

~~~bash
npx wrangler dev
~~~

Set the frontend endpoint in ai/config.js to the local Worker URL, normally http://localhost:8787. Serve the static site on port 8000 so the local origin allow-list matches.

Before production, set ALLOW_LOCAL_DEV = "false" again.

## 5. Deploy

~~~bash
npx wrangler deploy
~~~

Wrangler prints the deployed workers.dev URL. Test:

~~~bash
curl https://YOUR-WORKER-URL/health
~~~

The health response must show status: ready before the chat can work.

## 6. Connect the website

Edit ai/config.js and set endpoint to the deployed Worker base URL, without a trailing slash:

~~~js
window.GAMMA_AI_CONFIG = {
  endpoint: "https://YOUR-WORKER-URL"
};
~~~

Commit that public URL to GitHub. It is not a secret. The Gemini API key remains a Worker secret.

## Security notes

- Production CORS accepts only https://gamma-linux.is-local.org.
- Keep the KV rate-limit binding configured before enabling public traffic.
- The API key is only read by the Worker.
- Chat history is kept only in the browser tab memory and is cleared on refresh or when the page is closed.
- A SHA-256 hash derived from the client IP is stored in the rate-limit KV for up to 10 minutes; chat text is not stored there.
- Cloudflare and Google may process request metadata/content under their own service terms. Do not send passwords, private keys, or sensitive personal data.
- The assistant provides guidance only. It cannot execute commands on a user's computer.
- Review provider quotas, privacy terms, and model availability before launch.

## Knowledge sources

The Worker retrieves and ranks relevant chunks from:

- Gamma Linux README.md
- Gamma Linux CONTRIBUTING.md
- ai/knowledge/linux-basics.md
- The latest published GitHub release notes and asset names

The technical notes link to Debian and upstream Linux documentation. This first version uses lightweight keyword retrieval, not a vector database. It can be upgraded later without changing the chat interface.
