# Dependencies Policy

Single Next.js project; one `package.json` and lockfile. Install only what a phase needs, when it needs it. Pin exact versions (lockfile committed; `npm ci` in CI). Record the resolved versions in the ADR or `PROGRESS.md` when installed — **the planning tables below state no versions; resolved versions are recorded in the next section.** If package installs are unavailable (network off), record the limitation and continue with what is possible.

## Forbidden

| Item | Why |
|---|---|
| `vite`, `vitest`, `@vitejs/*`, `vite-*` plugins | Next.js only (ADR-0001); Jest replaces Vitest |
| Separate backend frameworks/servers (`express`, `fastify`, `koa`, `@nestjs/*`, standalone Node API) | Backend = Next.js Route Handlers/Server Actions |
| Monorepo tooling (turborepo, nx, workspaces) | Single project |
| Analytics/telemetry/error-reporting SaaS SDKs (Sentry, GA, etc.) | No telemetry/tracking |
| Runtime third-party CDNs for scripts/fonts | Self-host; strict CSP |
| Android Studio/SDK, emulators, Capacitor/Cordova/React Native, iOS simulators | Web-only |
| Home-grown cryptographic primitives | Use vetted primitives only |

## Resolved versions (Phase 01, 2026-11-26)

Exact versions from `package.json`, confirmed against `node_modules/<pkg>/package.json`. Node 24.11.1 in this environment (`engines.node` >=20).

| Package | Version | Type |
|---|---|---|
| `next` | 16.4.6 | dep |
| `react` | 19.3.0 | dep |
| `react-dom` | 19.3.0 | dep |
| `typescript` | 5.9.3 | dev |
| `tailwindcss` | 4.3.3 | dev |
| `@tailwindcss/turbopack` | 4.3.3 | dev |
| `zod` | 4.6.7 | dep |
| `server-only` | 0.0.1 | dep |
| `client-only` | 0.0.1 | dep |
| `@electric-sql/pglite` | 0.6.0 | dep |
| `pg` | 8.23.1 | dep |
| `jest` | 30.5.2 | dev |
| `jest-environment-jsdom` | 30.5.2 | dev |
| `@testing-library/react` | 16.3.3 | dev |
| `@testing-library/dom` | 10.4.2 | dev |
| `@testing-library/user-event` | 14.6.13 | dev |
| `@testing-library/jest-dom` | 8.0.0 | dev |
| `jest-axe` | 11.0.0 | dev |
| `@playwright/test` | 1.65.1 | dev |
| `@axe-core/playwright` | 4.14.1 | dev |
| `prettier` | 3.10.1 | dev |
| `ts-node` | 10.9.2 | dev |
| `fake-indexeddb` | 6.2.8 | dev |
| `eslint` | 9.39.5 | dev |
| `eslint-config-next` | 16.4.6 | dev |

Notes:

- `@supabase/supabase-js` and `@supabase/ssr` are **not installed** (ADR-0002): Postgres is reached through `pg` (production) and PGlite (local/tests). Supabase Auth is replaced by in-project authentication, decided in Phase 03.
- `npm audit` reports 18 moderate advisories, all in dev-only transitive dependencies (`glob`/`minimatch` via Jest's `test-exclude`). They do not ship in the production bundle. Re-review at every phase gate (rule 4).
- Tailwind 4.3 is wired through `@tailwindcss/turbopack` in `next.config.ts`; no separate `postcss`/`autoprefixer` is installed.

## Core (Phase 01)

| Package | Purpose |
|---|---|
| `next`, `react`, `react-dom` | Framework (App Router) |
| `typescript`, `@types/*` | Strict TypeScript |
| `tailwindcss` (+ `postcss`/`autoprefixer` as the installed Tailwind version requires) | Styling via design tokens |
| `@electric-sql/pglite`, `pg` | Postgres access: PGlite locally and in tests, `pg` in production (ADR-0002); replaces the Supabase client libraries |
| `zod` | Validation shared by client and Route Handlers |
| `server-only`, `client-only` | Enforce runtime boundaries |
| `eslint`, `eslint-config-next`, boundary-rule plugin (e.g. `eslint-plugin-boundaries` or import restrictions), `prettier` | Lint/format |
| `ts-node`, `fake-indexeddb` (dev) | Jest config loading; IndexedDB in tests |

## Testing (Phase 01 onward)

| Package | Purpose |
|---|---|
| `jest`, `jest-environment-jsdom`, `@types/jest` (via `next/jest`) | Unit/integration/component runner (SWC transform, no Babel/Vite) |
| `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom` | Component tests |
| `jest-axe` | Component-level a11y |
| `@playwright/test` (+ browsers) | E2E, responsive, PWA, offline, virtual authenticator |
| `@axe-core/playwright` | Page-level a11y |

## Security/crypto (Phase 03–04, 17, 19)

| Candidate | Purpose | Notes |
|---|---|---|
| Web Crypto (built-in) | AES-GCM, HKDF, CSPRNG, key wrapping | Preferred |
| Argon2id WASM (e.g. `hash-wasm` or `argon2-browser`) | Password KDF | Choose via ADR with licence/maintenance/audit review and measured browser benchmarks |
| `@simplewebauthn/server` + `@simplewebauthn/browser` (or direct WebAuthn) | Passkeys (Phase 19) | ADR; verify maintenance |
| `@zxcvbn-ts/core` (+ language packs) | Offline password strength | Self-hosted dictionaries |

## Data, finance, time

| Candidate | Purpose |
|---|---|
| `idb` | IndexedDB wrapper (encrypted store) |
| `decimal.js` or `big.js` | Money arithmetic — never floats |
| `date-fns` (+ `date-fns-tz`) or Temporal polyfill | Date/recurrence logic (ADR) |
| `rrule` or an in-house recurrence subset | Reminders recurrence (ADR) |

## Scanning, documents, media (Phase 07, 11)

| Candidate | Purpose |
|---|---|
| `tesseract.js` (self-hosted worker/core/language data) | On-device OCR |
| OpenCV.js build or a lightweight edge-detection alternative | Document boundary/perspective (ADR; mind bundle size, lazy-load) |
| `jscanify` or custom | Optional document-scan helper (evaluate) |
| `pdf-lib` | PDF generation |
| `pdfjs-dist` | PDF preview |
| `BarcodeDetector` (native) + `zxing-wasm`/`barcode-detector` polyfill | QR/barcode |

## UI

| Candidate | Purpose |
|---|---|
| Headless primitives (e.g. Radix UI / React Aria) | Accessible dialogs, menus, comboboxes — evaluate vs custom, ADR |
| `clsx`/`tailwind-merge`, `class-variance-authority` | Class composition |
| Chart library (e.g. Recharts or visx) | Charts with accessible table fallback (ADR) |
| `next/font/local` + self-hosted font files | Fonts, no CDN |
| PWA: hand-written `public/sw.js` or `serwist` (Next.js integration) | Service worker (ADR in Phase 02/04) |

## Rules

1. Every new dependency: purpose, licence check, maintenance/security review (`npm audit`), bundle-size impact, and (for security-relevant libs) an ADR.
2. Prefer built-in browser/Next.js capabilities over packages.
3. Lazy-load heavy libraries (OCR, OpenCV, PDF) with dynamic `import()`.
4. Run `npm audit` at each phase gate; review supply-chain risk for WASM/crypto/OCR packages in Phase 20.
5. A forbidden item discovered in `package.json`, configs or lockfile is a defect — remove it (`validate-kit.sh` and Phase 01 include a grep check).

## Accepted lockfile notes

- `package-lock.json` mentions `vitest` only as an **optional peer dependency** declared by `@testing-library/jest-dom`; it is not installed. `scripts/check-forbidden.mjs` checks installed packages and passes. Accepted (Phase 01 review CR-23).
