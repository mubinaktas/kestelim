#!/usr/bin/env bash
# KESTELİM — restore an encrypted backup into an EMPTY database (docs/RUNBOOK.md, K-105).
#
#   restore.sh <backup.dump.age> <target database url>
#   AGE_IDENTITY_FILE   age PRIVATE key (kept offline by the key custodian; bring it only for the restore)
#   RESTORE_SKIP_EXTENSIONS  space-separated extensions NOT to recreate (default: pg_stat_statements). Monitoring-only
#                       extensions need a superuser; a restore role that may not create them would fail the whole
#                       single-transaction restore (found in the 2026-12-18 drill, docs/YEDEK-TATBIKAT.md). Required
#                       extensions (pg_trgm, K-111) are never skipped: pg_trgm is trusted, the database owner creates it.
#
# Refuses a target that already has tables: restoring over live data is never a one-liner.
set -euo pipefail
umask 077

file="${1:?usage: restore.sh <backup.dump.age> <target database url>}"
target="${2:?usage: restore.sh <backup.dump.age> <target database url>}"
: "${AGE_IDENTITY_FILE:?set AGE_IDENTITY_FILE (private key)}"
skip="${RESTORE_SKIP_EXTENSIONS-pg_stat_statements}"
for required in pg_trgm; do
  if [[ " $skip " == *" $required "* ]]; then echo "refusing: $required is required by the schema (K-111)" >&2; exit 5; fi
done

if [[ -f "$file.sha256" ]]; then
  (cd "$(dirname "$file")" && sha256sum --check --quiet "$(basename "$file").sha256") || { echo "checksum mismatch: $file" >&2; exit 3; }
else
  echo "warning: no checksum file next to $file" >&2
fi

tables=$(psql "$target" -tAc "select count(*) from information_schema.tables where table_schema = 'public'")
if [[ "$tables" != "0" ]]; then
  echo "refusing: target database already has $tables tables; restore into a new, empty database" >&2
  exit 4
fi

started=$(date +%s)
# Table of contents without the skipped extensions. The backup is decrypted twice (list, then data) so the plain dump
# never touches the disk; only this list (object names, no data) does.
list="$(mktemp)"; trap 'rm -f "$list"' EXIT
# pg_restore stops reading once it has the table of contents, so age may end with SIGPIPE (141): expected here.
set +o pipefail
age --decrypt --identity "$AGE_IDENTITY_FILE" "$file" | pg_restore --list > "$list.all"
st=("${PIPESTATUS[@]}")
set -o pipefail
if [[ ${st[1]} != 0 || ( ${st[0]} != 0 && ${st[0]} != 141 ) ]]; then
  echo "cannot read the backup (wrong key or damaged file): age=${st[0]} pg_restore=${st[1]}" >&2
  rm -f "$list.all"; exit 6
fi
mv "$list.all" "$list"
for ext in $skip; do
  if grep -Eq "(EXTENSION|COMMENT) - (EXTENSION )?$ext( |$)" "$list"; then
    grep -Ev "(EXTENSION|COMMENT) - (EXTENSION )?$ext( |$)" "$list" > "$list.f" && mv "$list.f" "$list"
    echo "note: extension $ext not recreated (RESTORE_SKIP_EXTENSIONS); a superuser may add it later" >&2
  fi
done
age --decrypt --identity "$AGE_IDENTITY_FILE" "$file" \
  | pg_restore --no-owner --no-privileges --exit-on-error --single-transaction --use-list="$list" --dbname="$target"
echo "restore ok into target ($(( $(date +%s) - started ))s)"
