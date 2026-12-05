# core/validation

zod (v4) helpers shared by Route Handlers, Server Actions and the client.

## Public API (`@/core/validation`)
- `parseJsonBody(request, schema, { maxBytes = 64 KiB })` → parsed data, or throws `AppError`:
  non-JSON `content-type` → `unsupported_media_type` (415); declared or streamed size > `maxBytes` → `payload_too_large`
  (the stream is cancelled, never fully buffered); malformed UTF-8/JSON → `validation`
  ("Request body must be valid JSON."); schema failure → `validation` with `issues`.
- `parseSearchParams(URLSearchParams | URL | Request | string, schema)` — repeated keys become arrays.
- `zodIssuesToAppIssues(issues)`, `validationError(zodError)`.
- `staticIssueMessage(text)` — declares a static custom (`refine`) message that may reach clients.
- UUID: `UUID_RE`, `uuidSchema`, `isUuid(v)` — the single UUID definition (canonical 8-4-4-4-12 hex,
  case-insensitive, any version/variant). Other layers should use `isUuid`/`UUID_RE`, not their own.
- Schemas: `isoDateSchema` (`YYYY-MM-DD`), `nonEmptyTrimmed(max)`, `base64urlSchema` (unpadded only; `=` is rejected),
  `moneyAmountSchema` (decimal string, ≤ 15 integer and ≤ 4 fraction digits).

## Issue shape
`{ path: "a.b.0", message }` — `(root)` for the top level. Messages are generated from the issue code
and schema bounds only; input values are never read. Input-controlled path segments (record keys that
are not simple identifiers) become `*`. At most 50 issues.

Custom (`refine`/`superRefine`) messages are **allow-listed**: a custom message reaches the client
only if it was declared with `staticIssueMessage("…")`, which accepts short sentences of letters,
spaces and `,.()'-` only (no digits, quotes, `@`, `:` or `=`). Any other custom message — including
one built from the input value — becomes "Invalid value." Pass string literals only.

## Security notes
`JSON.parse` error messages echo input and are never surfaced. Always pass a `maxBytes` sized to the route.
