#!/usr/bin/env bash
# OWASP ZAP scan of a LOCAL KESTELİM API (docs/GUVENLIK-TARAMASI.md, K-123).
#   ZAP_HOME=/path/to/ZAP_2.16.1 JWT_ACCESS_SECRET=<local secret> ZAP_DATABASE_URL=postgresql://…/kestelim_zaptest \
#     infra/zap/run-local.sh [guest citizen admin]
# The API must already run against ZAP_DATABASE_URL (a throwaway database: the active scan writes junk).
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
repo="$(cd "$here/../.." && pwd)"
: "${ZAP_HOME:?set ZAP_HOME to the unpacked ZAP directory (contains zap.sh)}"
: "${ZAP_DATABASE_URL:?set ZAP_DATABASE_URL (database name must contain zap or test)}"
target="${ZAP_TARGET:-http://localhost:3000}"
case "$target" in
  http://localhost:*|http://127.0.0.1:*) ;;
  *) [ "${ZAP_ALLOW_REMOTE:-}" = "yes-this-is-a-throwaway-env" ] || { echo "refusing to scan non-local target $target" >&2; exit 2; } ;;
esac
roles=("$@"); [ ${#roles[@]} -gt 0 ] || roles=(guest citizen admin)

curl -fsS "$target/health" >/dev/null || { echo "API not reachable at $target" >&2; exit 2; }

export ZAP_TARGET="$target"
contract="$repo/packages/api-contract/openapi.json"
export ZAP_ACTIVE_MINUTES="${ZAP_ACTIVE_MINUTES:-30}"
export ZAP_REPORT_DIR="${ZAP_REPORT_DIR:-$here/reports}"
mkdir -p "$ZAP_REPORT_DIR"

for role in "${roles[@]}"; do
  export ZAP_ROLE="$role"
  # Re-seed per role: an earlier run may have deactivated or demoted a fixture user.
  psql "$ZAP_DATABASE_URL" -q -f "$here/seed-zap.sql"
  zdir="$(mktemp -d)"
  if [ "$role" = guest ]; then
    export ZAP_AUTH_HEADER="X-Zap-Role" ZAP_AUTH_VALUE="guest" ZAP_OPENAPI="$contract"
  else
    node "$here/filter-openapi.mjs" "$contract" "$zdir/openapi.json"
    export ZAP_OPENAPI="$zdir/openapi.json"
    : "${JWT_ACCESS_SECRET:?JWT_ACCESS_SECRET of the local API is required for $role}"
    export ZAP_AUTH_HEADER="Authorization" ZAP_AUTH_VALUE="Bearer $(node "$here/token.mjs" "$role")"
  fi
  echo "== ZAP $role → $ZAP_REPORT_DIR/zap-$role.{html,json}"
  # $zdir: fresh, throwaway ZAP home per run so no state leaks between roles.
  # ZAP validates numeric job parameters before it expands ${VARS}, so the plan is rendered first.
  perl -pe 's/\$\{(ZAP_[A-Z_]+)\}/exists $ENV{$1} ? $ENV{$1} : die "unset $1\n"/ge' "$here/plan.yaml" > "$zdir/plan.yaml"
  "$ZAP_HOME/zap.sh" -cmd -dir "$zdir" -config api.disablekey=true -autorun "$zdir/plan.yaml" || echo "ZAP exited with $? for $role (see report)"
  rm -rf "$zdir"
done

reports=(); for role in "${roles[@]}"; do [ -f "$ZAP_REPORT_DIR/zap-$role.json" ] && reports+=("$ZAP_REPORT_DIR/zap-$role.json"); done
[ ${#reports[@]} -gt 0 ] || { echo "no reports written" >&2; exit 1; }
node "$here/summarize.mjs" "${reports[@]}"
