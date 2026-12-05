# core/errors

Typed error model shared by client and server.

## Public API (`@/core/errors`)
- `AppError(code, message?, { issues?, retryable?, cause? })` — `code: AppErrorCode`, safe `message`
  (defaults to `DEFAULT_MESSAGES[code]`), `issues` (path + safe message), `retryable`
  (default true for `rate_limited`, `offline`, `network`), `status` (from `HTTP_STATUS`), `toJSON()`.
- `isAppError(err)`.
- `toAppError(unknown)` — passes AppErrors through; anything else becomes `internal` /
  "Something went wrong." The original is kept only as `cause` (for redacted server logs).
- `errorResponse(err)` → `Response` with `{ error: { code, message, issues? } }`, `HTTP_STATUS[code]`,
  `cache-control: no-store`, `x-content-type-options: nosniff`.

## Codes and HTTP status
`validation` 400, `unauthorized`/`session_expired` 401, `forbidden` 403, `not_found` 404,
`conflict` 409, `payload_too_large` 413, `unsupported_media_type` 415 (wrong `Content-Type`),
`vault_locked` 423, `rate_limited` 429, `decryption_failed`/`integrity_failed`/`unsupported` 400,
`internal` 500, `offline`/`network` 503, `storage_quota` 507.

## Security notes
- The logger never logs a driver error's `detail`/`where`, redacts quoted values in messages, and in
  production logs SQLSTATE-coded `cause`s as `{ name, code }` only (`core/logging` README).
- Messages are user-presentable sentences; never put secrets, vault data, keys or input values in them.
- `cause`, `stack` and `retryable` are never serialised by `errorResponse`.
