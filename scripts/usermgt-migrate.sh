#!/usr/bin/env sh
# Apply usermgt SQL migrations via Wrangler D1
# Usage:
#   sh scripts/usermgt-migrate.sh              # remote (default)
#   sh scripts/usermgt-migrate.sh --local
set -eu
ROOT="$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

MODE="--remote"
[ "${1:-}" = "--local" ] && MODE="--local"

DB_NAME="${USERMGT_D1_NAME:-webui}"

echo "usermgt → wrangler d1 migrations apply $DB_NAME $MODE"
# Project root migrations (includes products + usermgt deltas)
npx wrangler d1 migrations apply "$DB_NAME" $MODE

echo "Done. Optional seed: bun run db:seed"
