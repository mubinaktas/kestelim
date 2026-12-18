#!/usr/bin/env bash
# Local verification without CI (docs/KARARLAR.md K-172): the same API checks as .github/workflows/ci.yml,
# plus "is the committed OpenAPI contract up to date". Run from anywhere: `make verify` or `scripts/verify.sh`.
#
#   scripts/verify.sh              full API run: lint, typecheck, tests (real PostgreSQL), build, migration drift, OpenAPI
#   scripts/verify.sh --quick      lint + typecheck + tests without a database (fast inner loop)
#   scripts/verify.sh --admin      also the admin panel: typecheck, unit tests, build
#   scripts/verify.sh --audit      also `npm audit --omit=dev --audit-level=high` (needs the npm registry)
#
# Needs: node + npm (deps installed with `npm ci`). Full run needs TEST_DATABASE_URL pointing at a PostgreSQL
# server where the user may CREATE DATABASE (e.g. postgresql://postgres:postgres@localhost:5432/postgres, or
# `npm run dev:infra`). TEST_REDIS_URL is optional (BullMQ tests run only with it, as in CI).
# Nothing here reads .env files or real secrets: the OpenAPI export gets random throwaway values.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
API="$ROOT/apps/api"
QUICK=0 ADMIN=0 AUDIT=0
for arg in "$@"; do
  case "$arg" in
    --quick) QUICK=1 ;;
    --admin) ADMIN=1 ;;
    --audit) AUDIT=1 ;;
    -h | --help) sed -n '2,14p' "$0"; exit 0 ;;
    *) echo "unknown option: $arg (see --help)" >&2; exit 2 ;;
  esac
done

RESULTS=()
FAILED=0
step() { # step <name> <command...>
  local name="$1"; shift
  local start=$SECONDS
  printf '\n\033[1m▶ %s\033[0m\n' "$name"
  if "$@"; then
    RESULTS+=("✔ $name ($((SECONDS - start)) s)")
  else
    RESULTS+=("✘ $name ($((SECONDS - start)) s)")
    FAILED=1
  fi
}
summary() {
  printf '\n\033[1mÖzet\033[0m\n'
  printf '  %s\n' "${RESULTS[@]}"
  if [ "$FAILED" -ne 0 ]; then echo "Doğrulama BAŞARISIZ."; else echo "Doğrulama tamam."; fi
}

if [ ! -d "$ROOT/node_modules" ]; then
  echo "node_modules yok: önce depo kökünde 'npm ci' çalıştırın." >&2
  exit 2
fi

if [ "$QUICK" -eq 0 ] && [ -z "${TEST_DATABASE_URL:-}" ]; then
  cat >&2 <<'MSG'
TEST_DATABASE_URL tanımlı değil. Tam doğrulama gerçek PostgreSQL ister (entegrasyon testleri + migration kayması):
  TEST_DATABASE_URL=postgresql://kullanici:parola@localhost:5432/postgres make verify
Veritabanısız hızlı tur için: make verify-quick
MSG
  exit 2
fi

# Throwaway, random values for the OpenAPI export (it boots the app but never connects to the database).
throwaway() { node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))"; }

drift_check() {
  local db="kestelim_verify_$(node -e "process.stdout.write(require('node:crypto').randomBytes(4).toString('hex'))")"
  local admin_url="$TEST_DATABASE_URL"
  local url
  url="$(node -e "const u=new URL(process.argv[1]); u.pathname='/$db'; process.stdout.write(u.toString())" "$admin_url")"
  local rc=0
  (cd "$API" && echo "CREATE DATABASE \"$db\";" | DATABASE_URL="$admin_url" npx prisma db execute --stdin >/dev/null) || return 1
  (cd "$API" && DATABASE_URL="$url" npx prisma migrate deploy && \
    DATABASE_URL="$url" npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --exit-code) || rc=1
  (cd "$API" && echo "DROP DATABASE IF EXISTS \"$db\" WITH (FORCE);" | DATABASE_URL="$admin_url" npx prisma db execute --stdin >/dev/null) || true
  return $rc
}

openapi_check() {
  (cd "$API" && DATABASE_URL="postgresql://openapi:export@127.0.0.1:1/none" \
    JWT_ACCESS_SECRET="$(throwaway)" OTP_PEPPER="$(throwaway)" TOTP_ENCRYPTION_KEY="$(throwaway)" \
    npm run -s openapi:export) || return 1
  if ! git -C "$ROOT" diff --quiet -- packages/api-contract/openapi.json; then
    echo "packages/api-contract/openapi.json koddan farklıydı ve yeniden üretildi; değişikliği commit edin:" >&2
    git -C "$ROOT" diff --stat -- packages/api-contract/openapi.json >&2
    return 1
  fi
}

api_tests() {
  if [ "$QUICK" -eq 1 ]; then
    (cd "$API" && env -u TEST_DATABASE_URL -u TEST_REDIS_URL -u REQUIRE_DB_TESTS npm test --silent)
  else
    (cd "$API" && REQUIRE_DB_TESTS=1 npm test --silent)
  fi
}

[ "$AUDIT" -eq 1 ] && step "npm audit (üretim bağımlılıkları, high+)" npm --prefix "$ROOT" audit --omit=dev --audit-level=high
step "API: prisma generate + validate" bash -c "cd '$API' && npm run -s prisma:generate >/dev/null && DATABASE_URL=postgresql://v:v@127.0.0.1:1/v npx prisma validate >/dev/null"
step "API: lint" bash -c "cd '$API' && npm run -s lint"
step "API: typecheck" bash -c "cd '$API' && npm run -s typecheck"
step "API: testler$([ "$QUICK" -eq 1 ] && echo ' (veritabanısız)' || echo ' (gerçek PostgreSQL)')" api_tests
if [ "$QUICK" -eq 0 ]; then
  step "API: build" bash -c "cd '$API' && npm run -s build >/dev/null"
  step "API: migration kayması (boş veritabanına deploy + diff)" drift_check
  step "API: OpenAPI sözleşmesi güncel" openapi_check
fi
if [ "$ADMIN" -eq 1 ]; then
  step "Panel: typecheck" npm --prefix "$ROOT" run -s typecheck -w apps/admin
  step "Panel: birim testleri" npm --prefix "$ROOT" test -s -w apps/admin
  step "Panel: build" bash -c "cd '$ROOT' && npm run -s build -w apps/admin >/dev/null"
fi
if command -v gitleaks >/dev/null 2>&1 && [ "$QUICK" -eq 0 ]; then
  step "gitleaks (çalışma ağacı)" gitleaks detect --source "$ROOT" --no-banner --redact
fi

summary
exit "$FAILED"
