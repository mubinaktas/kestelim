#!/usr/bin/env bash
# KESTELİM — encrypted PostgreSQL backup with retention (docs/RUNBOOK.md, K-105).
#
#   BACKUP_DATABASE_URL   postgresql://… (read-only role is enough)
#   BACKUP_DIR            where the encrypted dumps go (mounted, separate disk/bucket sync)
#   AGE_RECIPIENTS_FILE   age PUBLIC keys, one per line. The private key is NOT on this host.
#   RETENTION_DAYS        default 30 (CLAUDE.md §10.2)
#
# Output: kestelim-<UTC timestamp>.dump.age + .sha256. Plain-text dumps never touch the disk:
# pg_dump streams straight into age.
set -euo pipefail
umask 077

: "${BACKUP_DATABASE_URL:?set BACKUP_DATABASE_URL}"
: "${BACKUP_DIR:?set BACKUP_DIR}"
: "${AGE_RECIPIENTS_FILE:?set AGE_RECIPIENTS_FILE (public keys)}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"
[[ "$RETENTION_DAYS" =~ ^[0-9]+$ ]] || { echo "RETENTION_DAYS must be a number" >&2; exit 2; }
[[ -s "$AGE_RECIPIENTS_FILE" ]] || { echo "recipients file is empty: $AGE_RECIPIENTS_FILE" >&2; exit 2; }
if grep -q 'AGE-SECRET-KEY' "$AGE_RECIPIENTS_FILE"; then
  echo "refusing: $AGE_RECIPIENTS_FILE contains a PRIVATE key; only public keys belong on the backup host" >&2
  exit 2
fi

mkdir -p "$BACKUP_DIR"
stamp="$(date -u +%Y%m%dT%H%M%SZ)"
name="kestelim-${stamp}.dump.age"
tmp="$BACKUP_DIR/.${name}.partial"
trap 'rm -f "$tmp"' EXIT

started=$(date +%s)
# -Fc: compressed custom format (pg_restore can pick tables); no owners/privileges so it restores
# into any role. pipefail makes a pg_dump failure fail the whole pipe.
pg_dump --format=custom --no-owner --no-privileges --dbname="$BACKUP_DATABASE_URL" \
  | age --encrypt --recipients-file "$AGE_RECIPIENTS_FILE" --output "$tmp"
mv "$tmp" "$BACKUP_DIR/$name"
(cd "$BACKUP_DIR" && sha256sum "$name" > "$name.sha256")
trap - EXIT

size=$(stat -c %s "$BACKUP_DIR/$name")
echo "backup ok: $BACKUP_DIR/$name (${size} bytes, $(( $(date +%s) - started ))s)"

# Retention: delete encrypted dumps (and their checksums) older than RETENTION_DAYS, but never
# the newest one, even if the clock is wrong.
newest="$(ls -1t "$BACKUP_DIR"/kestelim-*.dump.age | head -n 1)"
find "$BACKUP_DIR" -maxdepth 1 -name 'kestelim-*.dump.age' -mtime +"$RETENTION_DAYS" -print0 |
  while IFS= read -r -d '' old; do
    [[ "$old" == "$newest" ]] && continue
    rm -f -- "$old" "$old.sha256"
    echo "pruned: $old"
  done
