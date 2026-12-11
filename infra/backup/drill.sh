#!/usr/bin/env bash
# KESTELİM — restore drill (CLAUDE.md §10.2: weekly). Backs up SOURCE, restores into a fresh
# scratch database, compares every table's row count and the migration history, then drops it.
#
#   SOURCE_DATABASE_URL   database to back up (production: a read replica is fine)
#   ADMIN_DATABASE_URL    a connection that may CREATE/DROP DATABASE (for the scratch db)
#   AGE_RECIPIENTS_FILE, AGE_IDENTITY_FILE   the key pair under test (proves the custodian's key works)
#   BACKUP_DIR            where the drill's backup goes (default: a temp dir, removed afterwards)
#
# Exit 0 only if every table matches. Prints a short report to paste into docs/RUNBOOK.md.
set -euo pipefail
umask 077
here="$(cd "$(dirname "$0")" && pwd)"

: "${SOURCE_DATABASE_URL:?}"; : "${ADMIN_DATABASE_URL:?}"; : "${AGE_RECIPIENTS_FILE:?}"; : "${AGE_IDENTITY_FILE:?}"
own_dir=0
if [[ -z "${BACKUP_DIR:-}" ]]; then BACKUP_DIR="$(mktemp -d)"; own_dir=1; fi
scratch="kestelim_drill_$(date -u +%Y%m%d%H%M%S)"
scratch_url="$(python3 -c 'import sys,urllib.parse as u; p=u.urlsplit(sys.argv[1]); print(u.urlunsplit(p._replace(path="/"+sys.argv[2])))' "$ADMIN_DATABASE_URL" "$scratch")"

cleanup() {
  psql "$ADMIN_DATABASE_URL" -qc "DROP DATABASE IF EXISTS \"$scratch\"" >/dev/null 2>&1 || true
  if [[ $own_dir == 1 ]]; then rm -rf "$BACKUP_DIR"; fi
}
trap cleanup EXIT

counts() {
  psql "$1" -tA -F' ' <<'SQL'
SELECT format('%s %s', table_name,
  (xpath('/row/c/text()', query_to_xml(format('select count(*) as c from %I.%I', table_schema, table_name), false, true, '')))[1]::text)
FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE' ORDER BY table_name;
SELECT format('~migrations %s', string_agg(migration_name, ',' ORDER BY migration_name)) FROM _prisma_migrations WHERE finished_at IS NOT NULL;
SQL
}

t0=$(date +%s)
BACKUP_DATABASE_URL="$SOURCE_DATABASE_URL" BACKUP_DIR="$BACKUP_DIR" RETENTION_DAYS=36500 "$here/backup.sh"
file="$(ls -1t "$BACKUP_DIR"/kestelim-*.dump.age | head -n 1)"
t1=$(date +%s)
before="$(counts "$SOURCE_DATABASE_URL")"

psql "$ADMIN_DATABASE_URL" -qc "CREATE DATABASE \"$scratch\""
AGE_IDENTITY_FILE="$AGE_IDENTITY_FILE" "$here/restore.sh" "$file" "$scratch_url"
t2=$(date +%s)
after="$(counts "$scratch_url")"

tables=$(grep -vc '^~' <<<"$before" || true)
rows=$(grep -v '^~' <<<"$before" | awk '{s+=$2} END {print s+0}')
echo "---- drill report ($(date -u +%Y-%m-%dT%H:%MZ)) ----"
echo "backup file:   $(basename "$file"), $(stat -c %s "$file") bytes, $((t1 - t0))s"
echo "restore:       $((t2 - t1))s into scratch database"
echo "tables:        $tables, rows: $rows"
if [[ "$before" == "$after" ]]; then
  echo "result:        OK — every table's row count and the migration history match"
else
  echo "result:        MISMATCH"
  diff <(echo "$before") <(echo "$after") || true
  exit 1
fi
