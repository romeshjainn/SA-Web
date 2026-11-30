#!/usr/bin/env bash
# Restore (or verify) an encrypted dump produced by scripts/backup-db.sh.
#
#   AGE_IDENTITY=~/vault-backup.key scripts/restore-db.sh <file.dump.age> --verify
#   AGE_IDENTITY=~/vault-backup.key TARGET_DB_URL=postgresql://... scripts/restore-db.sh <file.dump.age> --yes
#
# --verify  decrypts the archive and checks its table of contents and checksum. Touches no database.
# --yes     restores DATA into TARGET_DB_URL. The target must already have the schema: a fresh Supabase
#           project (or `supabase start`) with `supabase db push` applied. Existing rows with the same
#           keys make the restore fail and roll back (it runs in a single transaction).
set -euo pipefail
umask 077

fail() {
  echo "restore-db: $*" >&2
  exit 1
}

usage() {
  sed -n '2,10p' "$0" | sed 's/^# \{0,1\}//'
  exit 2
}

[[ $# -eq 2 ]] || usage
archive="$1"
mode="$2"
[[ "$mode" == "--verify" || "$mode" == "--yes" ]] || usage
[[ -f "$archive" ]] || fail "archive not found: $archive"

for tool in age pg_restore sha256sum; do
  command -v "$tool" >/dev/null 2>&1 || fail "required tool '$tool' is not installed"
done
[[ -n "${AGE_IDENTITY:-}" && -f "${AGE_IDENTITY}" ]] || fail "AGE_IDENTITY must point to the age private key file"
if [[ "$mode" == "--yes" ]]; then
  command -v psql >/dev/null 2>&1 || fail "required tool 'psql' is not installed"
  [[ -n "${TARGET_DB_URL:-}" ]] || fail "TARGET_DB_URL is not set"
  if [[ -n "${SUPABASE_DB_URL:-}" && "${SUPABASE_DB_URL}" == "${TARGET_DB_URL}" ]]; then
    fail "TARGET_DB_URL equals SUPABASE_DB_URL; restore into a separate project and switch over instead"
  fi
fi

checksum="${archive}.sha256"
if [[ -f "$checksum" ]]; then
  (cd "$(dirname "$archive")" && sha256sum --check --status "$(basename "$checksum")") ||
    fail "checksum mismatch: the archive is corrupted or was modified"
  echo "restore-db: checksum OK"
else
  echo "restore-db: warning: no ${checksum##*/} next to the archive, skipping checksum" >&2
fi

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
dump="${work}/vault.dump"
age --decrypt --identity "$AGE_IDENTITY" --output "$dump" "$archive" || fail "decryption failed (wrong key or damaged file)"
pg_restore --list "$dump" >"${work}/toc.full" || fail "archive is not a valid pg_dump custom archive"

for table in vault_keyring vault_items attachments shares; do
  grep -Eq "TABLE DATA public \"?${table}\"? " "${work}/toc.full" || fail "archive has no data entry for public.${table}"
done
echo "restore-db: archive OK ($(grep -c ';' "${work}/toc.full" || true) TOC lines)"

if [[ "$mode" == "--verify" ]]; then
  exit 0
fi

# Skip rows the target already owns (auth migration bookkeeping), live session state (older dumps may
# contain it; restoring it would revive signed-out or revoked sessions) and all storage.* rows: buckets
# come from our migrations, and objects are recreated when the storage backup is uploaded (OPERATIONS.md).
grep -Ev 'TABLE DATA (auth "?(schema_migrations|sessions|refresh_tokens|one_time_tokens|flow_state|mfa_challenges)"?|storage) ' \
  "${work}/toc.full" >"${work}/toc.restore"

PGOPTIONS="-c session_replication_role=replica" pg_restore \
  --dbname="$TARGET_DB_URL" \
  --data-only \
  --no-owner \
  --no-privileges \
  --single-transaction \
  --exit-on-error \
  --use-list="${work}/toc.restore" \
  "$dump"

echo "restore-db: data restored. Row counts in the target:"
psql "$TARGET_DB_URL" --no-psqlrc --tuples-only --no-align --variable ON_ERROR_STOP=1 <<'SQL'
select 'auth.users=' || count(*) from auth.users;
select 'vault_keyring=' || count(*) from public.vault_keyring;
select 'vault_items=' || count(*) from public.vault_items;
select 'attachments=' || count(*) from public.attachments;
select 'shares=' || count(*) from public.shares;
select 'storage.objects=' || count(*) from storage.objects;
SQL
