#!/usr/bin/env bash
# Deploy Gamma AI Gateway directly through the Cloudflare API.
# Compatible with Termux; does not require Wrangler or local workerd.

set -Eeuo pipefail
umask 077

: "${ACCOUNT_ID:?Set ACCOUNT_ID in your shell}"
: "${API_TOKEN:?Set API_TOKEN in your shell}"

API_BASE="${CLOUDFLARE_API:-https://api.cloudflare.com/client/v4}"
SCRIPT_NAME="${WORKER_NAME:-gamma-ai-gateway}"
WORKER_URL="${WORKER_URL:-https://gamma-ai-gateway.takismartgamer123.workers.dev}"
COMPATIBILITY_DATE="2026-11-30"

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SOURCE_FILE="$ROOT_DIR/src/index.js"

for command in curl jq; do
  command -v "$command" >/dev/null 2>&1 || {
    printf 'Missing dependency: %s\n' "$command" >&2
    exit 1
  }
done

[[ -s "$SOURCE_FILE" ]] || {
  printf 'Worker source not found: %s\n' "$SOURCE_FILE" >&2
  exit 1
}

TMP_DIR="$(mktemp -d "${TMPDIR:-${PREFIX:-/tmp}}/gamma-deploy.XXXXXX")"
trap 'rm -rf "$TMP_DIR"' EXIT

# Keep the API token out of curl's process arguments and all logs.
CURL_CONFIG="$TMP_DIR/curl.conf"
printf 'header = "Authorization: Bearer %s"\n' "$API_TOKEN" > "$CURL_CONFIG"
printf 'header = "Accept: application/json"\n' >> "$CURL_CONFIG"
unset API_TOKEN

api_request() {
  curl --silent --show-error --config "$CURL_CONFIG" "$@"
}

API_ROOT="$API_BASE/accounts/$ACCOUNT_ID/workers/scripts/$SCRIPT_NAME"
SETTINGS_FILE="$TMP_DIR/settings.json"
SETTINGS_STATUS="$(api_request -o "$SETTINGS_FILE" -w '%{http_code}' "$API_ROOT/settings")"

if [[ "$SETTINGS_STATUS" != "200" ]] || ! jq -e '.success == true and (.result.bindings | type == "array")' "$SETTINGS_FILE" >/dev/null; then
  printf 'Could not read current Worker settings (HTTP %s).\n' "$SETTINGS_STATUS" >&2
  jq -r '.errors[]?.message // empty' "$SETTINGS_FILE" >&2 || true
  printf 'Check ACCOUNT_ID and token permissions: Workers Scripts Read + Write.\n' >&2
  exit 1
fi

# Preserve existing non-secret bindings (AI, KV, variables, etc.).
# Existing secret values are retained by Cloudflare using keep_bindings.
BINDINGS="$(jq -c '
  .result.bindings
  | map(select(.type != "secret_text" and .name != "RATE_LIMITER"))
' "$SETTINGS_FILE")"

if ! jq -e 'any(.[]; .type == "ai" and .name == "AI")' <<< "$BINDINGS" >/dev/null; then
  printf 'Safety check failed: existing AI binding named AI was not found. No deployment performed.\n' >&2
  exit 1
fi

DO_EXISTS=false
if jq -e '.result.exports.GammaRateLimiter.type == "durable-object" and .result.exports.GammaRateLimiter.storage == "sqlite"' "$SETTINGS_FILE" >/dev/null; then
  DO_EXISTS=true
fi

EXPORTS="$(jq -c '
  (.result.exports // {})
  + {"GammaRateLimiter": {"type": "durable-object", "storage": "sqlite"}}
' "$SETTINGS_FILE")"

COMPAT_DATE="$(jq -r '.result.compatibility_date // empty | .[0:10]' "$SETTINGS_FILE")"
COMPAT_DATE="${COMPAT_DATE:-$COMPATIBILITY_DATE}"
COMPAT_FLAGS="$(jq -c '.result.compatibility_flags // []' "$SETTINGS_FILE")"

# Add the DO binding while retaining existing KV and provider bindings.
METADATA_FILE="$TMP_DIR/metadata.json"
jq -n \
  --argjson bindings "$BINDINGS" \
  --arg compatibility_date "$COMPAT_DATE" \
  --argjson compatibility_flags "$COMPAT_FLAGS" \
  --argjson exports "$EXPORTS" \
  '{
    main_module: "index.js",
    compatibility_date: $compatibility_date,
    compatibility_flags: $compatibility_flags,
    bindings: ($bindings + [{
      type: "durable_object_namespace",
      name: "RATE_LIMITER",
      class_name: "GammaRateLimiter"
    }]),
    exports: $exports,
    keep_bindings: ["secret_text"]
  }' > "$METADATA_FILE"

# Preserve selected optional Worker settings when present.
jq -s '.[0] as $meta | .[1].result as $current |
  $meta
  + (if $current.logpush == null then {} else {logpush: $current.logpush} end)
  + (if $current.tags == null then {} else {tags: $current.tags} end)
  + (if $current.tail_consumers == null then {} else {tail_consumers: $current.tail_consumers} end)
  + (if $current.limits == null then {} else {limits: $current.limits} end)
  + (if $current.placement == null then {} else {placement: $current.placement} end)
  + (if $current.annotations == null then {} else {annotations: $current.annotations} end)
' "$METADATA_FILE" "$SETTINGS_FILE" > "$TMP_DIR/metadata.final.json"
mv "$TMP_DIR/metadata.final.json" "$METADATA_FILE"

printf '1/3 Uploading Gamma AI Gateway...\n'
UPLOAD_FILE="$TMP_DIR/upload.json"
UPLOAD_STATUS="$(api_request -X PUT \
  -F "metadata=@$METADATA_FILE;type=application/json" \
  -F "index.js=@$SOURCE_FILE;type=application/javascript+module" \
  -o "$UPLOAD_FILE" -w '%{http_code}' "$API_ROOT")"

if [[ "$UPLOAD_STATUS" != "200" ]] || ! jq -e '.success == true' "$UPLOAD_FILE" >/dev/null; then
  printf 'Deployment failed (HTTP %s).\n' "$UPLOAD_STATUS" >&2
  jq -r '.errors[]?.message // empty' "$UPLOAD_FILE" >&2 || true
  exit 1
fi
printf 'Deployment accepted.\n'

printf '2/3 Checking Worker health...\n'
HEALTH_FILE="$TMP_DIR/health.json"
HEALTH_STATUS="$(curl --silent --show-error -o "$HEALTH_FILE" -w '%{http_code}' "$WORKER_URL/health")"

if [[ "$HEALTH_STATUS" != "200" ]] ||
   ! jq -e '.status == "ready" and .rateLimitConfigured == true and .rateLimitPolicy.perMinute == 5 and .rateLimitPolicy.perHour == 60' "$HEALTH_FILE" >/dev/null; then
  printf 'Health check failed (HTTP %s). Response:\n' "$HEALTH_STATUS" >&2
  jq . "$HEALTH_FILE" >&2 2>/dev/null || cat "$HEALTH_FILE" >&2
  exit 1
fi
jq '{service, status, providers, rateLimitConfigured, rateLimitPolicy}' "$HEALTH_FILE"

printf '3/3 Checking model catalog...\n'
MODELS_FILE="$TMP_DIR/models.json"
MODELS_STATUS="$(curl --silent --show-error \
  -H 'Origin: https://gamma-linux.is-local.org' \
  -o "$MODELS_FILE" -w '%{http_code}' "$WORKER_URL/models")"

if [[ "$MODELS_STATUS" == "200" ]]; then
  jq '{count: (.models | length), cached, source}' "$MODELS_FILE" 2>/dev/null || {
    printf 'Models endpoint returned HTTP 200.\n'
  }
else
  printf 'Warning: /models returned HTTP %s; deployment and health check succeeded.\n' "$MODELS_STATUS"
fi

printf '\nGamma AI Gateway deployment and health check completed.\n'
if [[ "$DO_EXISTS" == "false" ]]; then
  printf 'SQLite Durable Object namespace was declared for first-time provisioning.\n'
else
  printf 'Existing SQLite Durable Object namespace was retained.\n'
fi
