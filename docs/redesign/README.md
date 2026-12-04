# RomOS Frontend Redesign — Source of Truth

Status: **Phase 3 — Visual direction** (with direction-independent specs in parallel) · Next gate: **G3** · Last updated: 2026-12-04

This folder is the single source of truth for the RomOS frontend redesign. Every agent reads this file first.
If an agent's work conflicts with this folder, this folder wins until the orchestrator changes it.

| File | Purpose | Owner |
|---|---|---|
| `README.md` | Vision, scope, guardrails, decision log, gate status | Orchestrator |
| `ROADMAP.md` | Phases, dependencies, deliverables, approval gates | Orchestrator |
| `TEAM.md` | Agent roster, tooling inventory, file ownership, briefing protocol | Orchestrator |
| `briefs/` | One brief per delegated task (the agent's full context) | Orchestrator |
| `discovery/` | Phase 1 outputs | Discovery agents |
| `ux/` | Phase 2 outputs (IA, journeys, flows) | UX Architect |
| `visual-direction/` | Phase 3: concepts A/B/C, prototypes, comparison, final decision | Creative Director |
| `screens/` | Screen-by-screen implementation specs (incl. `search.md`) | UX Architect / orchestrator |
| `technical/` | Source-tree architecture, store contract, dependencies, file ownership, order | Technical Architect |
| `implementation/` | Master plan, task breakdown, acceptance criteria, agent instructions | Orchestrator |
| `deferred/` | Backend/security work and known limitations outside this redesign | Orchestrator |
| `IMPLEMENTATION_HANDOFF.md` | Single entry point for the future implementation agent | Orchestrator |
| `design-system/` | Phase 4 outputs (tokens, components, motion, responsive rules) | Design Systems Engineer |
| `qa/` | Audit, accessibility and visual QA reports | QA / A11y / Reviewer |

## Product
RomOS (codebase package name: `vault`) is a private, single-user digital vault and life organizer:
passwords, documents, notes, bills and dates, vehicles, bank accounts, debit and credit cards, money
overview, emails and mobile numbers, shared links and settings. It runs as a web app, PWA and Android
app (Capacitor). Core value: **find anything in seconds, feel safe doing it.**

## Redesign mandate
- Rethink the whole frontend experience. The current UI is a **source of functional requirements, not a
  design template.** Do not inherit the current navigation, dashboard, layouts, cards, forms or hierarchy.
- Design from real user tasks (JTBD), not from data collections or the current route list.
- Optimize for final quality, not development speed. Do not spend effort on unrelated engineering.
- Methods: Double Diamond, JTBD, Information Architecture, Progressive Disclosure, OOUX, Design
  Systems Thinking, Human-Centred Design, Accessibility-First, Iterative Visual Design.

### Quality bar: avoid
Generic AI dashboard templates, excessive cards, oversized headings, huge banners, unnecessary forms,
random gradients, decorative clutter, excessive whitespace, inconsistent layouts, desktop layouts squeezed
into mobile, unnecessary animation. **Every element must justify its existence.**

## Scope: frontend only

**In scope:** `app/**/page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`, `template.tsx`
(presentation only), `components/**` (presentation), `app/globals.css`, `components/ui/**`, `lib/nav.ts`,
purely presentational helpers, and UI tests that assert markup.

**Out of scope (read-only for all agents):**
- `lib/crypto/`, `lib/auth/`, `lib/vault/`, `lib/sync/`, `lib/supabase/`, `lib/sharing/`, `lib/backup/`,
  `lib/files/` (transport/crypto), `lib/sms/`, `lib/query/`, `lib/ota/`, `lib/pwa/`, `lib/security/`,
  `lib/reminders/`, `lib/validation/`
- `lib/vault-store.tsx`, `lib/vault-store-core.ts`: these are the **data contract** the UI consumes
- `app/api/**`, `app/(auth)/_lib/**`, every `actions.ts` and `_lib/` server module, `proxy.ts`,
  `next.config.ts`, `capacitor.config.ts`, `android/`, Supabase schema, migrations and records,
  `package.json` dependencies (ask first)
- Domain logic tests under `tests/` (crypto, sync, sharing, store, validation…) must keep passing unchanged

**UI-composition rule (orchestrator ruling, P2):** UI-layer code in `components/**` (including `use-*.ts(x)` hooks such as
`components/credit-cards/use-bill-actions.tsx`, and `components/layout/vault-search.ts`) may be reworked to **compose existing store
actions and existing `lib/` helpers**, using `lib/` read-only, provided the **stored data is identical** to what an existing UI path
already produces. That means no new fields, no new value semantics and no changes to `lib/`. Examples that are allowed: extending search
indexing to more collections and fields (privacy-safe snippets); a single "Mark paid" that, when no statement exists, performs exactly the save
that today's "Add bill + Already paid" path performs; a bulk balance-update screen using the existing balance save. Not allowed: anything in
`lib/sms/` or other protected folders, or a new derived rule that changes what gets stored (e.g. auto-deducting a card payment from a bank balance:
see `future-improvements.md` F7, which needs an owner decision).

If a redesign needs data the contract does not expose, the agent **stops and reports it**. It does not
change the data layer.

## Guardrails for every agent
1. Read `README.md`, `TEAM.md` and your brief before working. Read `AGENTS.md`: Next.js 16 differs
   from training data, so check `node_modules/next/dist/docs/` before using an unfamiliar API.
2. Touch only the files your brief assigns. Shared files (`globals.css`, `components/ui/**`,
   `components/layout/**`, `components/common/**`, `lib/nav.ts`, `app/(app)/layout.tsx`) belong to the orchestrator.
3. Never invent facts, APIs or skill instructions. Say what you could not verify.
4. End every task with a report: files changed, decisions made, open issues, and what was verified and what was not.

## Owner requirements (binding, from G0)
- Product usability takes priority over visual decoration.
- The existing app is a source of functional requirements, not a design template.
- UX architecture is settled before visual design.
- **Three genuinely different** visual directions are explored, as actual prototypes rather than descriptions.
- Shared components and design tokens exist before parallel implementation starts.
- Every agent has clear file ownership.
- All modules follow one coherent design system.
- Every important interaction works, and mobile and desktop both get real design attention.
- Browser screenshots are inspected, not just captured.
- **No existing functionality is silently removed.** Any removal or merge is listed and approved at a gate.
- The final frontend is independently reviewed.
- Backend integration is a separate future phase. No backend, database, auth or encryption work.
- **Issue taxonomy (G1):** every finding is kept in exactly one class: UX problem (`heuristic-audit.md`), frontend defect and protected-logic defect (`functional-bugs.md`, FE vs PROTECTED), security issue (`security-findings.md`), future improvement (`future-improvements.md`). They are never merged.
- **R-PRIV** (`discovery/requirements-privacy.md`) and **R-DEST** (`discovery/requirements-destructive-actions.md`) bind every later phase.

## Data contract (from G0)
- The existing `useVault` store (`lib/vault-store.tsx`, `lib/vault-store-core.ts`) is the fixed data contract. Its implementation is never modified.
- Development and testing use the app's built-in fictional **sample data** (`lib/sample-data.ts`).
- UI-only state (view modes, filters, open panels) stays local to components.
- No separate mock app is built, so nothing has to be reconnected later.

## Test environment (from G0)
- The app allows one owner per Supabase project (`vault_owner` singleton), so testing uses a **local Supabase in Docker**
  built from the repo's own `supabase/` migrations, with a fictional owner and sample data only.
- Its values live in a gitignored env file loaded only by the test dev server (port 3100). The owner's `.env.local` is untouched.
- Credentials are never committed, logged, put in agent prompts or shown in screenshots. No auth or master-password bypass.
  Agents never use the owner's real account or data.
- Status: waiting for Docker Desktop to be started by the owner.

## Product name (from G0)
The UI is branded **RomOS**: navigation, branding, login, metadata and manifest name. Technical identifiers
(package name, storage keys, AAD strings, DB names) keep their current names.

## Baseline (from G0)
- `feat/document-cards-and-previews` @ `295857d`: WIP commit of all of the owner's previously uncommitted work (sanitized by SF-1, replacing `206ad1b`), followed by `fb1b4fe` (harness pages gated, SF-2). Unpushed.
- `redesign/romos`: rebased onto `fb1b4fe`. **All redesign work happens here.**
- Off-repo backup: `D:\VS Learn\romos-baseline-backup-2026-12-04\` (sanitized `wip-changes.patch` + untracked files + base commit).

## Decision log
| Date | Decision | By |
|---|---|---|
| 2026-12-04 | Redesign docs live in `docs/redesign/`; existing `docs/*.md` (architecture, security) remain authoritative for the backend | Orchestrator |
| 2026-12-04 | G0 approved: data contract, local Supabase test env, WIP baseline + `redesign/romos`, RomOS name, 7 gates, installs | Owner |
| 2026-12-04 | Installed `ui-ux-pro-max`, `impeccable`, `emil-design-eng` (user scope) and Playwright (isolated venv). See `TEAM.md` | Orchestrator |
| 2026-12-04 | Owner added binding requirements R-PRIV (privacy mode, high) and R-DEST (destructive actions, critical); see `discovery/requirements-*.md`. No auth, privacy, deletion or encryption logic changes | Owner |
| 2026-12-04 | Discovery package complete (3 inventories + synthesis); screenshot pass pending Docker | Orchestrator |
| 2026-12-04 | G2 approved (conditional on RM review); owner blueprint: finish all preparation docs now, implementation later | Owner |
| 2026-12-04 | Project `CLAUDE.md` is stale ("UI only, mock data, no backend") and lists six project skills that do not exist. Flagged to the owner; left unedited | Orchestrator |

## Gate status
| Gate | Name | Status |
|---|---|---|
| G0 | Plan & open decisions | ✅ Approved 2026-12-04 |
| G1 | Discovery findings accepted | ✅ Approved 2026-12-04 (all 11 decisions, see `decisions-g1.md`) |
| G2 | UX architecture (IA, navigation, journeys) | ✅ Approved 2026-12-04, Concept C + Money hybrid; 9 decisions in `decisions-g2.md`. **RM-1…RM-21 still under owner review** (`ux/removals-review.md`) |
| G3 | Visual direction selected | In progress (brief: `briefs/03-visual-direction.md`) |
| G4 | Design system finalized | — |
| G5 | Start full implementation | — |
| G6 | Redesign approved | — |
