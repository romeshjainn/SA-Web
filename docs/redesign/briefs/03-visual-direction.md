# Brief 03 — Visual direction (Phase 3) · Gate G3

Status: in progress (2026-12-04). Owner: Creative Director (orchestrator) · Builders: three Visual Designers, one each for A, B and C · Reviewer: independent critic.

## Fixed inputs (do not change; read before designing)
- `README.md` (scope, guardrails), `decisions-g1.md`, `decisions-g2.md` (owner decisions incl. per-device privacy, CVV/passwords always hidden, UPI copy).
- The **approved architecture**: `ux/information-architecture.md`, `ux/navigation.md`, `ux/screens.md`, `ux/interaction-rules.md`, `ux/wireframes.md`.
  The direction changes **visual language, hierarchy expression, composition and interaction presentation**, never the IA: 4 destinations
  (Home · Vault · Money · Search), inline row copy (CVV separate), Needs you + Quick access on Home, Money with Update all and Bills & dues,
  one detail template, privacy mode with single-value reveal, Undo toasts, T3 erase as a page, no swipe-only, nothing covering copy buttons.
- `discovery/requirements-privacy.md` (R-PRIV) and `discovery/requirements-destructive-actions.md` (R-DEST).
- Fictional data: `visual-direction/prototypes/shared/data.js` sets `window.ROMOS_SAMPLE`, generated from `lib/sample-data.ts` (holder "Asha Rao", today 2026-12-04).
  Use only this data. Never use real data. Never read `.env*`.

## Prototype requirements (all three directions, identical coverage)
- Location: `visual-direction/prototypes/<a|b|c>/`, entry `index.html`, plain HTML/CSS/JS, no build step, no npm installs, opens from `file://`.
  Load `../shared/data.js`. Google Fonts `<link>` is allowed (the app would use `next/font/google`, no new package). Icons: **Lucide only**
  (the app's icon set), e.g. inline SVG or a CDN build pinned to the major version in `package.json`.
- A small viewer bar (visually separate from the design) switching: **screen** (12), **viewport** (phone 375×812 frame; desktop 1280×800),
  **theme** (light/dark), **privacy** (on/off), **state** (default/empty/loading/error where relevant). Mirror all of it in the URL hash, e.g.
  `#screen=home&vp=phone&theme=dark&privacy=on&state=default`, so screenshots are reproducible.
- The 12 screens, using the architecture's screen IDs from `ux/screens.md`:
  1 Unlock · 2 Home (dashboard) · 3 Global search (empty query, recent) · 4 Search results (mixed types, inline copy) ·
  5 Password detail · 6 Money: bank accounts and balances (+ Update all) · 7 Credit cards and Bills & dues (+ Mark paid sheet) ·
  8 Documents library (Vault › Documents) · 9 Document preview · 10 Add/edit (a password or bank account form) ·
  11 Privacy mode (same screen privacy on vs one value revealed, privacy indicator, clipboard toast) · 12 Settings (incl. the Danger zone entry
  and the erase-vault page with password + typed ERASE).
- Must visibly demonstrate: masked values (`•••• 4821`), reveal toggle, copy feedback toast, Undo toast, focus ring, empty state, loading
  skeleton, error state, privacy indicator, and the destructive pattern. Interactions that matter (copy, reveal, privacy switch, Mark paid,
  Update all) should actually work in the prototype with local JS state.
- Phone is designed in its own right (375 first, 44 px+ targets, bottom tab bar, safe area). Desktop uses the space (sidebar + list/detail),
  not a stretched phone.
- **Accessibility:** WCAG AA contrast for text and UI in both themes. Compute and list the ratios for your key pairs. Visible focus.
  Respect `prefers-reduced-motion`. Motion 150–250 ms, functional only.
- **Avoid:** gradients, glows, glassmorphism, decorative blobs, oversized headings, banner heroes, card-in-card, generic AI dashboard tiles,
  KPI-tile walls, excessive whitespace, emoji icons.

## The three directions (each must stay true to its own language; do not converge)
| | A "Ledger" | B "Instrument" | C "Pocket" |
|---|---|---|---|
| Idea | Editorial precision; a well-set financial ledger | A precise professional tool; keyboard-first | A calm native-feeling mobile companion |
| Structure | **No cards.** Hairline rules, aligned columns, ledger rows; sections separated by type and rules | **Panels.** Contained surfaces, inset/sunken regions, 3-pane desktop (nav · list · detail), segmented controls | **Grouped inset lists.** Rounded group containers with inset dividers, large titles, sheets |
| Hierarchy carrier | Typography: size, weight, small caps, alignment | Density and structure: compact rows, columns, badges, keyboard hints (`kbd`) | Grouping and touch: big rows, clear group headers, pill actions |
| Type | A serif for page titles and large numbers + a sans for UI + mono for codes and numbers | A technical grotesk + mono used prominently for values | One humanist or rounded sans; mono only for numbers |
| Colour | Warm paper neutrals (light), warm charcoal (dark), one ink accent | Cool slate neutrals, dark mode treated as first-class, one precise accent; subtle category glyph tints | Soft neutral surfaces, one calm accent, muted category tints in circular icons |
| Density | Medium; rows ~48 px phone / ~44 px desktop | High; ~48 px phone / 36–40 px desktop | Comfortable; ~52–56 px phone / ~48 px desktop |
| Actions | Quiet **text** buttons ("Copy", "Reveal") | Icon buttons with labels on desktop, tooltips and shortcuts | **Pill** buttons with text and icon |
| Search | Full-width plain field; results under small-caps group headers | Command palette with keyboard legend; results as a dense table/grid | Large search field at the top; results in grouped lists |

## Deliverables per direction
1. Working prototype (above) and screenshots: all 12 screens × phone/desktop × light/dark as JPEG (quality 70, DPR 1) in
   `prototypes/<x>/screenshots/<nn>-<screen>-<phone|desktop>-<light|dark>.jpg`, plus empty/loading/error and privacy-revealed variants for
   at least Home, Search results and Documents. Capture with the isolated Playwright venv
   `C:\Users\vishwa\.venvs\romos-playwright\Scripts\python.exe` (write the script in `prototypes/<x>/tools/screenshot.py`).
   **Inspect the screenshots yourself and fix what is wrong** before reporting: clipping, overflow, horizontal scroll at 375, contrast,
   misalignment, inconsistent spacing.
2. `visual-direction/concept-<a|b|c>.md` covering: design philosophy · visual identity · typography (families, scale, weights, numerals) ·
   colour system (light and dark token tables with hex and contrast ratios) · spacing and density · component appearance · navigation
   presentation (phone/desktop) · card and list design · form design · search experience · empty, loading and error states · confirmation
   and destructive patterns · privacy indicators · light mode · dark mode · phone experience · how it serves E1–E5 · risks and weaknesses
   (be honest) · implementation notes for Tailwind v4 + shadcn (radix-nova) · screenshot index.

## Rules
Skills: load `frontend-design` first (creates), use `ui-ux-pro-max` as reference data (palettes, pairings, UX checks), `emil-design-eng`
for motion and interaction polish, and `impeccable` only to critique/polish your own work (never `impeccable init`/`document`, no hooks).
Write only inside your own `prototypes/<x>/` folder and your own `concept-<x>.md`. Do not touch `shared/`, app code, other directions or git.
No installs, no dev servers, no `.env*`. Report: files written, key decisions, known weaknesses, what you verified (contrast, screenshots) and what you didn't.
