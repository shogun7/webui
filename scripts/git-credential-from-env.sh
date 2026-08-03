#!/bin/sh
# Git credential helper — GITHUB_USERNAME / GITHUB_TOKEN from .env
# Setup: git config --local credential.helper "$PWD/scripts/git-credential-from-env.sh"

ROOT="$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)"

read_var() {
  key="$1"
  [ -f "$ROOT/.env" ] || return 1
  awk -F= -v k="$key" '
    $0 !~ /^[[:space:]]*#/ && $1 == k {
      sub(/^[^=]*=/, "", $0)
      gsub(/^["'\'']|["'\'']$/, "", $0)
      print $0
      exit
    }
  ' "$ROOT/.env"
}

case "$1" in
  get)
    protocol="" host=""
    while IFS= read -r line; do
      [ -z "$line" ] && break
      case "$line" in
        protocol=*) protocol="${line#protocol=}" ;;
        host=*) host="${line#host=}" ;;
      esac
    done
    if [ "$protocol" = "https" ] && [ "$host" = "github.com" ]; then
      token="$(read_var GITHUB_TOKEN)"
      [ -n "$token" ] || exit 0
      user="$(read_var GITHUB_USERNAME)"
      [ -n "$user" ] || user="x-access-token"
      printf 'username=%s\npassword=%s\n' "$user" "$token"
    fi
    ;;
  store | erase) ;;
  *) exit 1 ;;
esac
