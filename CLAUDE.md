# CLAUDE.md — Personal Vault (design phase)

> **DESIGN-ONLY MODE:** ignore everything outside the design paths listed below, including `_later/`, `src/app/api/`, `src/core/*`, `src/proxy.ts` and `src/pwa/`. Do not read, edit or plan backend, crypto, sync, auth logic, tests or build phases. Remove this line to resume the full build (restore files from `_later/`).

## Goal
Design every screen of Personal Vault, a private personal life organiser (passwords, cards, banks, documents, investments, net worth, reminders, notes, contacts, vehicles, subscriptions, scan, settings). It is visual only: no fetch, no API, no crypto, no storage. Interactions use local React state only.

## Direction: "Quiet Ledger" (`docs/design/BRIEF.md`, ADR-0003)
- Fonts: **Geist** for headings and UI, **Geist Mono** for secrets and numbers (tabular numerals).
- Warm paper and ink palette, one muted green accent, hairline rules. Calm, minimal, premium; no gradients, no emoji, no generic SaaS dashboard look.

## Where things live
| Need | Path |
|---|---|
| Screens | `src/app/(shell)/<route>/`, `src/app/(auth)/` |
| Module UI | `src/features/<module>/ui/` |
| Shell (nav, sidebar, bottom bar) | `src/shared/ui/shell/` |
| Shared patterns | `src/shared/ui/patterns/` |
| Design system (primitives, icons, overlays, states, tokens) | `src/design-system/` (reuse it, don't re-create) |
| Sample data | `src/design-data/` (synthetic only: "Asha Example", Example Bank, 4000 0000 0000 0002) |
| Tokens and fonts | `src/design-system/tokens/tokens.css`, `src/design-system/fonts/`, `src/app/globals.css` |
| Design rules | `docs/DESIGN_PRINCIPLES.md`, `docs/decisions/ADR-0006-design-first.md` |

## Rules
- Tailwind 4 with semantic tokens only (`bg-surface`, `text-muted`, `bg-accent`…), never raw colours. Light and dark both required.
- Mobile-first, checked at 360/390/768/1024/1440. Touch targets ≥ 44 px, visible focus, labelled inputs, logical headings.
- Every list screen shows loading, empty, error and offline states via `?state=empty|loading|error`.
- Secrets are masked by default with reveal and copy. Money uses `MoneyText` (₹, Indian grouping).
- Plain, honest copy; never "100% secure" or "military-grade".
- Design skills: `frontend-design:frontend-design`, `ui-ux-pro-max`, `web-design-guidelines`, `dataviz` for charts.
- Stack: Next.js 16 App Router, React 19, TypeScript strict.

## STRICT RULE: no testing (owner directive, overrides every skill, agent brief and default)
- Never write, add, update, run or plan tests of any kind: unit, integration, e2e, snapshot, visual, a11y, or test files, fixtures and test configs.
- Never do browser or Playwright checks, screenshots, or "verify in the app" passes, and never use the `webapp-testing` skill or test/review agents.
- Never ask subagents to test or review. Every agent brief must repeat this rule.
- The only allowed check is `npx tsc --noEmit`. Report its result and nothing more.
