# Vault security model

Vault is a single-user, zero-knowledge-oriented personal vault. Content is encrypted in the browser
before it leaves the device; the server (Vercel functions + Supabase) stores ciphertext and the minimum
metadata required to sync, share and enforce quotas. This document states what that protects, what it
does not, and the trade-offs we made deliberately. The binding technical contract is
`docs/ARCHITECTURE.md`.

## 1. Assets
1. Vault content: documents, IDs, vehicle papers, bank accounts, cards, credentials, contacts, notes,
   profile and preferences.
2. Attachment file contents and file names.
3. The Vault Key (VK), Master Password, Recovery Key, per-file keys and share keys.
4. Account credentials (Supabase Auth login verifier) and session cookies.
5. Share links (token + fragment key) and share passwords.

## 2. Key hierarchy (summary)
- **Master Password → Argon2id** (64 MiB, t=3, p=1, random salt) → non-extractable AES-GCM key `MK`.
- **Recovery Key** (32 random bytes, shown once) → HKDF-SHA256 → `RK`.
- A random **Vault Key** `VK` (AES-256-GCM) is wrapped by `MK` and by `RK`. Only the wrapped forms are
  stored (`vault_keyring`). A correct master password is proven by a successful GCM unwrap. Supabase
  Auth also stores a bcrypt hash of a login verifier, derived from the same password with Argon2id under
  a separate salt and HKDF (`vault-login-v1`). Whoever steals that hash can test password guesses
  against it, as they can against `vault_keyring`.
- Each item is AES-GCM encrypted under `VK` with a fresh 96-bit IV and AAD binding it to
  `userId + collection + itemId`, so ciphertext cannot be swapped between users, collections or rows
  without detection.
- Each file uses its own random key `FK`, itself wrapped by `VK` with AAD bound to the attachment id.
- Each share uses a random 32-byte key `SK` that lives only in the URL fragment (`#k=…`), which
  browsers never send to the server.
- Primitives: Argon2id via `hash-wasm`; AES-GCM, HKDF, SHA-256 and HMAC via WebCrypto only. No custom
  cryptography.

One password signs in and unlocks. Only the login verifier reaches the server; it grants access to
ciphertext rows through Row Level Security and cannot decrypt anything. A stolen verifier alone does
not reveal Vault content. An account created before this scheme sends its separate sign-in password once more, then
is upgraded to a verifier of its master password. The initial password is sent as typed and is replaced at setup.

## 3. What is encrypted (server sees ciphertext only)
- Every field of every item in every collection, including titles, numbers, notes, tags, expiry dates
  and categories inside the item.
- Profile and preferences synced to the server.
- Attachment bytes **and** file names / MIME types (stored inside the encrypted item, not in columns).
- Share bundles (selected documents and files), encrypted with the share key.
- Backup exports (`.vaultbackup`) carry ciphertext plus an HMAC; they are only as strong as the
  master password protecting them.

## 4. Metadata the server can see (unavoidable exposure)
These are required for sync, quotas, sharing and abuse prevention. Anyone with database access
(Supabase staff, a leaked service-role key, a database backup) can learn:
- **Account identity**: email address, sign-up time, last sign-in, auth IP addresses (Supabase Auth logs).
- **Collection names per row** (`documents`, `bankAccounts`, `creditCards`, `credentials`, …) and
  therefore **how many items of each type** you have.
- **Item ids, revision counts, deletion flags, `client_updated_at` / `updated_at` timestamps** and
  sync sequence numbers — i.e. when and how often you edit things.
- **Ciphertext sizes**, which approximate plaintext length (AES-GCM does not pad).
- **Attachment count, exact sizes, SHA-256 of the ciphertext, upload/delete times**, and which item
  an attachment belongs to (`item_id`).
- **Previous ciphertext versions** (last 20 per item in `vault_item_revisions`).
- **KDF parameters and salt** (public by design; they protect nothing on their own).
- **Shares**: creation time, expiry, revocation time, whether a password is set, download permission,
  view limits and counts, total bundle size.
- **Share access log**: access times, outcome (viewed / downloaded / denied…) and a coarse device
  family such as "Chrome on Windows". Client IPs are only used as a **salted hash** for rate limiting.
- **Devices**: labels you assign, creation and last-seen times, whether offline mode is enabled, the
  trusted flag, the bound session id and when the row was signed out.
- **Sessions**: Supabase Auth keeps each session's IP address, user agent and timestamps; the Security
  settings list shows them masked (IP) and truncated (UA).
- **Security events** (`security_events`, kept 180 days): kind (sign-in, sign-out, password change or
  reset, session revocations, master password change, recovery use, recovery key regeneration, offline
  on/off, backup export/restore, device removed), time, coarse device family, session id and, for
  server-recorded events, an approximate city/region/country taken from hosting geo headers.
- **Vault security epoch** (`vault_keyring.unlock_epoch`): how many times the wrapped keys changed.
- Standard hosting logs (Vercel, Supabase): request paths, times, IPs, user agents. Share tokens appear
  in `/s/<token>` paths; the decryption key does not, because it is in the fragment.

## 5. Threat model

### In scope (defended)
| Threat | Mitigation |
|---|---|
| Database / storage breach, malicious or compelled server operator reading data | Client-side encryption; server only holds ciphertext + metadata above |
| Cross-user access | RLS on every table and storage bucket; AAD binds ciphertext to user and row; anon role has no table privileges |
| Ciphertext tampering, row swapping, rollback of a single field | AES-GCM authentication with per-row AAD |
| Offline brute force of a stolen keyring | Argon2id 64 MiB / t=3; strong master password required at setup |
| Online unlock guessing on a device | Exponential client delay; the real bound is Argon2id cost |
| Share link interception by the server | Share key only in URL fragment; server stores SHA-256 of token, scrypt of share password |
| Storage abuse (cost / exhaustion) | Sign-ups disabled after the owner account exists (DEPLOYMENT.md §3); per-user byte and object caps in the storage INSERT policies; cron removes orphaned objects after 2 days. Caps are checked against committed objects when an upload is authorised, so concurrent uploads or signed upload URLs issued while under the cap can overshoot it by in-flight objects (≤ 26 MiB each) |
| Sign-in lockout of the owner by email | Unknown devices share a 10/15 min per-email bucket; a device that signed in before carries an HMAC-bound cookie and uses its own bucket instead |
| Share brute force / enumeration | 256-bit tokens, per-token and per-IP rate limits, expiry, max views, revocation, timing-safe compare |
| Leaking share links via referrers or caches | `Referrer-Policy: no-referrer` and `Cache-Control: no-store` on `/s/*`; service worker never caches `/s/*` or `/api/*` |
| Clickjacking | CSP `frame-ancestors 'none'` + `X-Frame-Options: DENY` |
| Protocol downgrade / SSL stripping | HSTS (2 years, includeSubDomains, preload) + `upgrade-insecure-requests` |
| MIME sniffing of uploads | `X-Content-Type-Options: nosniff`; uploads validated by magic bytes; files served only as decrypted blobs |
| Cross-window attacks (tabnabbing, XS-Leaks via window handles) | `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin` |
| Secrets in logs / error reports | `lib/security/logger.ts` redacts sensitive keys, JWTs, bearer tokens, share keys, long tokens, card numbers and emails; error boundaries show only the opaque digest |
| Secrets left on the clipboard | Copies auto-clear after 30 s when the clipboard still holds the copied value (see §7) |
| Plaintext at rest on the device | Plaintext is never written to localStorage, sessionStorage, IndexedDB, Cache Storage or URLs; offline mirror stores ciphertext only |
| Stolen or forgotten signed-in session (device reachable online) | Server-side revocation: every RLS policy, both storage buckets and `vault_upsert_item` require `vault_session_active()`, so a revoked session loses database access on its next request; open tabs lock and wipe their local copy (§8) |
| Master password changed or recovery key rotated while another device is unlocked | `unlock_epoch` rises on every wrapped-key change; online devices compare it on focus, reconnect, every 60 s and on Realtime keyring changes, then lock and replace their cached keyring (§8) |
| Accidental overwrite / deletion | Revision history (last 20 ciphertext versions), conflict detection, 10 s undo |

### Out of scope / known limitations
- **Malicious or compromised JavaScript delivery.** Vault is a web app: the code that performs
  encryption is downloaded from the server on each visit. Whoever controls the deployment (Vercel
  account, GitHub repository, a compromised dependency, or a CDN) can ship code that captures the
  master password or decrypted data. Zero-knowledge holds only against a server that stores data
  honestly-but-curiously, not against one that serves malicious code. Mitigations: protected main
  branch, 2FA on GitHub/Vercel/Supabase, lockfile + review of dependency updates, no third-party
  scripts, a strict `script-src 'self'` origin allow list. The PWA service worker (static assets
  always, page shells only when offline mode is on) reduces but does not remove this exposure: it updates from the same origin.
- **XSS.** Any script running in the Vault origin while it is unlocked can read decrypted state and
  call WebCrypto with the in-memory key (non-extractable keys can still be *used*). Defences: React's
  escaping, no `dangerouslySetInnerHTML` on user content, CSP, no third-party scripts. See the CSP
  trade-off below.
- **Compromised device.** Malware, keyloggers, malicious browser extensions, screen recorders or a
  shared OS account defeat any web vault. Extensions with "read and change all site data" can read
  the page. Use a trusted device and a minimal set of extensions.
- **Browser memory.** While unlocked, decrypted data and key handles live in JS memory. JavaScript
  cannot reliably zero memory; strings may persist until garbage collection, and may reach swap or
  crash dumps. With Stay unlocked on (§8), the keys are also saved to disk. Locking (manual, auto-lock timer, lock-on-hide) drops references, but cannot guarantee
  erasure. Close the tab on shared machines.
- **Weak master password.** Argon2id slows guessing; it cannot rescue a guessable password.
- **Lost master password *and* Recovery Key.** Data is unrecoverable by design.
- **Traffic analysis / metadata.** See §4. Timing and size patterns are visible to the server and
  network observers.
- **Recipients of shares.** Anyone holding the full link (and password, if set) can read and, if
  allowed, download the shared content. Once viewed, it cannot be "un-shared"; revocation only stops
  future access.
- **Denial of service / data deletion by the operator.** The server can withhold or delete
  ciphertext. Keep regular `.vaultbackup` exports.
- **Account takeover.** A stolen account session can delete ciphertext or create shares of
  already-encrypted data it cannot read; it cannot decrypt without the master password.
- **Offline devices.** Revocation and lock signals are server-side and network-delivered. A device that
  stays offline keeps its ciphertext mirror and cached keyring and can still be unlocked with the master
  password that was valid when it last synced (§8).
- **No forward secrecy for the Vault Key.** Changing the master password does not rotate `VK`; anyone who
  ever obtained `VK`, or an old wrapped key plus the old password, can decrypt current ciphertext they
  can reach (§9).

## 6. HTTP security headers
Set globally in `next.config.ts` via `lib/security/headers.ts` (CSP builder in `lib/security/csp.ts`):

- `Content-Security-Policy`:
  `default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline';
  img-src 'self' blob: data:; font-src 'self'; connect-src 'self' https://<supabase-host> wss://<supabase-host>;
  media-src 'self' blob:; frame-src 'self' blob:; worker-src 'self'; manifest-src 'self'; object-src 'none';
  base-uri 'none'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests`
  (development additionally allows `'unsafe-eval'` for React debugging and omits
  `upgrade-insecure-requests`).
- `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` (production only)
- `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin` (`no-referrer` on `/s/*`)
- `Permissions-Policy`: camera limited to self (card scanner, read on-device); microphone, geolocation, payment, USB, serial, HID, Bluetooth,
  display capture, sensors, WebAuthn-get and topics disabled; clipboard limited to self.
- `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin`,
  `Origin-Agent-Cluster: ?1`, `X-Permitted-Cross-Domain-Policies: none`, `X-DNS-Prefetch-Control: off`
- `Cache-Control: no-store` on `/s/*` and `/api/*`; `X-Robots-Tag: noindex` on both.
- `X-Powered-By` is disabled; production browser source maps are off.

### CSP trade-off: why no nonces
Next.js 16 injects inline bootstrap scripts (`self.__next_f.push(...)`) for every page. A nonce-based
CSP requires **every page to be dynamically rendered per request**, which disables the static shell,
Partial Prerendering and CDN caching that this app relies on (`cacheComponents: true`). The Vault app
shell holds no secrets, and serving it from the static shell is also what makes offline mode
possible. We therefore use a static, origin-restricted policy:
- `script-src 'self' 'unsafe-inline'` — scripts load only from our origin; inline scripts are allowed
  because Next's prerendered inline scripts cannot carry a per-request nonce. No remote script hosts,
  no `'unsafe-eval'` in production, no `data:`/`blob:` scripts.
- `'wasm-unsafe-eval'` is required for Argon2id (`hash-wasm` compiles WebAssembly at runtime).
- `style-src 'unsafe-inline'` is required by Next/React style props and animation libraries.

Consequence: CSP is a second line of defence that limits *where* code and data can go
(`connect-src` only to our origin and the Supabase project, no framing, no plugins, no form posts
elsewhere, `base-uri 'none'`), but it does **not** block an injected inline script. Preventing XSS
relies primarily on React escaping and on never rendering untrusted HTML. `connect-src` meaningfully
limits exfiltration of decrypted data by injected code to the two allowed origins (though an attacker
able to run code could still write into the user's own Supabase rows, or navigate the page away).
Experimental SRI (`experimental.sri`) was not enabled because it is still experimental and does not
remove the need for inline scripts. If Next.js gains hash-based CSP for prerendered inline scripts,
switch to `script-src 'self' 'sha256-…' 'strict-dynamic'` and drop `'unsafe-inline'`.
Trusted Types (`require-trusted-types-for 'script'`) is not enforced because framework code is not
yet compatible; it should be revisited.

The Supabase origin in `connect-src` comes from `NEXT_PUBLIC_SUPABASE_URL` at build time; only the
origin (scheme + host + port) is used, so a malformed value cannot inject extra directives.

## 7. Client-side hygiene
- **Clipboard**: `copyText` / `useCopy` (`lib/use-copy.ts`) schedule a clear 30 s after every copy
  (callers may opt out with `{ clearAfterMs: null }` for non-sensitive text). The clipboard is cleared
  only if it still contains the copied value:
  - If the browser has already granted `clipboard-read` (no prompt is ever triggered), Vault reads the
    clipboard and clears only on an exact match.
  - Otherwise Vault clears only if the page kept focus and no `copy`/`cut` happened in the page since
    — i.e. when it is certain nothing else was copied. If you switched to another app or tab, Vault
    cannot verify the clipboard without a permission prompt and leaves it alone; OS clipboard history
    (Windows `Win+V`, clipboard managers, cloud clipboard sync) may also retain copies regardless.
    Treat copying a secret as exposing it to the OS.
  - Writing to the clipboard requires focus, so a clear that comes due while the page is in the
    background is retried when the window regains focus (verified-read path only).
- **Errors**: route error boundaries (`app/(app)/error.tsx`, `app/global-error.tsx`) never render
  error messages or stacks; only the opaque digest is shown so it can be matched to redacted
  server logs.
- **Logging**: server code uses `createLogger(scope)` from `lib/security/logger.ts`. It emits JSON
  lines, redacts values under sensitive keys (password, key, token, secret, envelope, cookie, iv, ct,
  card, account, hash…), scrubs JWTs, bearer tokens, share fragments/tokens, long base64 strings,
  card-like digit runs and email addresses from free text, drops binary buffers and stack traces, and
  truncates long strings. Debug logs are dropped in production.
- **Health check**: `GET /api/health` returns only `{ ok, version }` (package version + short commit
  SHA) with `no-store`; it reads no secrets and touches no database.

## 8. Sessions, devices and offline

With offline mode on, a device that cannot reach the server can be unlocked with the master password even after its login token has
expired, for as long as it stays offline. Only the user id is kept for this (`vault:offline-user`); no token or key is added.
**Two independent gates.** A Supabase Auth session gives access to ciphertext; the master password
gives the key. Revoking a session removes the first gate only. It does not change any key.

**Session revocation (server-side).**
- Security settings list the account's live sessions (`list_my_sessions`) and can revoke one, all
  others, or all including this one (`revoke_my_session`, `revoke_my_other_sessions`,
  `revoke_all_my_sessions`). Revoking deletes the `auth.sessions` row, so its refresh token stops
  working, clears trust on devices bound to it and records a security event.
- Changing the master password also replaces the login verifier, and the database deletes **every** session
  in that transaction. The changing device signs in again; if it can't, it is signed out. If the verifier
  update fails, sign-in keeps the old password until the next sign-in and unlock bring them back in line.
- Normal sign-out ends this device's session only.
- A revoked session's access JWT is still cryptographically valid until it expires, so enforcement does
  not rely on the JWT: every authenticated RLS policy (tables and both storage buckets),
  `vault_upsert_item` and `record_security_event` require `vault_session_active()`, which looks the
  JWT's `session_id` up in `auth.sessions`. The proxy uses `getUser()` (server round trip) for
  documents, APIs and server actions; page transitions only verify the token, so a revoked session can move between
  empty page shells until its next check. It sends a
  revoked session to `/login?session=ended`; owner API routes also call `vault_session_active`.
- Not covered by that check: signed storage URLs already issued (share downloads 60 s, uploads up to
  2 h) and share links themselves, which are served by the service role and stay valid until revoked
  or expired. Revoke shares separately if a link may have leaked.
- On the client, the sync engine treats `VAULT_SESSION_REVOKED` as final: it stops, deletes the offline
  mirror and cached keyrings, and every tab locks and wipes its in-memory key (`lockAndWipe`). A session
  watchdog re-checks on focus/visibility and every 5 minutes, including while the vault is locked.
  Unsent edits stay in the encrypted outbox on that device.

**Vault security epoch.** `vault_keyring.unlock_epoch` is set by a server trigger and rises whenever
`wrapped_key` or `wrapped_key_recovery` changes (master password change, recovery, recovery key
regeneration). An unlocked device compares the epoch and wrapped keys with those it unlocked with on
unlock, focus/visibility, reconnect, every 60 s and on Realtime keyring changes; on a mismatch it locks,
explains why and replaces its cached keyring. Sync also checks the epoch at least every 5 minutes.

**Trusted devices.** Trust is a label only. A device can mark itself trusted (only its own bound session
may set it); trust is cleared when the row is bound to a new session or its session is revoked. Trust
does not extend sessions, skip the master password, skip auto-lock or relax any server check.
Removing a device from the list does not sign it out; revoke its session for that. A signed-out device
row is final; signing in again registers a new row.

**Stay unlocked.** Off by default, per browser, separate from trust, and available only with auto-lock set
to Never and lock-on-hide off. The vault key is saved in IndexedDB as non-extractable `CryptoKey`s and
restored on load without the master password. The vault opens straight away and the keyring is then
checked against the server; if the password or keys changed elsewhere it locks, and if the session ended
it wipes. Anyone with access to the
browser profile can therefore open the vault; malware that reads the profile's files may recover the raw
key. Locking, sign-out, session revocation, master password or recovery key changes, and turning the
option off delete it. A device that stays offline cannot receive a revocation, and with offline mode on
it can be opened without the master password until it reconnects.

**Security events.** Sign-in, sign-out, account password change and reset, and session revocations are
recorded by the server. Master password change, recovery use, recovery key regeneration, offline on/off,
backup export/restore and device removal are recorded by the client through `record_security_event`
(allow-listed kinds, 20 per 10 minutes). The client-recorded entries are best effort: a modified client
or a failed request can omit them, so treat the timeline as an aid, not an audit log.

**Device cache.** An encrypted copy of vault items, up to 64 MiB of opened files and encrypted request-cache
entries stay in IndexedDB on every signed-in device, so reloads don't download the vault again. Item ids,
collection names, sizes and timestamps in it are readable to someone with access to the browser profile;
contents are not. The wrapped keyring is not stored with it unless offline mode (or staying unlocked, which
stores usable keys) is on. It is deleted on sign-out and when revocation is detected while Vault is open. If a
session ends while Vault is closed, the ciphertext remains until Vault next runs signed in or local data is cleared.

**Offline risk model.** Offline mode keeps the keyring (ciphertext) and an encrypted mirror in IndexedDB
so the vault can unlock without a network.
- Remote revocation and epoch changes cannot reach a device that stays offline. Until it reconnects, it
  can still be unlocked with the master password that was valid at its last sync and its local copy
  can be read. Auto-lock and lock-on-hide still apply. A lost device in offline mode is protected only
  by its OS lock and the strength of the master password.
- When it reconnects, the first server check locks it and wipes the mirror and cached keyring. Edits
  queued while offline stay in the encrypted outbox and are pushed if the same account signs in again on
  that device.
- Signing out on a device turns offline mode off there, deletes the mirror, the cached keyring and
  every service worker cache; unsent changes are kept in the outbox.

## 9. Key rotation
- **Master password change**: re-wraps `VK` under a new `MK` with a fresh salt. No item is
  re-encrypted. Old wrapped keys in database backups remain unlockable with the **old** password —
  change it before relying on rotation to revoke a leaked password, and remember backups exist.
- **Recovery Key regeneration**: re-wraps `VK` under a new `RK` and overwrites
  `wrapped_key_recovery`. Recovery via the old key then fails against the live database, but
  older database backups still contain the previous wrapping.
- **Recovery flow**: unlocking with the Recovery Key forces a new master password and rotates the
  Recovery Key.
- **Vault Key rotation** (if `VK` itself may be compromised, e.g. a device was compromised while
  unlocked): generate a new `VK`, decrypt and re-encrypt every item and every per-file key, bump
  `key_version`, then replace both wrapped keys. This is a manual / future operation; the
  `key_version` column exists for it. Rotating `VK` does not protect data that was already exfiltrated,
  nor old ciphertext in backups and `vault_item_revisions` (purge those after rotation).
- **Share keys** are per share and never reused; revoke the share to stop access and create a new one.
- **Residual risk of a master password change**: the Vault Key is not rotated, so a password change
  protects against future use of the old password only where the old wrapped key is gone. Anything that
  still holds the old wrapping opens with the old password and yields the **same** `VK`, which decrypts
  current ciphertext: an offline device's cached keyring (until it reconnects), Supabase database
  backups, and every `.vaultbackup` exported before the change. If the old password may be known to
  someone, delete old backup files and treat `VK` rotation (below) as the real fix.
- **Server secrets**: rotate `SUPABASE_SERVICE_ROLE_KEY` (Supabase → API → roll keys),
  `CRON_SECRET` and `SHARE_IP_SALT` in Vercel and redeploy. `SHARE_IP_SALT` also keys the remembered
  sign-in device cookie, so rotating it makes every device "unknown" to the sign-in rate limit until it
  signs in again. None of them can decrypt Vault content.

## 10. Backup and restore guarantees
- `.vaultbackup` exports are read from the server (network and a non-revoked session required), contain the
  live items of every collection and the live attachment ciphertext, and are authenticated with an
  HMAC keyed from `VK`. A tampered or truncated file is rejected before anything is written.
- The file carries the wrapped `VK` and KDF parameters, so it opens with the master password **at the
  time of export**, offline and by anyone who has both. Store it like the vault itself.
- Not included: deleted items, revision history, the access log, security events, devices and the
  server-side share rows (restored share records are history; restore never re-activates a link).
- Restore re-encrypts everything under the current `VK` and writes through the normal revision check:
  "skip existing" never overwrites; "overwrite" replaces items, with the replaced version kept in
  revision history. Conflicts and failed uploads are counted and reported, not hidden. Files whose id
  was deleted on the server are restored under a new id.
- Restore is not atomic: a failure part way leaves the items written so far in place. Re-running it in
  "skip existing" mode is safe.
- Server-side backups (PITR, scheduled encrypted `pg_dump`, storage copies) are described in
  `docs/OPERATIONS.md`; they depend on the Supabase plan and on configured CI secrets, and they contain
  only ciphertext plus the metadata in §4.

## 11. Reporting
This is a personal project. If you find a vulnerability, contact the owner privately rather than
opening a public issue, and include reproduction steps without real user data.
