# Testing Strategy

> **Lean mode (owner directive, 2026-11-26):** agents do not write or run tests (Jest, Playwright, axe, screenshots) and do not run independent reviews. The owner tests and reviews later. The only automated check is `npx tsc --noEmit` before each checkpoint commit.

Tooling installed for the owner's own testing (do not use Vite/Vitest):

| Layer | Tool | Command |
|---|---|---|
| Unit / integration / components | Jest via `next/jest` (projects `node` for `*.test.ts`, `jsdom` for `*.test.tsx`) | `npm test` |
| E2E / responsive / a11y | Playwright (Chromium) + `@axe-core/playwright` | `npm run test:e2e` |
| Synthetic data | `scripts/seed-synthetic.mjs` (canary strings) | `npm run seed:synthetic` |

Existing test suites written in Phases 01–03 are kept in `tests/` and `e2e/` for the owner to run. Use synthetic data only.
