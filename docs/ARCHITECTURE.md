# Vault — Production Architecture (contract)

This is the binding contract between all implementers. If you need to deviate, keep the deviation
minimal and update this file in the same change.

## Principles
- **Zero-knowledge-oriented.** All Vault content (every collection item, profile, preferences, file
  contents, file names, share contents) is encrypted in the browser before it leaves the device. The
  server stores ciphertext + minimal metadata only.
- **One password, two derived values.** The browser derives a login verifier (Argon2id with its own salt, then
  HKDF `vault-login-v1`, `lib/auth/login-verifier.ts`) and only that is sent to Supabase Auth. The same password unwraps the
  Vault key client-side. Its KDF parameters live in the auth user's `app_metadata.vault_login_kdf`; an account without
  them still has a separate sign-in password and is upgraded after the next sign-in and unlock. The typed password passes from
  `/login` to `VaultGate` in memory only (`lib/auth/password-handoff.ts`).
- **No homemade crypto.** Argon2id (`hash-wasm`), AES-256-GCM / HKDF / SHA-256 / HMAC (WebCrypto only).
- **No plaintext persistence.** Decrypted data lives only in React state / memory. Never in
  localStorage, sessionStorage, IndexedDB, Cache Storage, URLs, logs or error reports.
  localStorage may only hold non-sensitive device preferences (offline enabled, auto-lock minutes, theme).
- **Never log** passwords, keys, tokens, envelopes or decrypted content. No `console.log` of data.

## Stack
Next.js 16 (App Router, `proxy.ts` — read `node_modules/next/dist/docs/01-app/01-getting-started/16-proxy.md`),
Supabase (Postgres + Auth + Storage + Realtime) via `@supabase/supabase-js` + `@supabase/ssr`, zod v4,
`hash-wasm` (Argon2id), `idb` (IndexedDB), vitest + `@electric-sql/pglite` (DB/RLS tests, no Docker
available), `fake-indexeddb` (sync tests). Dependencies are already installed — **do not edit
`package.json` dependencies**; if you truly need a new package, note it in your final output instead.
Scripts in package.json may be added by the owner noted below only.

## Key hierarchy (`lib/crypto/`)
```
Master Password ──Argon2id(salt, m=64MiB, t=3, p=1)──► 32B ──importKey──► MK (AES-GCM, non-extractable)
Recovery Key (32B random, shown once as base32 groups) ──HKDF-SHA256("vault-recovery-v1")──► RK (AES-GCM)
Vault Key VK (AES-256-GCM, random) ── wrapped by MK  → keyring.wrapped_key
                                   └─ wrapped by RK  → keyring.wrapped_key_recovery
Item: AES-GCM(VK, iv=12B random, aad="vault:v1:<userId>:item:<collection>:<itemId>")
File: random per-file key FK (AES-GCM) ; ciphertext = AES-GCM(FK, file, aad="vault:v1:<userId>:file:<attachmentId>")
      FK wrapped by VK (aad="vault:v1:<userId>:filekey:<attachmentId>")
Share: random 32B share key SK, lives ONLY in the URL fragment (#k=...). Share contents encrypted with SK.
```
Correct master password ⇔ successful GCM unwrap of `wrapped_key` (no separate verifier stored).
Password change = re-wrap VK under new MK (no re-encryption of items). Recovery = unwrap VK with RK, then
set a new master password. Key rotation of VK = re-encrypt all items (documented as future/manual op;
`key_version` column exists for it).

### Module API (exact exports, `lib/crypto/`)
- `encoding.ts`: `toBase64Url(bytes)`, `fromBase64Url(str)`, `utf8Encode(str)`, `utf8Decode(bytes)`
- `random.ts`: `randomBytes(n)`, `randomToken(nBytes=32)` (base64url), `randomId()` (uuid v4 via `crypto.randomUUID`)
- `types.ts`: `Envelope = { v: 1; iv: string; ct: string }` (base64url), `KdfParams = { alg: "argon2id"; v: 19; memoryKiB: number; iterations: number; parallelism: number; salt: string }`
- `kdf.ts`: `defaultKdfParams(): KdfParams`, `deriveMasterKey(password, params): Promise<CryptoKey>`
- `keys.ts`: `generateVaultKey()`, `wrapKey(key, wrappingKey, aad): Promise<Envelope>`,
  `unwrapKey(env, wrappingKey, aad, opts?: { extractable?: boolean }): Promise<CryptoKey>`,
  `generateRecoveryKey(): { display: string; bytes: Uint8Array }`, `parseRecoveryKey(display): Uint8Array` (throws on bad checksum/format),
  `deriveRecoveryWrappingKey(bytes): Promise<CryptoKey>`
- `aead.ts`: `encryptJson(key, value, aad)`, `decryptJson<T>(key, env, aad)`, `encryptBytes(key, bytes, aad): Promise<Uint8Array /* iv||ct */>`, `decryptBytes(key, data, aad)`, `sha256Hex(bytes)`
- `aad.ts`: `itemAad(userId, collection, id)`, `fileAad(userId, attachmentId)`, `fileKeyAad(userId, attachmentId)`, `keyringAad(userId, kind: "master" | "recovery")`
- Decryption failures throw `VaultCryptoError` (from `errors.ts`) with a generic message (no data).

## Database (`supabase/migrations/*.sql`) — RLS on every table
- `vault_keyring(user_id uuid pk → auth.users on delete cascade, kdf jsonb, wrapped_key jsonb, wrapped_key_recovery jsonb null, key_version int default 1, created_at, updated_at)`
- `vault_items(user_id uuid → auth.users cascade, id text (1..64 chars), collection text (check in list below), envelope jsonb null (null when deleted), revision int not null default 1, deleted bool default false, key_version int default 1, client_updated_at timestamptz, updated_at timestamptz server-set, seq bigint server-set from a global sequence on every insert/update; pk(user_id,id); index (user_id, seq))`
  - collections: `documents, vehicles, bankAccounts, debitCards, creditCards, credentials, contacts, notes, holdings, reminders, shares, profile, preferences`
  - Writes go through RPC `vault_upsert_item(p_id, p_collection, p_envelope, p_base_revision, p_deleted, p_client_updated_at)` (SECURITY INVOKER, uses auth.uid()) returning `{ status: 'ok' | 'conflict', revision, seq, server_envelope, server_deleted, server_client_updated_at }`. base_revision 0 = create (idempotent if row already exists with same envelope). Conflict when stored revision ≠ base.
  - Trigger copies the previous envelope into `vault_item_revisions(user_id, item_id, revision, envelope, deleted, created_at)` (keep last 20 per item) — protects against accidental overwrite/delete; RLS owner-select only.
- `attachments(user_id, id uuid, item_id text null, size_bytes bigint check (>0 and <= 26214400), sha256 text, wrapped_key jsonb, deleted bool default false, created_at, updated_at, seq bigint)`; per-user quota 1 GiB enforced by trigger (raises `VAULT_QUOTA_EXCEEDED`).
  - Storage bucket `attachments` (private), object path `<user_id>/<attachment_id>`; storage.objects RLS by `(storage.foldername(name))[1] = auth.uid()::text`.
- `shares(user_id, id uuid pk, token_hash text unique, password_hash text null, expires_at timestamptz not null, revoked_at null, allow_download bool, max_views int null, view_count int default 0, created_at)`; owner can select/insert/update(revoke only)/delete. Share content in private bucket `shares` at `<user_id>/<share_id>/...`.
- `share_access_log(id bigserial, share_id → shares cascade, user_id (owner), action text check in ('viewed','downloaded','denied_password','denied_expired','denied_revoked'), device text (coarse UA family, e.g. "Chrome on Windows"), at timestamptz)`; owner select only; inserts only by service role.
- `devices(user_id, id uuid, label text, created_at, last_seen_at, offline_enabled bool)` owner CRUD.
- `rate_limits(key text pk, window_start timestamptz, count int)` + `check_rate_limit(p_key, p_max, p_window_seconds) returns boolean` SECURITY DEFINER, EXECUTE granted to `service_role` only.
- anon role has no table privileges. Never expose service-role key to the browser.
- DB tests run in PGlite: `tests/db/harness.ts` creates stub `auth` (users table, `auth.uid()` reading `request.jwt.claim.sub`), roles `anon/authenticated/service_role`, and a stub `storage` schema (`buckets`, `objects`, `foldername()`), then applies every migration in order. Migrations must run on both PGlite and Supabase.
- Sessions & security epoch (`20261128000500_sessions_security_epoch.sql`):
  - `vault_session_active()` is true only when the JWT's `session_id` exists in `auth.sessions` for `auth.uid()` and has not passed
    `not_after`. **Every** authenticated policy (tables and both storage buckets) and `vault_upsert_item` require it, so a revoked
    session gets empty selects / 0-row writes / RLS errors immediately; `vault_upsert_item` raises `VAULT_SESSION_REVOKED` (42501).
    Detect it with `rpc("vault_session_active")`. New owner tables must add `and (select public.vault_session_active())`
    (enforced by the policy catalog test in `tests/db/sessions.test.ts`).
  - RPCs: `list_my_sessions()` (masked IP, truncated UA, current first), `revoke_my_session(id)`, `revoke_my_other_sessions()`,
    `revoke_all_my_sessions()` (delete `auth.sessions` rows so refresh tokens cascade, untrust bound devices, record the event).
  - `vault_keyring.unlock_epoch` (server-set, starts at 1) bumps whenever `wrapped_key` or `wrapped_key_recovery` changes;
    `vault_keyring` is in the Realtime publication.
  - `security_events(id, user_id, kind, at, device, approx_location, session_id)`: owner select; service role inserts any kind;
    clients use `record_security_event(p_kind, p_device?)` (8 client kinds, 20 per 10 min); retention 180 days via
    `purge_security_events()` (cron).
  - `devices` gains `trusted`, `session_id`, `revoked_at`; only the bound session can trust itself, rebinding drops trust, revoked
    rows are final (`VAULT_DEVICE_REVOKED`) and a re-signed-in device registers a new row.
  - The PGlite harness also stubs `auth.sessions`, `auth.refresh_tokens` and `auth.jwt()`; `createUser` creates a default session.

## Supabase clients (`lib/supabase/`)
- `env.ts` (zod-validated `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`), `server-env.ts` (`import "server-only"`; `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `SHARE_IP_SALT`)
- `client.ts` → `createClient()` browser; `server.ts` → `createClient()` (async, cookies); `admin.ts` (`server-only`) → `createAdminClient()`
- `database.types.ts` — hand-written types for the tables/RPCs above.

## Auth (`app/(auth)/…`, `proxy.ts`)
Routes: `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/auth/callback` (code exchange), `/auth/confirm` (token_hash verify). `proxy.ts` refreshes the session and redirects unauthenticated users from app routes to `/login?next=…` (same-origin `next` only). Public: auth routes, `/s/*`, `/api/health`, `/api/shares/access`, static assets, `sw.js`, `manifest.webmanifest`. Server actions validate with zod and return generic errors (no user enumeration).
Implementation notes: env getters are `getPublicEnv()` (`lib/supabase/env.ts`) and `getServerEnv()` (`lib/supabase/server-env.ts`).
`/api/cron/*` also bypasses the proxy (it authenticates with `CRON_SECRET` itself); other `/api/*` routes get a 401 JSON
from the proxy when unauthenticated (route handlers must still verify the user). Pure logic lives in `lib/auth/`
(`redirect.ts` `sanitizeNext`, `routes.ts` `decideProxy`, `schemas.ts`, `messages.ts`). Sign-out: `signOut` server action in
`app/(auth)/actions.ts` (UI: `components/auth/sign-out-button.tsx`) → `/login?signedOut=1`.
Sessions (`lib/auth/server-session.ts`, `session-check.ts`, `session-signal.ts`, `components/auth/session-watchdog.tsx`):
- `proxy.ts` uses `getUser()` for documents, APIs and server actions (a deleted session is noticed; `getClaims()` verifies locally
  and would not). Same-origin page transitions and prefetches (`isClientTransition`) carry no vault data and only verify the token
  with `getClaims()`, falling back to `getUser()` when that fails. Both send revoked
  sessions to `/login?session=ended&next=…`; if the auth server is unreachable it falls back to `getClaims()` (RLS still enforces
  `vault_session_active`).
- Normal sign-out is **this device only** (`scope: "local"`). A master password change also replaces the login verifier,
  which deletes every session; the changing device signs in again in the same action.
- Login notices: `reset=1`, `session=ended`, `signedOut=all`. Sign-in, sign-out, password change and reset are recorded in
  `security_events` with the service role (coarse device, location only from hosting geo headers).
- `SessionWatchdog` (in the account button while unlocked, in `VaultGate` while locked) re-checks on focus/visibility (≥ 30 s
  apart) and every 5 min, and ends the client session (lock + wipe, local cleanup, local sign-out, cross-tab notice) when the
  session is revoked or a `notifySessionEnded()` signal arrives.
- Auth cookies are SameSite=Lax and Secure on https; HttpOnly is impossible because the browser client reads them.
- The placeholder public env fallback applies only outside production or during `next build`.

## Vault session (`lib/vault/`)
`VaultSessionProvider` + `useVaultSession()`:
`status: "loading" | "needs-setup" | "locked" | "unlocked"`, `userId`, `getVaultKey(): CryptoKey` (throws when locked),
`setup(password) → Promise<{ recoveryKey: string }>`, `unlock(password)`, `unlockWithRecovery(recoveryKey, newPassword) → { recoveryKey }` (rotates recovery key),
`changeMasterPassword(current, next)`, `regenerateRecoveryKey(password) → { recoveryKey }`, `lock()`,
`autoLockMinutes` / `setAutoLockMinutes`, `lockOnHide` / `setLockOnHide` (device-local, localStorage).
Failed unlock → exponential client delay (1s,2s,4s… cap 30s), never permanent lockout. Keyring is cached
(it is ciphertext) in IndexedDB when offline mode is on so the Vault can unlock offline.
Gate: `(app)/layout.tsx` renders `<VaultGate>` → setup / lock screen / app.
Implementation notes (`lib/vault/`, `components/lock/`):
- `<VaultGate userId?>` (`components/lock/vault-gate.tsx`) **includes** `VaultSessionProvider`; mount it around the whole app shell
  (including `VaultProvider`) so locking unmounts decrypted state. Without `userId` it reads it from the Supabase session.
- Extra session fields: `loadError: "offline" | "network" | "corrupt" | "signed_out" | null` (status stays `"loading"`), `retry()`,
  `keyringSource: "server" | "cache"`, `hasRecoveryKey`, `unlockRetryAt` (ms epoch), `onLock(fn) → unsubscribe`,
  `hideGraceSeconds` / `setHideGraceSeconds` (lock-on-hide grace), and
  `deriveSubkey(info, algorithm, usages)` = HKDF-SHA256(VK, salt = empty, info) → non-extractable key. The session VK is
  **non-extractable**; backup MAC key = `deriveSubkey("vault-backup-mac-v1", { name: "HMAC", hash: "SHA-256", length: 256 }, ["sign","verify"])`
  (restore side: `splitVaultKey(extractableVK)` + `deriveVaultSubkey` from `lib/vault/subkeys.ts` give the same key).
- Errors are `VaultSessionError` (`lib/vault/errors.ts`, generic messages, `code`, `retryAfterMs`).
- Master password policy (`lib/vault/policy.ts`): ≥ 12 chars, ≤ 1024, and < 16 chars needs 3 character classes.
- localStorage keys: `vault:auto-lock-minutes` (1/5/15/30/60, 0 = never, default 5), `vault:lock-on-hide` ("1"/"0", default off),
  `vault:lock-on-hide-grace-seconds` (0/15/30/60/300, default 30), `vault:unlock-backoff` (failure count + timestamp only),
  `vault:stay-unlocked` ("1"/"0", default off; effective only with auto-lock `0` and lock-on-hide off) and
  `vault:device-key:<userId>` (random id; the saved key is ignored unless it matches).
- Stay unlocked (`lib/vault/device-key-store.ts`): idb database `vault-device-key` holds the non-extractable session keys and the
  keyring they were opened with. On the first `load()` they are restored at once (not when offline with offline mode off), then
  `verifyKeyring()` checks the server in the background and locks (keyring changed) or wipes (session ended) on a mismatch; any
  lock except dispose deletes them.
- Offline keyring cache uses its own idb database `vault-keyring` (store `keyring`, key = userId) instead of the sync `meta`
  store, to avoid schema-version coupling. It is written only while `vault:offline-enabled` is `"1"`/`"true"` and deleted on the
  next load otherwise; `clearCachedKeyring(userId)` (`lib/vault/keyring-cache.ts`) clears it immediately.
- Keyring updates use optimistic concurrency on `updated_at` (concurrent change on another device → `conflict`, never overwrite).
- Locks are broadcast to other tabs (`BroadcastChannel("vault-session")`).
- Master password lifecycle: `changeMasterPassword(current, next, { onProgress })` reports verifying → encrypting → saving, re-wraps
  VK under a fresh salt with one guarded update (re-reads on a lost response), records `master_password_changed` and locks with
  `lockNotice: "password_changed"`. `lockNotice` is `"password_changed" | "password_changed_elsewhere" | "keys_changed_elsewhere" | null`.
- `verifyKeyring()` compares the server `unlock_epoch` and wrapped keys with those held at unlock and, on a mismatch, locks with a
  notice and replaces the cached keyring. It runs on unlock, focus/visibility, reconnect, every 60 s and on Realtime changes to
  `vault_keyring` (`lib/vault/keyring-watch.ts`). `unlock()` reloads the keyring from the server first.
- `lockAndWipe()` locks every tab, drops the in-memory key and deletes the cached keyring; it runs on `SIGNED_OUT`, sign-out and
  session end. An empty keyring with `vault_session_active() = false` reports `loadError: "signed_out"`, never setup.

### Revocation, devices and offline (policy summary; threat analysis in `docs/SECURITY.md` §8)
- Server-side enforcement is `vault_session_active()` in RLS, storage policies and the write/event RPCs. Revocation does not reach
  already-issued signed storage URLs or share links (service role); those expire or are revoked separately.
- Which action revokes what: sign-out → this session; "sign out other sessions" → all but this one; "sign out everywhere", account
  password change and password reset → all, including this one. Master password change, recovery and recovery key regeneration
  revoke **no** sessions; they bump `unlock_epoch`, which locks every online unlocked device (`verifyKeyring`).
- Client end of a revoked session: sync stops on `session_revoked`, mirror and cached keyrings are deleted, every tab runs
  `lockAndWipe`, the ciphertext outbox is kept. Sign-out also turns offline mode off on that device and unregisters the SW.
- `devices.trusted` is display-only: no code path reads it to grant access, extend a session or skip unlock. Removing a device row
  does not revoke its session.
- Offline devices: no revocation or epoch change reaches them until they reconnect; the cached keyring still opens with the master
  password valid at their last sync. `VK` is never rotated automatically, so an old wrapped key (cached keyring, database backup,
  older `.vaultbackup`) plus the old password keeps yielding the current `VK`.

## Sync + local store (`lib/sync/`)
- `local-db.ts`: idb database `vault-<userId>` stores: `items` (encrypted rows mirror), `outbox`, `attachments` (encrypted blobs), `meta` (cursor, lastSyncAt, keyring).
- `engine.ts`: `createSyncEngine({ userId, supabase, offlineEnabled })` →
  `{ start(), stop(), loadLocal(): Promise<RemoteRow[]>, enqueue(change), syncNow(), status, subscribe(fn), onRemoteChanges(fn), setOfflineEnabled(bool), clearLocal() }`.
  Outbox is always persisted (ciphertext only) so edits survive reloads/network loss; the encrypted item mirror is always kept
  (`persistMirror`) so a reload or unlock pulls only `seq > cursor`; the cached keyring and unlimited blobs only when offline enabled
  (otherwise blobs are capped at 64 MiB, oldest evicted). If the mirror can't be written (quota/storage) sync continues in memory.
  The first pull of an engine re-reads from `cursor - 1`; an empty answer with a live session means the server was restored to an
  older state and the mirror is rebuilt. `status.localReady` = mirror usable; `status.offlineReady` = offline mode and mirror usable.
  Pull: `seq > cursor` paginated. Push: outbox FIFO via `vault_upsert_item`, exponential backoff retry.
  Conflict policy: newer `client_updated_at` wins (ties → server); loser preserved server-side in `vault_item_revisions`.
  Triggers: start, `online`, `visibilitychange` visible, Realtime postgres_changes on `vault_items` (echoes of already-known `seq` ignored), manual
  `syncNow()`, and an interval: 60 s while Realtime is down or changes are pending, 10 min while it is connected.
  Status: `{ state: "idle" | "syncing" | "offline" | "error"; pending: number; lastSyncAt?: string; error?: string }`.
  Server-wins conflicts write the losing local edit first and then the winner on top, so the loser lands in `vault_item_revisions`
  (other devices see one extra revision). Outbox entries carry an optional `touch` flag (access-only updates: no notice, no revision).
  Error codes include `session_revoked` (stop without retry, wipe the offline copy and cached keyrings, keep the ciphertext outbox,
  emit `onSecurityReset("session_revoked")` → store `endSession()` + `notifySessionEnded()`) and `local_quota`. A 401 pauses sync
  until a manual sync, reconnect or wake-up. Each cycle checks `unlock_epoch` (≤ every 5 min) and clears cached keyrings when it rises.
- Keyring reads are shared (`lib/vault/keyring-signal.ts`): the engine's epoch check and the watchdog's focus check reuse a keyring
  load from the last few seconds, and the engine's Realtime channel is the only one; it notifies the 60 s keyring watcher.

### Request cache (`lib/query/`)
Server data that isn't a vault item (sessions and events, devices, owner shares) goes through one `QueryCache` per unlocked vault,
created in `VaultStoreProvider` and used with `useQuery`. Keys and expiry are in `keys.ts` (sessions and devices 5 min, shares 2 min).
Simultaneous loads are deduplicated, fresh data is never refetched, errors keep the previous data, `setData` updates optimistically
and a response that started before a mutation is dropped. `invalidateQueries(prefix)` refetches only mounted matches.
Entries persist in the `meta` store as `query:<key>` AES-GCM envelopes under the Vault key (AAD `vault:v1:<userId>:query:<key>`).
Lock disposes the memory copy; sign-out, revocation and `clearMirror` delete the persisted copy; key changes clear both.

- `lib/vault-store.tsx` keeps its public API (collections + `actions`) so existing UI keeps working; it decrypts rows after unlock and encrypts + enqueues on save/remove. Mock data is no longer imported anywhere in the app.
  Implementation notes (`lib/vault-store-core.ts` React-free core, `lib/vault-store.tsx` provider):
  - Item envelope plaintext = `{ v: 1, data, createdAt, accessedAt? }`; `vault_items.id` = the item id (`newId()` = `<prefix>-<uuid>`).
    Profile and preferences are singleton items with ids `profile` / `preferences`; `vaultId`, `memberSince`, `verified` are derived
    from the auth user, never stored. Collections are ordered newest-created first.
  - `actions.createShare(input) → Promise<Share>` (input adds optional `password`, `maxViews`) and `actions.revokeShare(id) → Promise<void>`
    delegate to `lib/sharing/client`; `eraseAll() → Promise<void>` tombstones everything except contacts/profile/preferences, revokes live
    links and deletes attachments. `remove()` cascades as tombstones; attachment deletion and revocation of shares that include a
    removed document (the encrypted copy would still show it) run after a 10 s undo window; once that cleanup has started, undo is refused (`UNDO_EXPIRED` via `onError`). Attachment deletes that fail (and `actions.discardAttachments(ids) → Promise<failedCount>`) are kept in the local DB meta key `pendingAttachmentDeletes` (ids only) and retried after a later idle sync (≤ 1/min), never for ids a live item still references. New `actions.markAccessed(key, id)` / `useTrackAccess()` store `accessedAt` inside the
    item (throttled 60 s) and reuse the previous `clientUpdatedAt` so an access never wins a conflict over a real edit.
  - Hooks: `useVaultSync()` → `{ phase: "loading"|"ready"|"error", status: SyncStatus, undecryptable, localError, syncNow, retry, engine, userId }`,
    `useVaultAccount()` → `{ userId, email, createdAt, emailConfirmed }`, `useItemMeta()` → `{ [id]: { createdAt, updatedAt, accessedAt? } }`.
  - `(app)/layout.tsx`: `VaultGate` → `VaultProvider` → shell; `components/layout/vault-content.tsx` shows the route skeleton while
    decrypting and a retryable error when the first sync fails without an offline mirror. Lock/unmount wipes decrypted state and stops the engine.
  - `lib/format.ts`: `nowIso()`, `todayIso()` (local date); there are no fixed-time constants.
  - Relations (`lib/relations.ts`, UI in `components/relations/`): explicit links are `links?: ItemRef[]` (≤ `MAX_LINKS` 50, inside
    the encrypted item) stored once, on the item where the user created them; `buildRelationIndex` reads them from both sides and
    adds implicit relations derived from existing fields: debit card `accountId` and credit card `autopayAccountId` → bank account,
    credential `contactId` / `recoveryContactId` → contact, bank account `mobileId` / `emailId` → contact. Implicit edges are never
    stored as links; detail views that already show them pass `hideImplicit` to `RelatedItemsSection`. The server never sees
    relations. `actions.link(owner, refs)` / `actions.unlink(a, b)` write through the normal encrypt + enqueue path; `remove()` strips
    links to every removed item (undo restores them). Deep links are `/<route>?id=<id>` (`hrefForItem`); views react to `id` changes
    while mounted and clear the query once the item is closed so the same link can be followed again.
  - Notes autosave edits of existing items on an 800 ms debounce over the live stored item. A remote change during editing pauses
    autosave and keeps the draft (`lib/notes.ts` `editorSync`).
  - Contacts are stored formatted: emails lowercased, Indian phones as "+91 98765 43210"; legacy digit-only values still match through
    `normalizeContact`. Passwords older than 365 days (`PASSWORD_MAX_AGE_DAYS`) count as needing attention.
  - Every new persisted field is optional so older encrypted items keep decrypting.

## Attachments (`lib/files/`)
While offline mode is on, every new file is encrypted and queued first in its own idb database `vault-uploads-<userId>`
(`upload-store.ts`; separate so a rolled-back build can still open `vault-<userId>`). The sync engine uploads queued files after each pull.
Outbox entries carry `attachmentIds`; an entry waits until none of its files are queued, other entries are not held up. Queued files count
as pending changes, survive sign-out like the outbox, and are deleted only after upload, removal or a forced clear.
Validate size (≤ 25 MiB) and magic bytes (PDF, PNG, JPEG, WEBP, GIF, HEIC) — never extension alone.
Encrypt → `createSignedUploadUrl` → XHR PUT with progress → insert `attachments` row. Download → fetch
ciphertext with progress → verify sha256 → decrypt → Blob/object URL (revoked on close). Retry with backoff.
Delete marks row deleted and removes the storage object.

## Sharing
Owner: select docs → decrypt → bundle JSON + files encrypted with random SK → upload to `shares/<uid>/<shareId>/`
→ `POST /api/shares` (auth required; zod; hashes token with SHA-256 and optional password with scrypt server-side)
→ link `https://<site>/s/<token>#k=<SK>`. Token (32B) and SK are independent; server never sees SK.
Recipient: `/s/[token]` page → `POST /api/shares/access` (rate limited per token + per salted IP hash, checks
revoked/expired/max views/password with timing-safe compare, logs coarse access) → returns encrypted bundle +
60s signed URLs → decrypt in browser. Revoke → `revoked_at` + delete storage objects. Expired shares purged by
`/api/cron/cleanup` (Bearer `CRON_SECRET`). Share pages send `Referrer-Policy: no-referrer`, `Cache-Control: no-store`.
Implementation notes (`lib/sharing/`, since `lib/shares.ts` holds UI helpers):
- Owner (browser): `createShareLink({ supabase, userId, documents, fetchAttachment, expiresAt, allowDownload, maxViews?, password? })`
  (`client.ts`) → `{ id, url, expiresAt, allowDownload, maxViews }`; `revokeShareLink(id)`; `fetchOwnerShares()` (GET `/api/shares`,
  RLS: shares + access log, never hashes). `fetchAttachment(doc, file)` returns plaintext bytes; type comes from magic bytes
  (PDF/PNG/JPEG/WEBP/GIF/HEIC only). Errors: `ShareBundleError` / `ShareRequestError` (`.code`, user-facing `.message`).
- Storage layout: `shares/<uid>/<shareId>/bundle.json` (Envelope JSON, AAD `vault:v1:share:bundle`) and `<uid>/<shareId>/<fileUuid>`
  (iv||ct, AAD `vault:v1:share:file:<fileUuid>`). The bundle is self-describing (labels included), document ids are re-randomised.
- Limits: expiry 1 h (−5 min skew) … 90 days, `maxViews` 1–1000, share password 8–128 chars (scrypt N=2^15,r=8,p=1),
  ≤ 20 documents and ≤ 50 files per link.
- `POST /api/shares/access` body `{ token, password?, intent: "view" | "download" }` → `{ status, … }` where status is
  `ok | downloaded | password_required | wrong_password | expired | revoked | exhausted | not_found | rate_limited | download_not_allowed | invalid_request | unavailable`.
  `ok` returns `{ expiresAt, allowDownload, bundle, files: [{ id, url }] }` (60 s signed URLs) and no owner/share ids.
  `download` only logs `downloaded` (no view counted). Rate limits: 60/5 min per HMAC'd IP (IPv6 /64), 30/5 min per token,
  8/15 min password attempts per token.
- Cron (`GET`): removes storage of shares that expired/were revoked in the last 3 days, then `purge_expired_shares('30 days')`
  (+ storage), then removes orphaned objects from `list_orphan_storage_objects('2 days')` (attachments objects without an
  `attachments` row, share folders without a `shares` row; up to 5×1000 per run), `purge_old_revisions()`, `purge_rate_limits()`.
- Storage INSERT policies also require `vault_storage_has_room(bucket)`: per user, `attachments` < 1 GiB + 64 MiB and
  < 20000 objects, `shares` < 1 GiB and < 2000 objects (sums `metadata.size` of existing objects in the owner folder).
- Sign-in rate limits: 30/5 min per HMAC'd IP, then either 10/15 min per remembered device (httpOnly `vault_sign_in_device`
  cookie, HMAC-bound to the email, set on successful sign-in, 180 days) or 10/15 min per email for unknown devices, so
  attempts against the owner's email cannot lock out a device that has signed in before. Owner mutations also require a same-origin request.
- Owner routes also require `rpc("vault_session_active")` after `getUser()` (401 when revoked, 503 when the check fails).
  `/api/shares/access` rejects cross-site browser requests (`sec-fetch-site` / `origin`) with 403. Cron also runs
  `purge_security_events()`.
- `createShareLink` takes optional `fileIds` (only those files are encrypted and uploaded); the stored `Share` keeps them as optional
  `fileIds`. Expiry presets are 1 h / 24 h / 7 d / 30 d / custom date (end of that day). Custom documents use `customTypeLabel`.

## Backup
User export: `.vaultbackup` JSON `{ format: "vault-backup", version: 1, createdAt, kdf, wrappedKey, items[], attachments[] (ciphertext b64), mac }`,
`mac = HMAC-SHA256(HKDF(VK,"vault-backup-mac-v1"), canonical body)`. Restore requires the backup's master
password, verifies MAC, decrypts with backup VK, re-encrypts with current VK, upserts by id (no duplicates),
re-uploads attachments, reports progress and partial failures. An attachment whose id is soft-deleted on the server (ids cannot be undeleted) is restored under a new UUID, re-keyed for that id, and the restored item’s file reference (`id`, `wrappedKey`, `sha256`) is rewritten; in skip-existing mode it is skipped when its item still exists. A KDF failure is reported as `key_derivation_failed`, not `wrong_password`.
Implementation notes (`lib/backup/`): the file also carries `userId` (source account; needed for AAD). `mac` is base64url over
the canonical JSON (sorted keys) of every other field. Creating a backup needs an **extractable** VK (HKDF needs raw bytes):
`getVaultKey()` must return one, or the caller passes a key unwrapped with `{ extractable: true }`. Attachment `sha256` is
of the stored ciphertext (iv||ct). Restore writes through caller-supplied `writeItem` / `writeAttachment` callbacks.
Guarantees and limits: export reads live server rows (needs the network; a revoked session is refused via `assertSessionActive`) for
`BACKUP_COLLECTIONS` (all item collections incl. `shares`, `profile`, `preferences`) and live attachments; deleted items, revisions,
access log, security events, devices and server `shares` rows are not included. The MAC is verified before any write. Restore writes
through `vault_upsert_item` with the current revision as base (`skip-existing` default, or `overwrite`, whose replaced version lands
in `vault_item_revisions`); conflicts and failures are counted in the report. Restore is not transactional; re-running in
`skip-existing` mode is idempotent for items already written. Export and restore record `backup_exported` / `backup_restored`.
Infra: `docs/OPERATIONS.md` (PITR, scheduled
encrypted `pg_dump`, storage backup, restore drills, migration safety check `scripts/check-migrations.mjs`).

## Offline / PWA
Offline start: `lib/vault/offline-identity.ts` keeps the user id in localStorage (`vault:offline-user`, only while offline mode is on) so
the vault can still be unlocked with the cached keyring when the login token expired and the auth server can't be reached. A definite "no
session" answer still signs out; sign-out and turning offline mode off remove it. Page transitions fall back to saved RSC payloads
(`vault-shell-rsc-v1`, or the confirmed OTA bundle) without a reload; links with a query string still need a full page load.
`<OfflineCopySync />` downloads missing files and reports whether app and files are saved; Settings shows "Ready" only then.
`public/sw.js` caches static assets, plus app-shell HTML while offline mode is on (never `/api/*`, Supabase origin, `/s/*`, or any
response with `Cache-Control: no-store`). Registered in production on the login and app layouts (not `/s`) so the installed app always
has an offline page; disabling offline mode keeps the worker but deletes its caches and the item/attachment mirror after flushing the outbox.
Implementation notes (`lib/pwa/`, `public/sw.js`, `components/offline/`):
- Request rules live in `lib/pwa/sw-rules.ts`; `public/sw.js` holds a generated copy between `<sw-rules>` markers that
  `tests/pwa/sw-sync.test.ts` keeps identical (`UPDATE_SW_RULES=1 npx vitest run tests/pwa/sw-sync.test.ts` regenerates it).
- Caches `vault-shell-v1` (exists only while offline mode is on; navigations to app routes, network-first, keyed by path without query, ≤ 40) and `vault-static-v1`
  (`/_next/static/*`, `/icons/*`, `/favicon.ico`, stale-while-revalidate, ≤ 300). Bypassed: non-GET, cross-origin, `/api`, `/s`,
  `/auth`, auth pages, prefetch/server-action requests, `/_next/image`, ranged or `Authorization` requests.
  Only 200 + same-origin (`basic`) + non-redirected responses are stored, so proxy redirects to `/login` are never cached.
- Deviation: partially prerendered (app) pages are always sent by Next with
  `private, no-cache, no-store, max-age=0, must-revalidate`, so a strict no-store rule would make offline reload impossible.
  Navigations with exactly that Next header are cached (the HTML is user-independent; no (app) server render reads the
  session). Responses carrying the auth refresh markers (`Pragma: no-cache` / `Expires: 0` from `@supabase/ssr`) or any
  other `no-store`/`private` are never cached; static assets keep the strict rule.
- Uncached navigations while offline get a self-contained offline page (503, `no-store`, `default-src 'none'` CSP).
- `/login` navigations are network-only: never cached, but they fall back to the offline page.
- `<PwaController />` registers only in production (`updateViaCache: "none"`), shows an "Update available" toast (SKIP_WAITING →
  reload on `controllerchange`), warms nav routes once per browser session while `vault:offline-enabled` is on (`WARM_URLS` creates
  the shell cache, which is the worker's opt-in signal), and deletes shell caches while the flag is off. Sign-out deletes every `vault-*` cache.
- `instrumentation-client.ts` captures `beforeinstallprompt` before hydration; `lib/pwa/install.ts` holds install state for
  `<InstallAppButton />`, which renders only when Chrome offers an install.

## Over-the-air updates (`lib/ota/`, `components/ota/`, `app/ota/manifest.json`, `public/sw.js`)
The Android app is a Capacitor shell that loads the deployed site (`server.url`), so a Vercel production deployment *is* the release.
Pages depend on the server (`proxy.ts` sessions, server actions, `/api/*`, `searchParams` rendering), so a static export, and with it
Capgo or any other plugin that swaps `webDir` bundles, would break sign-in and sharing. The service worker manages bundles instead.
Nothing native is ever delivered this way.

**Publish.** `git push` → Vercel build. `next.config.ts` calls `stampBuild()` once per build: `VAULT_BUILD_ID` (`<commit>-<time>`),
`VAULT_BUILT_AT`, version, channel (`production` / `preview` / `local`, from `VERCEL_ENV`) and `VAULT_MIN_NATIVE_API` (`ota.config.json`).
Every response carries `X-Vault-Build` and `X-Vault-Min-Native`; the prerendered `/ota/manifest.json` lists each JS/CSS/font file with its
SHA-256. There is no publish step. After a successful Production `deployment_status`, `.github/workflows/ota.yml` runs
`scripts/verify-ota.mjs`: commit, channel, every asset hash and the page header must match.

**Lifecycle (Android only; browsers never create a `vault-ota-*` cache).**
1. Check: on launch, resume and reconnect (at most every 5 minutes; a failed check or download retries on the next trigger).
2. Download: assets and signed-in page shells go to `vault-ota-bundle-<id>` in the background. Every asset must match its hash and every
   page must come from that build, otherwise nothing is staged. A finished bundle waits; one "Update ready" toast is shown per build.
3. Open session: page transitions keep using the confirmed build's payloads, so a deployment never reloads an app in use. Exception:
   a link with a query string (`?id=`, `?new=`) or a page outside `OTA_SHELL_URLS` opened after a deployment loads the new build.
4. Apply: the next launch, or Restart, loads the new build from the network.
5. Confirm: 3 seconds after a boot without an error boundary, the bundle becomes `confirmed`; only then is the install time recorded
   (`vault:ota-installed` in localStorage) and the previous bundle deleted.
6. Roll back: two unconfirmed boots, a reported crash or a chunk that fails its hash bring back the confirmed bundle and block that build
   for 24 hours; a newer build is tried at once. A 5xx page or (with offline access on) no network also serves the confirmed bundle.

Bundles hold build output and the same user-independent HTML/RSC as the shell cache. IndexedDB, the keyring, the outbox and preferences are
never touched. Sign-out deletes all bundles. Updates come only from the app's own HTTPS origin, channel-checked, with redirects rejected.
The manifest is not separately signed: hashes catch corruption and mixed deployments, while authenticity rests on TLS and on access to
GitHub and Vercel.

**Last updated** (Settings → About): web shows `builtAt` of the live deployment; Android shows the confirmed install time, or the newer of
the bundle's and the APK's build time when there is no later install. Both are available offline.

**Native changes** (plugins, permissions, Gradle, `capacitor.config.ts`) need a new APK. If web code *requires* one, raise `NATIVE_API`
in `android/app/build.gradle` and `minNativeApi` in `ota.config.json` to the same number; older APKs keep their confirmed bundle and
show "New app needed". APKs without `AppInfoPlugin` count as level 1.

**Settings.** Vercel: system environment variables exposed (default) and the production branch connected; set
`NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` (`openssl rand -base64 32`, Production, Sensitive) so a rolled-back build can still call server actions.
GitHub: repository variable `OTA_ORIGIN` if the domain is not `https://myvault-rose.vercel.app`. A custom domain also needs an APK built with `VAULT_APP_URL`.

## File ownership
Each implementer edits only the files in its scope. Shared files (`lib/types.ts`, `app/(app)/layout.tsx`,
`next.config.ts`) have one named owner; others request changes in their final output.
