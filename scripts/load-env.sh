#!/usr/bin/env sh
# Load .env into the current shell (exports only KEY=value lines).
# Usage: . scripts/load-env.sh

ROOT="$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)"
ENV_FILE="${ENV_FILE:-$ROOT/.env}"

if [ ! -f "$ENV_FILE" ]; then
  echo "load-env: missing $ENV_FILE" >&2
  return 1 2>/dev/null || exit 1
fi

set -a
# shellcheck disable=SC1090
. "$ENV_FILE"
set +a
