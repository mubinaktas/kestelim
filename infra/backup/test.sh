#!/usr/bin/env bash
# Self-test for backup.sh / restore.sh failure paths (K-105). Needs a local PostgreSQL:
#   ADMIN_DATABASE_URL=postgresql://user:pass@localhost:5432/postgres ./test.sh
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
: "${ADMIN_DATABASE_URL:?}"
work="$(mktemp -d)"; chmod 700 "$work"
db="kestelim_backup_test_$$"
url="$(python3 -c 'import sys,urllib.parse as u; p=u.urlsplit(sys.argv[1]); print(u.urlunsplit(p._replace(path="/"+sys.argv[2])))' "$ADMIN_DATABASE_URL" "$db")"
cleanup() { psql "$ADMIN_DATABASE_URL" -qc "DROP DATABASE IF EXISTS \"$db\"" >/dev/null 2>&1 || true; psql "$ADMIN_DATABASE_URL" -qc "DROP DATABASE IF EXISTS \"${db}_r\"" >/dev/null 2>&1 || true; rm -rf "$work"; }
trap cleanup EXIT
pass=0
ok() { echo "ok - $1"; pass=$((pass + 1)); }
fail() { echo "FAIL - $1" >&2; exit 1; }

age-keygen -o "$work/k1" 2>/dev/null; age-keygen -y "$work/k1" > "$work/k1.pub"
age-keygen -o "$work/k2" 2>/dev/null
psql "$ADMIN_DATABASE_URL" -qc "CREATE DATABASE \"$db\""
psql "$url" -qc "CREATE TABLE t (id int primary key, phone text); INSERT INTO t SELECT g, '+90539' || g FROM generate_series(1, 500) g;"

export BACKUP_DATABASE_URL="$url" BACKUP_DIR="$work/out" AGE_RECIPIENTS_FILE="$work/k1.pub"

if AGE_RECIPIENTS_FILE="$work/k1" "$here/backup.sh" >/dev/null 2>&1; then fail "accepted a private key as recipient"; fi
ok "refuses a private key on the backup host"

"$here/backup.sh" >/dev/null
f="$(ls -1t "$work/out"/kestelim-*.dump.age | head -n 1)"
[[ -f "$f.sha256" ]] && ok "writes dump + checksum" || fail "no checksum"
if grep -qa '+905391' "$f"; then fail "plain text visible in the encrypted dump"; fi
ok "dump is encrypted (no plain phone numbers inside)"
[[ "$(stat -c %a "$f")" == "600" ]] && ok "dump is private (0600)" || fail "dump mode $(stat -c %a "$f")"

psql "$ADMIN_DATABASE_URL" -qc "CREATE DATABASE \"${db}_r\""
r_url="${url}_r"
if AGE_IDENTITY_FILE="$work/k2" "$here/restore.sh" "$f" "$r_url" >/dev/null 2>&1; then fail "restored with the wrong key"; fi
ok "wrong private key cannot restore"
if AGE_IDENTITY_FILE="$work/k1" "$here/restore.sh" "$f" "$url" >/dev/null 2>&1; then fail "restored over a non-empty database"; fi
ok "refuses a non-empty target"

cp "$f" "$work/tampered.dump.age"; cp "$f.sha256" "$work/tampered.dump.age.sha256"
sed -i "s/$(basename "$f")/tampered.dump.age/" "$work/tampered.dump.age.sha256"
printf 'x' >> "$work/tampered.dump.age"
if AGE_IDENTITY_FILE="$work/k1" "$here/restore.sh" "$work/tampered.dump.age" "$r_url" >/dev/null 2>&1; then fail "restored a tampered file"; fi
ok "refuses a file whose checksum does not match"

AGE_IDENTITY_FILE="$work/k1" "$here/restore.sh" "$f" "$r_url" >/dev/null
[[ "$(psql "$r_url" -tAc 'select count(*) from t')" == "500" ]] && ok "restores every row" || fail "row count"

touch -d '40 days ago' "$f" "$f.sha256"
sleep 1
"$here/backup.sh" >/dev/null
[[ ! -e "$f" && ! -e "$f.sha256" ]] && ok "prunes dumps older than 30 days" || fail "old dump kept"
[[ "$(ls -1 "$work/out"/kestelim-*.dump.age | wc -l)" == "1" ]] && ok "keeps the new one" || fail "new dump missing"

echo "$pass checks passed"
