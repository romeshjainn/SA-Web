# core/logging

Structured, redacting logger. Isomorphic (server and client), no dependencies, **no telemetry**.

## Public API (`@/core/logging`)
- `logger`, `createLogger(bindings)` → `Logger` (`debug/info/warn/error(event, context)`, `child(bindings)`).
- `consoleSink` (the default sink: one JSON line per record), `getLogLevel()` — threshold from
  `PV_LOG_LEVEL` (`debug|info|warn|error`, default `info`).
- `redact`, `redactContext`, `redactString`, `redactErrorMessage`, `isSensitiveKey` — the redaction engine.

## Test-only API (`@/core/logging/testing`)
- `captureLogs({ level? })` → `{ records, text(), restore() }` for canary tests.
- `setLogSink(sink | null)`, `setLogLevelOverride(level | undefined)`.

These are deliberately **not** in the public barrel: production code must not be able to redirect or
silence all logs. ESLint forbids importing `@/core/logging/testing` and `@/core/logging/logger` from
`src/**` outside this folder.

## Record shape
`{ level, event, time (ISO), context }` — `context` is bindings + call context, deep-redacted.

## Redaction rules
Redaction errs on the side of hiding data; a few false positives in logs are acceptable, a leaked
secret is not.

- **Key name, substring** (case-insensitive): password, passwd, passphrase, secret, token, key, cvv,
  cvc, card, aadhaar, iban, account, ciphertext, plaintext, cleartext, decrypted, recovery,
  authorization, cookie, database_url, connectionstring, dsn, session, salt, nonce, credential,
  private, mnemonic, payload, email, phone, mobile.
- **Key name, whole segment only** (camelCase / snake_case / kebab-case segment or the whole key):
  pin, otp, pan, iv, ssn, cvv2, pwd, pw, pass, auth, bearer, jwt, seed, dek, kek, body, dob. These are
  segment-only so ordinary keys stay readable: `mapping`, `activity`, `bypass`, `passive`, `compass`,
  `author`, `authority`, `seeded`, `antibody`, `nobody`, `adobe`. `content` is not a sensitive key
  (it would hide `contentType`). The whole value of a sensitive key is replaced with `[REDACTED]`.
- **Value patterns** (every string, including the event name and object keys):
  - any string containing `CANARY-` → whole string (end-to-end test marker; tests also use
    non-canary secrets so redaction is proven without it);
  - URL userinfo: `scheme://user:pass@host` → `scheme://[REDACTED]@host` (scheme and host kept);
    scheme-less `user:pass@host` → `[REDACTED]@host`;
  - `Bearer <token>` of any length → `Bearer [REDACTED]`;
  - `Basic <base64>` → `Basic [REDACTED]` when it decodes to `user:pass` ("Basic plan" is kept);
  - free-text pairs `password=…`, `pwd: …`, `"secret": "…"`, `?token=…&` (also passwd, passphrase,
    pass, api_key, private_key, access_key, mnemonic, seed, otp, pin, cvv, credential) → value only;
  - JWT-like tokens;
  - Luhn-valid 13–19 digit runs, contiguous or separated by spaces, dashes or dots (also numbers);
  - 12-digit Aadhaar-like numbers starting 2–9, contiguous or 4-4-4 grouped (also numbers). No
    checksum is required: a mistyped number is still personal data;
  - hex blobs ≥ 32 chars;
  - base64/base64url runs ≥ 22 chars (a 128-bit key) containing upper case, lower case and a digit.
    Paths and identifiers without all three classes are kept (`/credentials/edit`).
- **Errors** → `{ name, message, code?, cause? }`. The message is redacted with the value patterns
  **and every quoted substring** (`"…"`, `'…'`) is replaced, because drivers quote the offending input
  (`invalid input syntax for type integer: "[REDACTED]"`). Driver fields such as `detail`, `where`
  and `hint` are never read. In production (any `NODE_ENV` other than `development`/`test`), errors
  that carry a PostgreSQL SQLSTATE `code` (5 chars) are logged as `{ name, code }` only. Stack only
  when `NODE_ENV=development`.
- Binary (`ArrayBuffer`/typed arrays) → `[Binary n bytes]`. Cycles → `[Circular]`.
- **Dropped keys**: a key named exactly `plaintext`, `decrypted`, `record` or `fields`
  (case-insensitive, any depth) is removed from the record entirely (not even `[REDACTED]`).
- Limits: depth 8, 100 entries per object/array, 2000 nodes, 2048 chars per string (hard cap
  16 KiB whatever `maxStringLength` says). Strings are cut **before** pattern scanning (at most
  limit + 256 chars are scanned) and every value pattern is linear-time (each variable-length run
  starts only where the previous char cannot extend it; all other repetitions are bounded). Guarded
  by `tests/core/logger-redos.test.ts` (100 fields × 4 KiB adversarial input < 200 ms).
- Logging never throws (getters that throw, failing sinks, etc. are swallowed).

Known gaps (defence in depth only): secrets with no recognisable key or shape (for example a short
password in free text without a `password=` label), homoglyph key names, and values exposed only via
`toJSON` are not detected.

## Security notes
**Callers must never pass raw record content to the logger.** Keys such as `content`, `text`,
`value`, `data` or `note` are deliberately *not* redacted (too broad: it would hide `contentType`,
form values, etc.), so decrypted or user-entered vault content passed under those names would be
logged. Log ids, counts and outcomes only (`recordId`, `fieldCount`, `status`).

Redaction is defence in depth, not permission: never pass secrets, decrypted vault data or keys to the
logger in the first place (`docs/SECURITY_PRINCIPLES.md` § Logging).
