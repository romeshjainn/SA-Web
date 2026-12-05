# core/auth/server

Server-only account authentication (Phase 03, `docs/security/AUTH_DESIGN.md`, ADR-0004). Every file
imports `server-only`. The server only ever sees `authKey` / `recoveryAuthKey` (client-derived,
login-only) and opaque envelopes (`wrapMP`, `wrapRK`); it never receives the master password, MRK,
VK or RK, and cannot decrypt anything.

## Endpoints (`src/app/api/**`, Node runtime, `force-dynamic`, `cache-control: no-store`)

Bytes are unpadded base64url. `kdf = {alg:"argon2id", v:19, m, t, p, salt}` (floor m ≥ 47104,
t ≥ 2, 1 ≤ p ≤ 4, 16-byte salt); envelope = `{v:1, alg:"A256GCM", iv (12 B), ct}`.

| Route | Body → response | Guards |
|---|---|---|
| `POST /api/auth/prelogin` | `{email}` → `{kdf}` (unknown email: deterministic fake kdf, same shape/default params) | CSRF, 30/min/IP |
| `POST /api/auth/signup` | `{userId (uuid v4), email, kdf, authKey, recoveryAuthKey, wrapMP, wrapRK}` → 201 `{userId}` + cookie; 409 if taken | CSRF, 5/h/IP |
| `POST /api/auth/login` | `{email, authKey}` → `{userId, kdf, wrapMP, keyVersion}` + cookie; generic 401 | CSRF, 10/15 min/email, 30/15 min/IP |
| `POST /api/auth/logout` | – → 204, session revoked, cookie cleared | CSRF |
| `GET /api/auth/session` | → `{userId, email, expiresAt, reauthValidUntil|null}` | session |
| `GET /api/vault/keys` | → `{kdf, wrapMP, keyVersion}` | session |
| `POST /api/auth/reauth` | `{authKey}` → `{reauthValidUntil}` | CSRF, session, 10/15 min/user |
| `POST /api/auth/password` | `{newKdf, newAuthKey, newWrapMP}` → `{revokedSessions}`; revokes all other sessions | CSRF, reauth ≤ 5 min |
| `POST /api/auth/recover/start` | `{email, recoveryAuthKey}` → `{recoveryToken, userId, wrapRK, keyVersion}`; generic 401 | CSRF, 5/h/email, 20/h/IP |
| `POST /api/auth/recover/finish` | `{recoveryToken, newKdf, newAuthKey, newWrapMP, newRecoveryAuthKey, newWrapRK}` → `{userId}` + cookie; revokes all sessions; token single-use, 10 min | CSRF, 20/h/IP |
| `GET /api/auth/sessions` | → `{sessions:[{id, label, createdAt, lastSeenAt, expiresAt, current}]}` | session |
| `DELETE /api/auth/sessions/[id]` | → 204 (404 for unknown or another user's id); clears cookie if current | CSRF, session |
| `POST /api/auth/sessions/revoke-others` | → `{revokedSessions}` | CSRF, reauth ≤ 5 min |
| `DELETE /api/auth/account` | → 204, user deleted (sessions/tokens cascade), cookie cleared | CSRF, reauth ≤ 5 min |

Errors: `{ error: { code, message } }` via `@/core/errors` (never echoes input). Status: 400
validation, 401 `unauthorized` (no cookie / bad credentials) or `session_expired` (dead session),
403 `forbidden` (CSRF; or reauth needed — then header `x-pv-reauth: required`), 404, 409, 413, 415,
429 `rate_limited` with `Retry-After` (seconds).

Clients must send `content-type: application/json` (bodies), `x-pv-csrf: 1` on every POST/DELETE,
and same-origin credentials.

## Public API (`@/core/auth/server`)

- `requireSession(request)` → `ResolvedSession {sessionId, userId, email, expiresAt, reauthFresh, …}`;
  `requireReauth(request)` (reauth within 5 min, else 403 + `x-pv-reauth`). Use `db.withUser(session.userId, …)` after it.
- `assertSameOriginMutation(request)`: `x-pv-csrf: 1` + `Origin` = app origin (`PV_APP_ORIGIN`, else the
  request URL origin) or, without Origin, `Sec-Fetch-Site: same-origin`; any other Sec-Fetch-Site → 403.
- `runAuthRoute(name, fn)`, `respond(result)`, `jsonResponse`, `AUTH_BODY_LIMIT` (8 KiB).
- Services (`service.ts`): `prelogin`, `signup`, `login`, `logout`, `currentSession`, `vaultKeys`,
  `reauth`, `changePassword`, `recoverStart`, `recoverFinish`, `listSessions`, `revokeSession`,
  `revokeOtherSessions`, `deleteAccount`. `authSchemas` (zod, strict objects).
- `setDbForTesting(db | undefined)` (`db.ts`, refused in production) — tests inject `createTestDb()`.

## Files

| File | Notes |
|---|---|
| `service.ts` | flows; pre-session via SECURITY DEFINER functions in `db.withAnonymous`, post-session via `db.withUser` |
| `session.ts` | `requireSession` / `requireReauth` over `auth_resolve_session` |
| `cookies.ts` | 32-byte tokens, SHA-256 in DB; `__Host-pv_session` + `Secure` in production, `pv_session` otherwise; `HttpOnly; SameSite=Strict; Path=/; Max-Age=7d` |
| `verifier.ts` | scrypt N=2^15 r=8 p=1 → 32 B, per-user 16-B salt, `timingSafeEqual`, dummy run for unknown accounts; ≤ 4 concurrent, ≤ 64 queued (then 429) |
| `rate-limit.ts` | `RATE_LIMITS`; hits committed in their own transaction before any scrypt |
| `pepper.ts` | `PV_SERVER_PEPPER`, else dev pepper in `app_secrets` (privileged; dev / PGlite only) |
| `request-guard.ts` | CSRF/origin guard; `clientIp` (first `X-Forwarded-For` hop only with `PV_TRUST_PROXY=1`, else the shared `unknown` bucket) |
| `user-agent.ts` | coarse label "Browser on OS"; no IP and no raw UA stored |
| `schemas.ts`, `errors.ts`, `http.ts`, `bytes.ts`, `db.ts` | validation, error constructors, response helpers |

## Data (migration `supabase/migrations/0002_auth.sql`)

`users` (email lower-case unique, kdf, auth/recovery scrypt hash + salt, wrap_mp, wrap_rk, key_version,
deleted_at), `sessions` (token_hash, created/last_seen/expires, reauth_at, label, revoked_at),
`auth_rate_limits`, `recovery_tokens`, `app_secrets`. All ENABLE + FORCE RLS with owner policies.
`vault_app`: column-level SELECT on own `users` row (not the recovery verifier) and own `sessions`
(never `token_hash`); UPDATE only `users(kdf, auth_hash, auth_salt, wrap_mp)` and
`sessions(revoked_at, reauth_at)`; DELETE own `users` row. No access to the other three tables.
Lifetimes are constants inside the SQL functions: idle 12 h (last_seen slid at most once a minute),
absolute 7 d, reauth 5 min, recovery token 10 min. Dead sessions are purged on resolve / new login.

## Security notes and residual risks

- Never log request bodies, keys, tokens or emails: log event names + user ids only. Tests scan
  captured logs and error bodies for canaries.
- Rate limits are checked before scrypt (tested with a spy). Lockout is soft (fixed windows); an
  attacker can still delay a victim's login by 15 min per email (T-24).
- Without `PV_TRUST_PROXY=1` all clients share one IP bucket (per-email limits still apply), so the
  per-IP limits become global: production behind a trusted proxy must set it. With it set, the
  first `X-Forwarded-For` hop is trusted — only safe if the proxy overwrites that header.
- Enumeration (G-03): signup returns 409 for a taken email (rate-limited); fake pre-login params
  use the defaults, so accounts created with non-default params are distinguishable from
  unknown emails.
- The SECURITY DEFINER functions trust their caller (the app server, as `vault_app`) to have
  verified the scrypt proof: SQL injection in server code could mint sessions or recovery tokens.
  All SQL is parameterised and lives in this folder.
- Recovery finish runs two scrypt derivations before the token is checked (bounded by 20/h/IP).
- Production with the `pg` driver and no `PV_SERVER_PEPPER` fails closed (500 on every auth route),
  rather than at startup (config tests/E2E allow production without it). Set `PV_APP_ORIGIN` in
  production so the origin check does not depend on the request URL behind a proxy.
