# ADR-0006: Design-first pass (non-functional screens before the backend)

- Date: 2026-11-26
- Status: Accepted (owner directive)

## Decision
Phases 03 (client and UI) and 04–19 are paused. Every screen of the app is built first as a static, non-functional design: it uses the real design system (ADR-0003, Quiet Ledger) with synthetic sample data from `src/design-data/`, and has no API calls, crypto, storage or backend. Interactions are local only (open/close dialogs and sheets, switch tabs, reveal or mask with fake values). Nothing persists.

## Rules
- All sample data is obviously synthetic, for example "Example Bank" and card numbers from the 4000 0000 test range. No real institutions' credentials, and no real people.
- Screens live at their final routes, so wiring them up later replaces `src/design-data` imports with repository hooks.
- Design agents load `frontend-design`, `ui-ux-pro-max`, `web-design-guidelines` and `dataviz` (for charts).

## Consequences
The kit's "no placeholders or mock data" rule is suspended for UI only, until each phase is wired up. `src/design-data/` must be deleted by Phase 21.
