#!/usr/bin/env bash
# Encrypted logical backup of the Vault database.
#
#   SUPABASE_DB_URL=postgresql://... AGE_RECIPIENTS="age1..." scripts/backup-db.sh [output-dir]
#
# The dump is streamed straight from pg_dump into age, so no plaintext dump ever touches disk.
# AGE_RECIPIENTS is one or more age public keys (space or newline separated). The matching private
# key must be kept offline; it is never needed (and must never be present) where this runs.
# Live session state (auth sessions, refresh tokens, one-time and flow tokens, MFA challenges) is
# left out on purpose: a restore must never bring back a session that was signed out or revoked.
set -euo pipefail
umask 077

fail() {
  echo "backup-db: $*" >&2
  exit 1
}

for tool in pg_dump age sha256sum; do
  command -v "$tool" >/dev/null 2>&1 || fail "required tool '$tool' is not installed"
done
[[ -n "${SUPABASE_DB_URL:-}" ]] || fail "SUPABASE_DB_URL is not set"
[[ -n "${AGE_RECIPIENTS:-}" ]] || fail "AGE_RECIPIENTS is not set (age public key, starts with age1)"

recipient_args=()
for recipient in ${AGE_RECIPIENTS}; do
  [[ "$recipient" =~ ^age1[0-9a-z]{58}$ ]] || fail "AGE_RECIPIENTS contains a value that is not an age public key"
  recipient_args+=(-r "$recipient")
done

out_dir="${1:-backups}"
mkdir -p "$out_dir"
stamp="$(date -u +%Y%m%dT%H%M%SZ)"
name="vault-db-${stamp}.dump.age"
target="${out_dir}/${name}"
partial="${target}.partial"
trap 'rm -f "$partial"' EXIT

pg_dump \
  --dbname="$SUPABASE_DB_URL" \
  --format=custom \
  --compress=9 \
  --no-owner \
  --no-privileges \
  --quote-all-identifiers \
  --schema=public \
  --schema=auth \
  --schema=storage \
  --exclude-table-data='auth.sessions' \
  --exclude-table-data='auth.refresh_tokens' \
  --exclude-table-data='auth.one_time_tokens' \
  --exclude-table-data='auth.flow_state' \
  --exclude-table-data='auth.mfa_challenges' \
  | age --encrypt "${recipient_args[@]}" --output "$partial"

[[ -s "$partial" ]] || fail "encrypted dump is empty"
head -c 22 "$partial" | grep -q "age-encryption.org/v1" || fail "output is not an age file"
mv "$partial" "$target"
trap - EXIT

(cd "$out_dir" && sha256sum "$name" >"${name}.sha256")
size="$(wc -c <"$target" | tr -d ' ')"
echo "backup-db: wrote ${target} (${size} bytes) and ${name}.sha256"
if [[ -n "${GITHUB_OUTPUT:-}" ]]; then
  {
    echo "file=${target}"
    echo "name=${name}"
    echo "size=${size}"
  } >>"$GITHUB_OUTPUT"
fi
