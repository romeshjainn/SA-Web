# Brief 02 — UX Architecture (Phase 2, Define)

Status: **In progress** (started 2026-12-04) · Gate: **G2**
Rule: **no visual design in this phase.** No colours, fonts, styling, brand or high-fidelity mockups. Structure, behaviour and flows only.
Wireframes are low-fidelity: monochrome ASCII/markdown boxes showing hierarchy and placement, never styling.

## Source of truth (read before working)
`docs/redesign/README.md` (scope, owner requirements, data contract), `docs/redesign/decisions-g1.md` (binding decisions),
`docs/redesign/discovery/summary.md`, `jtbd.md` (incl. **owner frequency estimates**), `objects.md`, `heuristic-audit.md`,
`requirements-privacy.md` (**R-PRIV**), `requirements-destructive-actions.md` (**R-DEST**), `functional-bugs.md`,
`future-improvements.md`, and the three `inventory-*.md` for detail. `AGENTS.md` for stack constraints.

## Product goal for this phase
Rethink RomOS from a human perspective. Organise the product around **situations and jobs**, not data collections.
Optimize for the owner's frequency profile: **retrieve and copy passwords (very frequent); card details, documents, document numbers,
personal info, search, notes and bank balances (frequent); balance updates, bills and due dates (weekly); management (occasional).**
**Do not reproduce the current 13-destination navigation** or the current dashboard. Use the existing app only as functional requirements.

## Hard constraints
- Works entirely on the existing `useVault` store contract and its actions. No schema, storage, sync, auth, encryption, deletion-logic or
  business-logic change. If a concept needs data the contract lacks, log it in `future-improvements.md` terms; don't design around fake data.
- Related records may be **presented** together (vehicle papers with documents, card bills with other bills) without changing ownership.
- **No existing function may be silently removed.** Every function in the function catalogue maps to a place in the new architecture,
  or is listed as an explicit, justified removal or merge for owner approval.
- R-PRIV and R-DEST are binding. The UI must not promise deferred features (document/vehicle reminders, HEIC conversion).
- Platforms: phone (375 first), tablet (768), desktop (1280+), Android app shell (back button, safe areas), PWA, offline and locked states.

## Work packages
| WP | Owner | Output (in `docs/redesign/ux/`) |
|---|---|---|
| WP1 Function catalogue | Supporting researcher (code + inventories) | `function-catalogue.md`: every user-facing function, with ID, current location, object, frequency tier, file ref |
| WP2 Pattern research | Supporting researcher (web) | `research/patterns.md`: proven interaction patterns for each frequent job, with sources, applicability and anti-patterns |
| WP3 IA concepts | UX Architect | `ia-concepts.md`: **three genuinely different** IA concepts, each with a model, navigation sketch, and how J1–J16 play out. Evaluation matrix (task speed for frequent jobs, learnability, scalability, mobile fit, privacy and safety fit, functional coverage, build risk). Recommendation |
| WP4 Recommended architecture | UX Architect | `information-architecture.md` (model, sitemap, object placement, URL/deep-link scheme); `navigation.md` (phone, tablet, desktop, search, quick actions, Android back, empty/locked/offline); `screens.md` (every screen and overlay: purpose, content priority, primary/secondary actions, states); `flows.md` (J1–J16 step-by-step with taps before → after, error and edge paths); `interaction-rules.md` (progressive disclosure, overlay model, list/detail, forms, copy and reveal per R-PRIV, destructive actions per R-DEST, undo, feedback, keyboard, gestures, motion intent); `wireframes.md` (low-fi, phone and desktop, for the key screens); `preservation-map.md` (every WP1 function ID → new location, or a proposed removal/merge with reason); `defects-coverage.md` (how each FE defect B1–B18 is resolved by the architecture); `rationale.md` (decisions, alternatives rejected, risks, open questions) |
| WP5 Reviews | UX & Accessibility Specialist; Independent critic | `reviews/a11y-usability.md`, `reviews/critique.md` |
| WP6 G2 package | Orchestrator | `ux/summary.md` + revisions |

## Owner additions (2026-12-04, binding)
**Prioritize retrieval before management.** The five most important experiences, in order:
1. **Global search across the entire vault**
2. **Quick access to frequently used information**
3. **Copying passwords, card details and bank information**
4. **Updating bank balances conveniently**
5. **Finding, previewing and sharing documents**

- **Concept scoring:** every IA concept is scored primarily against E1–E5 (taps, time-to-value, discoverability, error risk, on phone **and**
  desktop), weighted by the owner's frequency profile. Visual simplicity alone earns no points. Secondary criteria (learnability, scalability,
  coverage, privacy/safety fit, build risk) are scored separately and shown.
- **No swipe-only navigation on mobile.** Every swipe or carousel interaction has a visible, tappable, keyboard-reachable equivalent.
- **Frequently used actions are immediately accessible**: no "More" menu, collapsed group or detail view standing between the user and copy,
  search or balance update for very frequent and frequent jobs.
- The three concepts must be **structurally** different (different organising principle and navigation model), not variants of one.
- The independent critique explicitly tests every concept and the recommendation for reversion to the old 13-destination structure.

### G2 presentation must contain
Three complete structural concepts · comparative scoring · recommended architecture · low-fidelity wireframes · desktop and mobile
navigation · complete function mapping (every catalogue ID) · resolution plan for all 18 frontend defects · accessibility findings ·
independent critique · clear trade-offs and design rationale. **No visual styling.**

## Quality bar
Every element justifies its existence. Usability over decoration. Fewer destinations, fewer taps for frequent jobs, one consistent
model for "find → open → act". Progressive disclosure for occasional management. One mental model across all objects.
Mobile is designed in its own right, not as a squeezed desktop.

## Report format (every agent)
Files written · key decisions · open questions · what was verified vs assumed. Write only to your assigned files. No code edits,
no git state changes, no installs, no dev servers, no `.env*` reads.
