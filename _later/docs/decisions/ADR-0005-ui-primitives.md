# ADR-0005: Custom UI primitives on native elements (no headless UI library)

- Date: 2026-11-26
- Status: Accepted (Lead)
- Phase: 02
- Requirement IDs: S28, S30, A04

## Context
`docs/DEPENDENCIES.md` lists Radix UI / React Aria as candidates for accessible dialogs, menus and comboboxes. The product is security-sensitive (supply-chain surface), CSP-strict, and its design language is deliberately small.

## Decision
Build primitives in `src/design-system` on native platform features:
- Modal dialogs and sheets use `<dialog>` + `showModal()` (top layer, inert background, Esc, native focus containment), with our own focus-return and labelling.
- Menus, comboboxes, tabs and tooltips follow WAI-ARIA Authoring Practices patterns, implemented in-house and covered by keyboard and jest-axe tests.
- Icons are original inline SVG components; no icon font or CDN.
- No chart library: small SVG `BarChart`/`LineChart` inside a `ChartFrame` that always offers a data-table fallback (revisit with an ADR if Phase 13/14 needs more).

## Alternatives rejected
- Radix UI / React Aria: excellent accessibility, but each adds dozens of transitive packages; we need few components and want full visual control.
- Recharts/visx: heavy for the handful of charts planned.

## Consequences
- We own accessibility correctness → mandatory keyboard + axe tests per component; UX/A11y reviewer each UI phase.
- Smaller dependency surface and bundle.
