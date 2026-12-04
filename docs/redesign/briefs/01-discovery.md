# Brief 01 — Product Discovery (Phase 1)

Status: **In progress** (started 2026-12-04). Code-based research now; the screenshot pass follows once the local test env is up.
Agents: Product Discovery Researcher ×3 (A, B, C), running in parallel · Synthesis: Orchestrator · QA: Visual QA Engineer (screenshots, needs D2)

## Goal
Build an evidence-based picture of what RomOS does today and where it fails its user, so that the
redesign can be built from real tasks. **Describe and assess; do not propose visual designs or new layouts.**
Do not treat the current structure as correct; record it so it can be questioned.

## Read first
`docs/redesign/README.md`, `docs/redesign/TEAM.md`, `AGENTS.md`, `lib/types.ts`, `lib/nav.ts`,
`app/(app)/layout.tsx`, `lib/sample-data.ts` (what realistic data looks like). `docs/ARCHITECTURE.md` is
for context only.

## Scope
Read any file. **Write only** to `docs/redesign/discovery/`. Do not edit code, run migrations, sign in to
services, or install anything.

| Agent | Domain | Starting points |
|---|---|---|
| A — Credentials & identity | Passwords, emails & mobile, personal details, settings, lock/unlock, shared links | `components/passwords`, `contacts`, `personal`, `settings`, `account`, `lock`, `shared`, `app/s/[token]` |
| B — Records | Documents, files & previews, notes, bills & dates, vehicles, relations | `components/documents`, `files`, `notes`, `important-dates`, `vehicles`, `relations` |
| C — Money & shell | Home, navigation, search, quick add, money, bank accounts, debit and credit cards, bills, SMS sync | `components/dashboard`, `layout`, `money`, `bank-accounts`, `debit-cards`, `credit-cards`, `cards`, `common` |

## Deliverables (each agent writes its own file; the orchestrator writes the synthesis)
1. `discovery/inventory-<a|b|c>.md`. For each screen or overlay: route or entry point, purpose, objects shown,
   fields (including which are masked), actions (primary/secondary, and how many taps), states (empty, loading,
   error, offline, locked, no-results), mobile and desktop differences, and source file paths.
2. In the same file, **Top tasks**: for the 5–8 most likely tasks in the domain, list the current steps and taps,
   friction points and failure modes. Examples: "copy a password on the phone", "find the passport number",
   "update a bank balance", "see what bill is due next".
3. In the same file, **Usability problems**: each problem gets evidence (file + behaviour), affected task,
   severity (critical / major / minor) and the heuristic it breaks. Include inconsistencies with other modules.
4. In the same file, **Objects**: object name, key attributes, relationships to other objects, and actions,
   taken from the types and the store, not from the UI.
5. In the same file, **Unknowns**: what could not be determined without running the app.

Orchestrator synthesis (after A–C report): `discovery/jtbd.md`, `discovery/objects.md` (unified OOUX map),
`discovery/heuristic-audit.md` (cross-module, ranked), `discovery/summary.md` (one page, presented at G1).

Screenshot pass (only after D2 is resolved): `discovery/screenshots/<route>-<375|768|1280>-<light|dark>.png`.

## Skills
`web-design-guidelines` (heuristic and a11y lens for the problem list). Do not load design-generation skills; this
phase is not about solutions.

## Thoroughness requirements (owner)
Do not rush. Cover **every** screen, field, action, state and major journey in the domain, with source file references.
Follow each screen into its overlays, sheets, dialogs, menus, empty/loading/error states and URL params (e.g. `?new=1`).
Record functionality that is easy to miss (keyboard shortcuts, long-press, swipe, Android back, haptics, privacy toggle,
offline, auto-lock, deep links, toasts/undo), because nothing may be silently removed in the redesign.

## Definition of done
Every route in `app/(app)/` and every overlay or sheet in the domain is listed with source references. No claim is
made without a file reference. No design proposals are made. The report includes files written, open questions,
and what was not verified.
