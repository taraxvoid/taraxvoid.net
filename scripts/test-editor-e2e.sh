#!/bin/sh
# Signed-in editor e2e: wipes the local D1 so Emdash's setup wizard runs and
# points the built Worker at the local origin. (Emdash derives the passkey's
# relying-party id from EMDASH_SITE_URL, and `astro preview` uses the vars
# baked into the built config, not .dev.vars, so patch dist directly.)
set -e
PORT=4243
CONFIG=dist/server/wrangler.json
rm -rf .wrangler/state
# With `secrets` in wrangler.jsonc, wrangler lets a variable from the environment
# win over `vars`, and the build keeps the value it saw: set it for both.
export EMDASH_SITE_URL="http://localhost:$PORT"
trap 'rm -rf .wrangler/state' EXIT
aube run build
jq --arg url "$EMDASH_SITE_URL" '.vars.EMDASH_SITE_URL = $url' "$CONFIG" > "$CONFIG.tmp"
mv "$CONFIG.tmp" "$CONFIG"
EDITOR_E2E=1 PLAYWRIGHT_TEST_PORT="$PORT" \
    aube exec playwright test test/e2e/editor-storage.spec.ts --project=desktop-chrome "$@"
