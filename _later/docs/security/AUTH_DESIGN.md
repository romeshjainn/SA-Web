# Authentication Design

Status: Phase 03 design (Lead). Read with `CRYPTO_ARCHITECTURE.md` (key hierarchy) and `THREAT_MODEL.md`.
Decision record: ADR-0004 (KDF parameters + in-project auth). Spec §2 permits "Supabase Auth or an appropriately designed authentication architecture"; Supabase Auth cannot run in this environment (ADR-0002) and would add a second secret-handling surface, so authentication is implemented in-project on the same Postgres.

## 1. Two separate gates

| Gate | Proves | Secret used | Where checked |
|---|---|---|---|
| **Account authentication** | "This browser may access this account's ciphertext." | `authKey` = HKDF(MRK, "pv/v1/auth") | Server (`/api/auth/*`) |
| **Vault unlock** | "This person can decrypt." | MP-KEK = HKDF(MRK, "pv/v1/mp-kek") unwraps VK | Client only |

A valid session cookie alone never decrypts anything. Losing the session (or stealing it) exposes ciphertext only.

## 2. Flows

### Sign-up
1. Client: NFKC(master password) → strength check (zxcvbn-style, offline; weak passwords get honest warnings and require explicit acknowledgement; minimum length 12).
2. Client generates `salt_kdf` (16 B), VK (32 B), RK (32 B). Argon2id (worker) → MRK → authKey, MP-KEK. RK → recoveryAuthKey, RK-KEK.
3. `POST /api/auth/signup {email, kdf, authKey, recoveryAuthKey, wrapMP, wrapRK}`.
4. Server: validates (zod), rate-limits, stores `scrypt(authKey)` and `scrypt(recoveryAuthKey)` with per-user random salts; never sees MP/MRK/VK/RK.
5. Client shows the recovery key once (download/print/copy with clipboard auto-clear) and requires confirmation of the last group before continuing.
6. Server creates a session; client holds VK-derived keyring → unlocked.

Email ownership verification needs an outbound mail service, which conflicts with "no unnecessary third-party services"; it is **not implemented**. Consequence documented: an email is an identifier, not proof of ownership. Account recovery never relies on email.

### Pre-login and sign-in
1. `POST /api/auth/prelogin {email}` → `{kdf}`. Unknown email → deterministic fake kdf (salt = HMAC-SHA-256(pepper, "prelogin|" + email)[0..16], default params) so responses do not reveal account existence. Constant-ish timing.
2. Client: Argon2id → MRK → authKey; enforces the KDF floor (refuses weaker params).
3. `POST /api/auth/login {email, authKey}` → constant-time compare of scrypt hashes (dummy hash computed for unknown emails).
4. Success: `Set-Cookie` session + response `{wrapMP, kdf, userId}`; client unwraps VK (fail closed on GCM error).

### Unlock (session exists, vault locked)
Client re-derives MP-KEK from the master password and unwraps VK fetched from `GET /api/vault/keys` (wrapped material only). Wrong password ⇒ GCM authentication fails ⇒ stays locked. No server round-trip is needed to check the password (offline unlock works with cached wrapped keys, Phase 04). Failed unlock attempts are throttled client-side (exponential delay); offline guessing on a stolen device is bounded only by Argon2id cost (residual risk).

### Re-authentication (sensitive actions)
Export/backup, master-password change, recovery-key regeneration, session revocation of others, account deletion, revealing highest-sensitivity items (configurable): client re-derives authKey → `POST /api/auth/reauth {authKey}` → server sets `sessions.reauth_at = now()`. Sensitive endpoints require `reauth_at` within 5 minutes.

### Master-password change
Re-auth → new salt/params → new MRK → new authKey, MP-KEK → re-wrap VK → `POST /api/auth/password {newKdf, newAuthKey, newWrapMP}` in one transaction; all other sessions revoked.

### Recovery (forgotten master password)
1. User enters email + recovery key. Client derives recoveryAuthKey, RK-KEK.
2. `POST /api/auth/recover/start {email, recoveryAuthKey}` → if valid, returns `wrapRK` and a short-lived (10 min), single-use recovery token (hashed in DB).
3. Client unwraps VK with RK-KEK, user sets a new master password → new kdf/authKey/wrapMP; client also generates a **new recovery key** (old one is consumed) → `POST /api/auth/recover/finish {token, …}`. All sessions revoked; new session issued.
4. Without the recovery key there is no recovery: the server cannot decrypt anything. The UI says this plainly at sign-up and in Settings.

### Logout and lock
- Lock: wipe keyring + decrypted caches in memory; keep session. Triggers: manual, idle (default 5 min, configurable 1–60), tab hidden for > N minutes (configurable, default off), browser close.
- Logout: lock + `POST /api/auth/logout` (session revoked server-side) + clear local encrypted stores per policy + clear clipboard if we wrote to it.

## 3. Sessions

- Token: 32 random bytes, base64url; cookie `__Host-pv_session` (production, HTTPS) / `pv_session` (dev http). `HttpOnly; Secure (prod); SameSite=Strict; Path=/`. DB stores `SHA-256(token)` only.
- Lifetimes: idle 12 h (sliding, `last_seen_at` updated at most once per minute), absolute 7 days. Expired sessions rejected and purged.
- Session list (`GET /api/auth/sessions`): coarse label (browser family + OS parsed from UA, no IP stored in clear — IP is stored only as a keyed hash for rate limiting, not shown), created/last seen. Revoke one or all others (re-auth required for "all others").

## 4. CSRF, origin, rate limits

- All state-changing routes require: `SameSite=Strict` cookie, `Origin` header equal to the app origin (or `Sec-Fetch-Site: same-origin`), and header `x-pv-csrf: 1` (forces a CORS preflight for any cross-site attempt). JSON bodies only.
- Rate limiting (DB-backed fixed windows in `auth_rate_limits`, keyed by HMAC(pepper, ip) and HMAC(pepper, email)): prelogin 30/min/ip; login 10/15 min per email and 30/15 min per ip; recovery 5/hour per email; signup 5/hour/ip. Exceeding returns 429 with `retry-after`. Rate limits are checked **before** any scrypt work, and scrypt verifications run behind a small concurrency cap (G-12). Lockout is soft (delay), never permanent, to avoid lockout-DoS.

## 5. Server secret ("pepper")

`PV_SERVER_PEPPER` (≥ 32 random bytes, base64) is required in production. In development, if unset, a random pepper is generated once and stored in the local PGlite `app_secrets` table (dev only). The pepper only protects enumeration/rate-limit keys; it is never a vault key.

## 6. Data model (migration 0002)

- `users(id uuid pk, email citext-like lower unique, created_at, kdf jsonb, auth_hash bytea, auth_salt bytea, recovery_hash bytea, recovery_salt bytea, wrap_mp jsonb, wrap_rk jsonb, key_version int, deleted_at)` — RLS: a user can select/update only their own row; inserts happen through the privileged auth path (sign-up) which is reviewed.
- `sessions(id uuid pk, user_id fk, token_hash bytea unique, created_at, last_seen_at, expires_at, reauth_at, label, revoked_at)` — RLS owner policy.
- `auth_rate_limits(key bytea, window_start timestamptz, count int, pk(key, window_start))` — no access for `vault_app`; privileged only.
- `recovery_tokens(token_hash pk, user_id, expires_at, used_at)` — privileged only.

Pre-session operations cannot use `withUser` (there is no user yet), and in production the runtime role (`vault_runtime`) has no table privileges (ADR-0002 §5). They therefore go through a **small set of `SECURITY DEFINER` SQL functions** owned by the migration owner, with `SET search_path = pg_catalog, public`, `EXECUTE` granted only to `vault_app`, and narrow inputs/outputs:
`auth_prelogin(email)`, `auth_signup(...)`, `auth_login_material(email)` (returns hash/salt/kdf/wraps for constant-time comparison in Node), `auth_create_session(user_id, token_hash, label, expires_at)`, `auth_resolve_session(token_hash)` (returns user id + timestamps, touches last_seen_at), `auth_rate_limit_hit(key, window, limit)`, `auth_recovery_*`. They are called via `withAnonymous`, so the app never needs privileged connection access at runtime. Everything after a session is resolved runs through `withUser` + RLS. TypeScript callers live in `src/core/auth/server/*`.

## 7. What this design does not do

- No email verification / magic links (no mail service).
- No server-side recovery without the recovery key.
- No protection if the delivered JavaScript is malicious (web-crypto limitation; see threat model).
- WebAuthn/passkeys are Phase 19 and only add an optional unlock wrap; they never replace the master-password hierarchy.
