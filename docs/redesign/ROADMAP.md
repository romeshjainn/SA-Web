# Execution Roadmap

The phases follow the Double Diamond: **Discover → Define** (problem), then **Develop → Deliver** (solution).
Each phase ends at a gate. The owner approves the gates; the orchestrator makes every decision inside them.
Status 2026-12-04: G0–G2 approved. **Owner blueprint (2026-12-04):** complete every planning, design and documentation phase now
(P3, P4 as a specification, screen specs, technical plan, task breakdown, QA plan, `IMPLEMENTATION_HANDOFF.md`); production
implementation (P5–P7) starts later from the handoff, without new discovery.

```
P0 Init ─G0─► P1 Discover ─G1─► P2 Define (UX) ─G2─► P3 Visual direction ─G3─► P4 Design system ─G4─►
              (parallel x3)                          (2–3 directions, parallel)

─G5─► P5 Build: shell first ─► feature waves (parallel x4) ─► P6 QA + a11y (loops with P5) ─► P7 Independent review ─G6─►
```

## Dependencies
| Phase | Needs | Can run in parallel |
|---|---|---|
| P1 | G0 (D1–D3 answered) | 3 domain researchers + 1 screenshot pass |
| P2 | P1 inventory + JTBD | Single architect; journeys can be split once IA is drafted |
| P3 | P2 IA + navigation model (directions must show the **new** structure, not old screens) | 2–3 direction explorers |
| P4 | Chosen direction (G3) | Tokens first; then component specs and motion spec in parallel |
| P5 shell | G4 tokens + primitives in `globals.css` / `components/ui` | — (orchestrator-owned, blocks all feature work) |
| P5 features | Shell merged | 4 feature devs, one module set each, separate worktrees |
| P6 | Each feature wave as it lands | A11y + visual QA run per wave, not only at the end |
| P7 | All waves merged, P6 clean | Reviewer is fresh: given the brief, not the implementers' reasoning |

---

## P0 — Initialization (done)
Deliverables: `README.md`, `ROADMAP.md`, `TEAM.md`, `briefs/01-discovery.md`, tooling inventory, open decisions.
**G0:** the owner approves the plan and answers D1–D6.

## P1 — Discover
Team: 3 × Product Discovery Researcher (one per domain) + orchestrator synthesis. Brief: `briefs/01-discovery.md`.
Deliverables in `docs/redesign/discovery/`:
- `inventory-<domain>.md`: every screen, object, field, action, state, overlay and entry point, with source file references
- `workflows.md`: step counts and friction for the top tasks (find, copy, reveal, add, edit, update a balance, pay a bill, share)
- `heuristic-audit.md`: usability problems ranked by severity, evidence-based
- `jtbd.md`: jobs, their frequency and urgency, and the contexts (phone in a queue, desktop admin, emergency lookup)
- `objects.md`: OOUX object map (objects, attributes, relationships, CTAs), built from the actual data types
- `screenshots/`: current UI at 375 / 768 / 1280, light and dark (needs D2)
**G1:** the owner accepts the findings and the problem framing.

## P2 — Define (UX architecture)
Team: Senior UX Architect, reviewed by the orchestrator. Skills: `frontend-design` (structure parts), `web-design-guidelines`.
Deliverables in `ux/`: IA and navigation model (mobile and desktop), sitemap, key user journeys, home/"today"
concept, search and quick-actions model, progressive-disclosure rules, simplified form flows, state
inventory (empty, loading, error, offline, locked), and low-fidelity wireframes (ASCII or HTML).
**G2:** the owner approves the IA, navigation and journeys.

## P3 — Visual direction
Team: Creative Director + 2–3 parallel explorers. Skills: `frontend-design`, UI UX Pro Max (if installed), `dataviz` for money views.
Each direction is a working, isolated HTML prototype of the **same 12 screens** in the new IA (unlock, Home, search,
results, password detail, Money, cards and bills, documents, preview, add/edit, privacy mode, settings), shown at phone and
desktop, light and dark, with a concept document (`visual-direction/concept-*.md`), inspected screenshots and a decision matrix
(`visual-direction/comparison.md`). Brief: `briefs/03-visual-direction.md`. The Creative Director recommends one, with reasons and the risks of the others.
**G3:** the owner selects the direction (or a combination of them).

## P4 — Design system
Team: Design Systems Engineer (+ UX & A11y Specialist for contrast and target sizes). Skills: `frontend-design`,
`web-design-guidelines`, Emil Kowalski guidance (motion, if installed).
**Preparation phase (now): specification only**, in `design-system/`. Implementation in P5 then delivers: token set (colour, type scale, spacing, radius, elevation, motion) implemented in `app/globals.css`;
restyled `components/ui` primitives; component standards (list rows, detail panes, sheets, forms, masked values,
empty/skeleton states); responsive rules; motion spec; a dev-only reference page that renders every component.
**G4:** the owner approves the design system.
**G5:** the owner approves the start of full implementation. This can be combined with G4.

## P4b — Implementation preparation (documentation only)
In parallel where independent (brief `04-specs-and-technical.md`): `screens/search.md`, `ux/privacy-security.md`,
`ux/responsive-behavior.md`, `technical/architecture.md`, `technical/store-contract.md`, `technical/dependencies.md`.
After G3: design-system spec, `screens/*` specs, `technical/file-ownership.md`, `technical/implementation-order.md`,
`implementation/*`, `qa/*`, `deferred/*` and `IMPLEMENTATION_HANDOFF.md`.

## P5 — Build
1. **Shell (orchestrator):** the new navigation, layout, top-level search, quick add and theme in
   `app/(app)/layout.tsx`, `components/layout/**`, `lib/nav.ts`. Merged before any feature work starts.
2. **Feature waves (Agents 6–9, parallel, worktree isolation):** each rebuilds its modules' screens against the
   design system and the existing store API, and updates its UI tests. The orchestrator reviews and merges each one.
   Shared components a feature dev needs go through the orchestrator (request → build in `components/common` → reuse).
Checks per wave: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.

## P6 — QA and accessibility (continuous during P5)
Team: UX & A11y Specialist + Visual QA Engineer. Skills: `web-design-guidelines`, `webapp-testing`, Impeccable (if installed).
Per wave: screenshots at 375/768/1280 in light and dark, keyboard and focus pass, contrast, touch targets,
reduced motion, empty/loading/error/offline states. Defects are logged in `qa/`, and the owning dev fixes them.

## P7 — Independent review
Team: Independent Design Reviewer (fresh context: given the brief and the running app, not the implementation notes).
Output: `qa/final-review.md` with ranked issues. The orchestrator resolves them or justifies each one, and a final QA pass follows.
**G6:** the owner approves the redesign.

## Risks
| Risk | Mitigation |
|---|---|
| Redesign drifts back to the current layout (as in past attempts) | Directions are built from the P2 IA, not from current screenshots; the reviewer explicitly checks for this |
| Breaking encrypted data flows | Data layer is read-only; logic tests must stay green; store API is the contract |
| Merge conflicts between parallel devs | Strict file ownership; shared files are orchestrator-only; worktrees; one merge at a time |
| 148 test files, some asserting old markup | Update UI tests only when behaviour is preserved; never weaken logic tests |
| Android/PWA regressions (safe areas, back button, offline) | Shell keeps `android-back-handler`, safe-area insets, and the offline and lock flows; QA checks them on a mobile viewport |
| Token cost of many agents | Smallest effective team per phase; ≤ 4 concurrent agents |
