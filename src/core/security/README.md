# core/security

**Purpose:** HTTP security headers and the per-request CSP nonce (web hardening baseline in
`docs/SECURITY_PRINCIPLES.md`). Applied by `src/proxy.ts`.

**Public API (`headers.ts`):**
- `generateNonce()` — 16 CSPRNG bytes, base64.
- `buildContentSecurityPolicy({ nonce, isDev })` — strict nonce + `'strict-dynamic'` CSP.
- `buildSecurityHeaders({ nonce, isDev })` — CSP + base headers for pages.
- `buildBaseSecurityHeaders({ isDev })` — non-CSP headers.
- `buildApiSecurityHeaders({ isDev })` — base headers + `API_CONTENT_SECURITY_POLICY`
  (`default-src 'none'; frame-ancestors 'none'; base-uri 'none'`) + `Cache-Control: no-store`.

**Data shape:** plain `Record<string, string>` header maps; no Next.js dependency.

**Security notes:**
- No `'unsafe-inline'` for scripts. `'unsafe-eval'` only when `isDev`.
- `style-src-attr 'unsafe-inline'` is allowed so React `style` props work; `<style>` elements still
  require the nonce. See the comment in `headers.ts`.
- HSTS and `upgrade-insecure-requests` are production-only.
- Proxy matcher (`src/proxy.ts`) skips exactly `/_next/static/…`, `/_next/image` and `/favicon.ico`
  (anchored), so lookalike paths get the full header set. `/api` and `/api/*` (including unknown API
  routes) get the API header set. Excluded static assets get no proxy headers; a non-CSP baseline for
  them belongs in `next.config.ts` `headers()`.
- Permissions-Policy no longer lists the deprecated `interest-cohort` (console warning in Chrome).
- Tests: `tests/security/headers.test.ts`, `tests/security/proxy.test.ts` (unit: matcher + proxy
  function), `e2e/smoke.spec.ts` (real responses, lookalike and unknown-API paths).
