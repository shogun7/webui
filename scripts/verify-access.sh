#!/usr/bin/env sh
# Verify GitHub + Cloudflare credentials from .env
set -eu
ROOT="$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)"
# shellcheck disable=SC1091
. "$ROOT/scripts/load-env.sh"

ok=0
fail=0

check() {
  name="$1"
  shift
  if "$@"; then
    echo "✓ $name"
    ok=$((ok + 1))
  else
    echo "✗ $name"
    fail=$((fail + 1))
  fi
}

echo "webui access check"
echo "──────────────────"

# Cloudflare API (account tokens → list accounts; user tokens also work here)
cf_code="$(curl -s -o /dev/null -w "%{http_code}" \
  -H "Authorization: Bearer ${CLOUDFLARE_API_TOKEN}" \
  "https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}" 2>/dev/null || echo 000)"
[ "$cf_code" = "200" ] \
  && check "Cloudflare API token + account" true \
  || check "Cloudflare API token + account (HTTP $cf_code)" false

# Wrangler CLI
if command -v wrangler >/dev/null 2>&1; then
  wrangler whoami >/dev/null 2>&1 \
    && check "Wrangler whoami" true \
    || check "Wrangler whoami" false
elif command -v npx >/dev/null 2>&1; then
  npx --yes wrangler whoami >/dev/null 2>&1 \
    && check "Wrangler whoami (npx)" true \
    || check "Wrangler whoami (npx)" false
else
  echo "· Wrangler not installed (skip whoami)"
fi

# GitHub token
gh_code="$(curl -s -o /dev/null -w "%{http_code}" \
  -H "Authorization: Bearer ${GITHUB_TOKEN}" \
  -H "Accept: application/vnd.github+json" \
  https://api.github.com/user 2>/dev/null || echo 000)"
[ "$gh_code" = "200" ] \
  && check "GitHub token" true \
  || check "GitHub token (HTTP $gh_code)" false

# Google client id shape (public id — no live OAuth call)
case "${GOOGLE_CLIENT_ID:-}" in
  *.apps.googleusercontent.com)
    check "Google client ID format" true
    ;;
  *)
    check "Google client ID format" false
    ;;
esac
[ -n "${GOOGLE_CLIENT_SECRET:-}" ] \
  && check "Google client secret set" true \
  || check "Google client secret set" false

echo "──────────────────"
echo "passed=$ok failed=$fail"
[ "$fail" -eq 0 ]
