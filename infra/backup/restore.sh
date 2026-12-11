#!/usr/bin/env bash
# KESTELİM — restore an encrypted backup into an EMPTY database (docs/RUNBOOK.md, K-105).
#
#   restore.sh <backup.dump.age> <target database url>
#   AGE_IDENTITY_FILE   age PRIVATE key (kept offline by the key custodian; bring it only for the restore)
#
# Refuses a target that already has tables: restoring over live data is never a one-liner.
set -euo pipefail
umask 077

file="${1:?usage: restore.sh <backup.dump.age> <target database url>}"
target="${2:?usage: restore.sh <backup.dump.age> <target database url>}"
: "${AGE_IDENTITY_FILE:?set AGE_IDENTITY_FILE (private key)}"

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
age --decrypt --identity "$AGE_IDENTITY_FILE" "$file" \
  | pg_restore --no-owner --no-privileges --exit-on-error --single-transaction --dbname="$target"
echo "restore ok into target ($(( $(date +%s) - started ))s)"
