# Concept B — "Instrument"

Phase: P3 Visual direction · Gate G3 · Author: Visual Designer B · Date: 2026-12-04
Prototype: `prototypes/b/index.html` (plain HTML/CSS/JS, opens from `file://`, data from `../shared/data.js`) · Screenshots: `prototypes/b/screenshots/`
Architecture: unchanged (4 destinations, one detail template, inline row copy, Needs you + Quick access, Money with Update all and Bills & dues,
privacy mode with single-value reveal, Undo toasts, T3 erase as a page). This document only covers the visual language.

---

## 1. Design philosophy
RomOS as **a precise professional tool**: the feel of a well-made measuring instrument or a good code editor, not a consumer app and not a
dashboard. Three ideas carry it:

1. **Readouts, not cards.** Every secret, number and amount is a *reading*. It sits in a sunken "readout" well, set in a monospace face, with the masked
   part dimmed and the visible digits bright (`•••• 4821`). The eye learns that "inset + mono = a value I can copy".
2. **Structure carries hierarchy.** Contained panels on a slate canvas, a 3-pane desktop (navigation · list · detail), compact 40 px rows, section bars,
   counts in mono, segmented controls. Weight and position say what matters; nothing is oversized.
3. **The tool tells you its state.** A status bar on desktop (privacy state, a live countdown when a value is revealed, keyboard legend) and a
   labelled privacy switch in every header. Keyboard hints (`Ctrl K`, `/`, `Ctrl B`, `Alt T`, `↵`, `Esc`) are printed where they apply.

Boldness is spent in one place: the **readout + status-bar system** for sensitive values. Everything around it is quiet.

## 2. Visual identity
- **Canvas and panels.** A cool slate canvas (`#E9EDF2` light / `#090D12` dark) holds white or near-black panels with a 1 px border and an 8 px radius.
  Panels never sit inside panels; inside a panel, depth is expressed by **sunken** regions (readouts, section bars, segmented tracks), never by a second card.
- **One accent: "signal cyan"** (`#006B85` light / `#4CC4DE` dark). Used only for: the active nav marker, primary buttons, focus rings, links, the privacy switch
  when on, and the revealed-value highlight. It is cool and technical and does not collide with the semantic red/amber/green.
- **Brand mark.** The Lucide `vault` glyph in an ink square next to the wordmark "RomOS" in Archivo 700. No logo art.
- **Category glyphs.** 28 px rounded squares (32 px on phone) with an 11 % tint of the category colour and a 22 % tinted border; passwords use a
  monogram letter instead of an icon so a list of 47 logins is scannable. Tints are deliberately desaturated.
- **No** gradients, glows, glass, blobs, illustrations, hero banners or KPI tiles. Shadows only on true overlays (palette, sheet, dialog, toast).

## 3. Typography
| Role | Family | Notes |
|---|---|---|
| UI | **Archivo** (variable, `wdth` 62–125, `wght` 400–700) | A technical grotesk with a width axis. Body at 100 % width; **section bars, group labels and tags at 87.5 % width (semi-condensed)**, which gives the dense, engineered labels without small caps or all caps |
| Values | **IBM Plex Mono** 400/500/600 | Used prominently: card, account and document numbers, IFSC, CVV/password masks, amounts, counts in section bars, keyboard hints. `tabular-nums` everywhere |

Scale (desktop / phone, px): 11.5 / 12 meta, kbd, tags · 12.5 / 13 labels, subtitles, section bars · **13.5 / 15 body and rows** · 15 / 18 pane and page titles ·
18 / 18 detail title · 20 readout big value · 26–28 Money headline value. Weights: 400 body, 550 secondary emphasis, 600 row titles, 650 headings, 700 wordmark.
Hierarchy comes from weight, colour (`ink` → `ink-2` → `muted`) and position before size. No uppercase labels anywhere.
Numerals: mono for values that are read or copied; Archivo tabular for dates in meta lines (mono dates looked typewritten, so they were moved to the UI face).
In the app both fonts load through `next/font/google` (no new package).

## 4. Colour system
Tokens live on the prototype frame (`assets/styles.css`) and are checked by `tools/contrast.js` (WCAG 2.x formula). All listed pairs pass.

### Light
| Token | Hex | Use | Key contrast |
|---|---|---|---|
| canvas | `#E9EDF2` | App background, top bars, status bar | ink 15.46:1 · muted 5.03:1 · accent 5.19:1 |
| panel | `#FFFFFF` | Panels, rows | ink 18.18:1 · ink-2 9.56:1 · muted 5.91:1 |
| sunken | `#F3F5F8` | Readouts, section bars, segmented tracks, kbd | ink 16.64:1 · muted 5.41:1 |
| line / line-strong | `#E1E5EB` / `#CFD5DE` | Hairlines, button borders (decorative; buttons are identified by their text) | — |
| control | `#7E8898` | Input and checkbox boundaries (WCAG 1.4.11) | 3.58:1 on panel · 3.28:1 on sunken |
| ink / ink-2 / muted | `#0E1621` / `#3B4656` / `#596577` | Text levels | see above |
| faint | `#7A8494` | Dimmed mask dots, counts in chips (non-essential) | 3.78:1 panel · 3.46:1 sunken |
| accent / on-accent | `#006B85` / `#FFFFFF` | Primary, focus, links | 6.10:1 on panel · white on accent 6.10:1 |
| accent-soft / accent-text | `#E1F1F5` / `#005A70` | Revealed value, Primary tag | 6.71:1 |
| danger / danger-soft | `#B3261E` / `#FCEBE9` | Overdue, destructive | 6.54:1 panel · 5.66:1 soft |
| warn / warn-soft | `#8A4F00` / `#FBF0DC` | Expiring | 6.56:1 · 5.81:1 |
| ok / ok-soft | `#1B7347` / `#E3F3EA` | Saved, paid, valid | 5.85:1 · 5.09:1 |
| Glyph tints | login `#6347B8` · card `#2C57B0` · bank `#17705F` · doc `#8E5A00` · note `#5F6470` · vehicle `#A8471A` · contact `#2A7A36` · bill `#AE3156` | Icon colour (bg = 11 % mix) | 5.34–6.78:1 on panel |

### Dark (first-class, not inverted)
| Token | Hex | Use | Key contrast |
|---|---|---|---|
| canvas | `#090D12` | Background | ink 16.10:1 · muted 6.75:1 · accent 9.52:1 |
| panel | `#11171F` | Panels | ink 14.89:1 · ink-2 10.01:1 · muted 6.24:1 |
| sunken | `#0C1117` | Readouts sit *darker* than the panel, so they read as inset | ink 15.66:1 · muted 6.56:1 |
| raised | `#18202A` | Buttons, toasts | — |
| line / line-strong | `#222B36` / `#2E3946` | Hairlines | — |
| control | `#617084` | Input boundaries | 3.57:1 panel · 3.75:1 sunken |
| ink / ink-2 / muted | `#E5EAF0` / `#B9C2CE` / `#8E99A8` | Text levels | see above |
| faint | `#6A7584` | Mask dots | 3.85:1 panel · 4.05:1 sunken |
| accent / on-accent | `#4CC4DE` / `#04212A` | Primary, focus | 8.80:1 on panel · 8.17:1 on accent |
| accent-soft / accent-text | `#0F2A33` / `#6FD3EA` | Revealed value | 8.71:1 |
| danger / soft | `#FF8A80` / `#2E1517` | | 7.89:1 · 7.44:1 |
| warn / soft | `#E9B44C` / `#2B2113` | | 9.52:1 · 8.35:1 |
| ok / soft | `#5CCF97` / `#11281D` | | 9.28:1 · 8.05:1 |
| Glyph tints | `#A895F0` `#86A9F2` `#5FCDB6` `#E0B062` `#A9B0BC` `#F2A071` `#79CF86` `#F28BAA` | | 7.05–9.50:1 on panel |

Other checked pairs: destructive button text (light white on `#B3261E` 6.54:1; dark `#11171F` on `#FF8A80` 7.89:1); toast text (light: white on ink 18.18:1;
dark: ink on raised); current chip (panel on ink 18.18:1 / 14.89:1).

## 5. Spacing and density
- 4 px base; panel gutters 8 px; panel padding 14 px; row padding 5×14 desktop, 8×16 phone.
- **Rows:** 40 px desktop single-line (two-line strip rows ~64 px), 52 px phone minimum; action-strip rows ~100 px on phone (title line + a 44 px strip).
- **Targets:** desktop inline buttons 26 px high (pointer; same names and order as phone), phone buttons and strip actions **44 px** high with 8 px gaps.
- Radius hierarchy: panel 8 · readout 7 · control 5 · chip/tag 4. Not one radius on everything.
- Desktop at 1280: sidebar 212 · list pane 468 (Money 520, Bills 500, Settings 360) · detail the rest. Home: two columns (Quick access | Needs you + Money).

## 6. Component appearance
| Component | Instrument treatment |
|---|---|
| Inline action button | Bordered "key": Lucide icon + word label (Username, Password, Number, Expiry 08/30, CVV, Account no., IFSC, All details, Show, Mark paid, Update). Press scales to 0.97 (120 ms); copy swaps the icon for a check for 1.5 s without renaming the button |
| Missing value | Same slot, dashed border, visible reason ("No CVV"), focusable `aria-disabled` |
| Sensitive value (`SensitiveValue`) | Mono 500; masked dots in `faint`, last 4 in `ink`; revealed value gets an accent-soft highlight plus "Hides in 24 s · Keep shown" inline |
| Readout | Sunken group of field rows: label (muted) · value · Show/Copy on the right; 40 px rows desktop, 60 px two-line rows phone |
| Privacy switch | Bordered control: lock icon + "Privacy on" + track; accent border and track when on. Phone: stacked "Privacy / On" to fit the top bar |
| Segmented control | Sunken track, raised selected segment, mono counts. Used for kind filters, Bills filter, result type toggles, category in forms |
| Section bar | 28 px sunken strip, semi-condensed label, mono count, right-aligned summary or section action ("Add", "Select", "Edit pins"). Sticky |
| Tags | 20 px, semi-condensed 600; soft semantic fills (Overdue, Expires in 25 days, Primary, Paid, Card/Bill marker) |
| kbd | Mono 11 px keycap with a 2 px bottom border |
| Toast | Ink slab (light) / raised slab with border (dark), icon + message naming field and item + second line; Undo and Close for U-open toasts |
| Collapsed section | Bordered 38 px row with chevron, bold title and a muted summary ("Branch · Sample Branch") |

## 7. Navigation presentation
- **Desktop:** sidebar on the canvas (not a panel): wordmark + collapse (`Ctrl B` in tooltip), **Search field with `Ctrl K`**, New, Home (overdue badge in mono) · Vault · Money;
  footer Settings, Lock vault, avatar. The active item is a raised white chip with an accent bar at the canvas edge. Content header (topline): breadcrumb context,
  page `h1`, privacy switch, "Synced 10:42". Status bar at the bottom. Vault type chips wrap in the list pane (3 lines at 468 px, zero-count chips included, current chip inverted).
- **Phone:** canvas-coloured top bar (title, Add on Vault views, privacy switch, sync icon, avatar) and a 4-item tab bar with an accent indicator line on top of the active tab and a
  red mono badge for overdue bills. Home's **Add** sits in its own bar above the tab bar, left-aligned, never over the copy column. Vault views: one chip row with fixed "All types"
  and "Filters · 0" buttons outside the scroller (divided by rules).

## 8. Card and list design
Lists are **ledger-dense rows inside one panel**, grouped by sticky sunken section bars; there are no per-item cards. Row = glyph · title (+ status tag) · subtitle
(mono masked number where relevant) · actions. Desktop keeps actions right-aligned on one line where they fit (passwords, documents, bills) and uses a second-line
**action strip** for cards and bank accounts; the CVV is separated by a gap and a vertical rule. On phone every strip spans the full row width (under the glyph),
so three 44 px actions fit at 375 px. Selected row: 7 % accent wash + 2 px accent bar. Paid bill rows stay in place, struck through, with Undo.
The **document face** in the detail is the only card-like object: a sunken plate built from saved fields (no fake scan), sharing the number's reveal state.

## 9. Form design
Forms open in the detail pane (desktop) or as a full page (phone) with a sticky sunken footer: Cancel · **Save login** (outcome label). Labels above fields, "Required" in the
label, the either-or rule stated once above the fields. Inputs have a 3:1 `control` border and a 2 px accent focus ring. Password input carries Show / Paste / Generate as
labelled keys and a 4-segment strength meter. Suggestion chips (saved emails/phones) under the username. Category is a segmented control. Optional fields sit behind
one collapsed row that lists its contents. Error state: a danger-tinted summary at the top with links to each field, plus inline messages with an icon (not colour alone).

## 10. Search experience
- **Desktop: command palette** (`Ctrl K`, or the sidebar field). Modal 680 px dialog at the top: large input with scope label and `Esc` key; result type toggles as a
  segmented control; results as a **dense grid**: item cell (glyph, title, subtitle with masked number) followed by action cells (Username · Password · Open site; Number · Expiry ‖ CVV;
  Account no. · IFSC · All details; Mark paid). The active row is raised; the active cell gets the focus ring. Footer legend: `↓↑` results · `→←` actions · `↵` open or run ·
  `Ctrl ⇧ C` copy number or username · `Ctrl ↵` all results · "Ctrl K is RomOS's while it has focus". Zero state: Go to chips, Recently used (5) with actions, Commands.
  Keyboard model implemented in the prototype: arrows move rows/cells, Enter runs the cell (palette stays open on actions), Esc steps back.
- **Phone:** the Search tab is a page: sticky search field with Clear, type toggles (segmented, horizontally scrollable), results grouped under section bars with the same
  row anatomy and 44 px inline copy, Commands last. Zero state: Go to buttons, Recently used, Commands, and "RomOS keeps no search history".

## 11. Empty, loading and error states
- **Empty:** one sentence of purpose + one primary action, with a muted Lucide icon in the heading line; no illustrations (Home welcome block with Login/Card/Document/Note
  and "Add sample data"; "No documents yet…"; "Nothing matches “hdfx”" with Add as note and Clear search; "No bills due").
- **Loading:** skeleton rows that copy the real row anatomy (glyph square, two lines, action block), container `aria-busy`, pulse only when motion is allowed.
- **Error:** inline block with a red alert icon, a plain cause and **Try again**; the rest of the shell stays usable. Detail-level errors (document preview) are an alert row inside the
  detail so the number and copy actions keep working.

## 12. Confirmation and destructive patterns
- **T1:** no dialog. Mark paid on a bill keeps the row in place, struck through, button becomes Undo; a persistent ink toast "Electricity bill marked paid" with **Undo** and Close.
- **Card bill without a statement:** the Mark paid **sheet** (phone bottom sheet / desktop dialog) "Record payment": amount prefilled from owed but **masked while privacy is on**
  with its own Show, paid-on date, "Also set amount owed to ₹0" ticked; Save → toast "… bill marked paid. Owed set to ₹0" with Undo.
- **Danger zone:** a red-outlined group at the bottom of Data & backup; buttons are neutral with red text (never a solid red button next to normal actions).
- **T3 erase page:** numbered steps (a real sequence): counted consequences in a mono table (47 passwords, 6 cards, 6 accounts, 25 documents, 7 notes, 6 bills and dates,
  3 vehicles, 6 wallets & investments, 0 files, 0 share links) + what is kept; Export backup; master password; "Type ERASE to confirm" (phrase in the label); the **only solid red
  button in the product**, always enabled, labelled "Erase 106 items and 0 files". Pressing it with missing input shows inline errors and focuses the first one (implemented).

## 13. Privacy indicators
- Header switch "Privacy on/off" on every unlocked screen (phone and desktop), accent when on. Per device, defaulting to on (G2 #3); Settings index reads "On, this device".
- Desktop **status bar**: "Privacy on: numbers and amounts hidden · passwords always hidden", and while a value is revealed, "1 value shown · hides in 24 s · Hide now".
- Phone: the same live strip appears under the top bar while a value is revealed.
- Masked values: dimmed dots + bright last 4; S3 `₹ ••••`; S1 `••••••••` even with privacy off; notes "Note hidden" with a lock glyph.
- One reveal at a time (a new reveal re-masks the previous), 30 s timer with Keep shown, re-mask on privacy on and navigation. Copy never needs reveal; the toast says
  "Copied IFSC for HDFC Bank · Clear your clipboard when you're done". UPI ID has its own Show and Copy in bank details (G2 #9) and is in "All details".

## 14. Light mode
Cool, bright and slightly technical: white panels on a pale slate canvas, ink text, the cyan used sparingly. Sunken readouts are a half-step darker than the panel, so values
look set into the surface. Toasts invert to an ink slab so they read instantly against white panels.

## 15. Dark mode
Designed as the primary professional mode, not an inversion: near-black canvas, panels a step lighter, **readouts a step darker than panels** (inset reads correctly in the dark),
brighter cyan for focus and the switch, semantic colours lifted to keep 7:1+. Category glyph tints are lighter pastels so they stay subtle. Toasts become raised slabs with a border.

## 16. Phone experience
Designed at 375 first: canvas top bar with a compact privacy switch, sticky section bars, full-width 44 px action strips under each row, bottom tab bar with safe area and a home indicator,
Add bar above the tab bar on Home, bottom sheet for Mark paid, full-page detail with ‹ Back, full-page forms with a sticky footer, T3 as a full page. Toasts sit above the tab bar
and the list gets matching bottom padding. The screenshot script checks the phone frame for horizontal overflow (none reported).

## 17. How it serves E1–E5
| | How Instrument helps |
|---|---|
| **E1 search and act** | `Ctrl K` from anywhere; the palette is a grid with copy actions per row and a printed keyboard legend; phone search results carry the same 44 px actions |
| **E2 copy a frequent item** | Home Quick access rows with word-labelled copy keys; copy check + toast naming field and item |
| **E3 bank number + IFSC** | Bank rows have the Account no. · IFSC · All details strip everywhere (Home primary account, Vault, search); the detail readout adds UPI with its own copy |
| **E4 update all balances** | Update all as a dense ledger: one row per balance, "was ₹ ••••" with Show, New balance field, No change key, Enter = save and next, saved state with Undo, sticky net footer |
| **E5 find + preview a document** | Documents list grouped by section bars with Show/Copy number on the row; the detail shows the number readout and a document face that shares its reveal, then files |

## 18. Risks and weaknesses (honest)
1. **Density can tip into busy.** At 1280 the Vault chip block wraps to three lines and the password list shows two copy keys on every row; it is efficient for a power
   user but heavier than A or C at first sight. Needs a usability check with the owner at 60 % phone use.
2. **Phone rows are tall.** Full-width 44 px action strips make card, bank and password rows ~100 px; a phone screen shows fewer items than C's grouped lists.
   This is the cost of always-visible, labelled actions.
3. **Desktop-flavoured identity.** The status bar and keyboard legend, the strongest Instrument devices, do not exist on phone; the phone version relies on readouts, section bars and
   segmented controls, so it is less distinctive there.
4. **Desktop inline buttons are 26 px.** Fine for pointer use, but on touch laptops/tablets in desktop layout they are below 44 px; tablet (768–1023) must use phone sizing.
5. **Mono for emails/URLs was removed**, but Plex Mono still gives long numbers a slightly typewriter feel; a narrower mono (e.g. Geist Mono, already in the app) would be denser.
6. **Masked dots in `faint`** pass 3:1 but not 4.5:1. They are decorative (the accessible name carries "hidden, ends in 4 4 4 4"), but low-vision users may see the mask as faint.
7. **Sample data gaps shape the screens:** no document files (preview shows a generated face + "No files yet"), no `accessedAt` (Recently used is simulated in the prototype),
   no `primary` flag (first account treated as primary, per the F-BANK rule), no bills due within 7 days (Needs you shows overdue card bills and Expiring soon only).
8. **Not covered by the prototype:** tablet rail, sidebar collapsed state, 320 px reflow, 200 % text, real screen-reader runs, the O-EXPORT dialog over the T3 page, offline banners.
9. **S2 last-4 mask on non-numeric IDs reads oddly:** UPI `sample.hdfc@upi` masks to `•••• cupi`. P4 should define a mask rule for handles (e.g. show the `@handle` part).
10. **Courier-like fallback risk:** if the web fonts fail, the mono stack falls back to Consolas/system mono and Archivo to the system UI font; layouts hold but character is lost.

## 19. Implementation notes (Tailwind v4 + shadcn radix-nova)
- **Tokens:** map to the existing CSS-variable scheme in `app/globals.css` under `@theme inline`: `--background`=canvas, `--card`/`--popover`=panel, `--muted`=sunken,
  `--muted-foreground`=muted, `--border`=line, `--input`=control, `--ring`=accent, `--primary`=accent, `--primary-foreground`=on-accent, `--destructive`=danger; add
  `--sunken`, `--ink-2`, `--faint`, `--accent-soft`, `--warn(-soft)`, `--ok(-soft)` and `--g-*` glyph tints as new variables (orchestrator-owned file). Dark values under `.dark`.
- **Fonts:** `next/font/google` `Archivo({ axes: ["wdth"] })` and `IBM_Plex_Mono({ weight: ["400","500","600"] })` replace Geist/Geist Mono; expose as `--font-sans` / `--font-mono`.
  Semi-condensed labels: a `font-stretch-[87.5%]` utility (`@utility cond`).
- **shadcn primitives:** Button (variants `key` = bordered inline action, `primary`, `ghost`, `destructive` only for T3), Switch (privacy), ToggleGroup (segmented), Command inside
  Dialog for the palette (the grid model needs custom row/cell rendering on top of cmdk or a bespoke grid combobox; cmdk is listbox-based), Sheet (phone) / Dialog (desktop) for
  Mark paid, Sonner for toasts (`duration: Infinity` for U-open), Collapsible for detail sections, Tooltip for shortcut hints, Skeleton.
- **New compositions:** `SensitiveValue` (mask by class, dim dots, reveal highlight, timer), `Readout` + `FieldRow`, `ActionStrip` (with CVV separator slot), `SectionBar`,
  `StatusBar` (desktop shell), `Kbd`, `CategoryGlyph`.
- **Motion:** 120 ms press scale, 150–250 ms ease-out (`cubic-bezier(.2,.8,.2,1)`) for sheet rise, palette pop (scale .97 + fade), toast entry; all disabled under
  `prefers-reduced-motion`. No skeleton pulse under reduced motion.
- The prototype renders phone and desktop as separate layouts behind a viewer switch; the app would use breakpoints (`md`, `lg`) on the same components.

## 20. Screenshot index
All JPEG, quality 70, DPR 1, in `prototypes/b/screenshots/`, named `<nn>-<screen>-<phone|desktop>-<light|dark>[-variant].jpg`, captured by
`prototypes/b/tools/screenshot.py` (privacy on unless the name says `privacy-off`).

| # | Screen | Base (×4: phone/desktop × light/dark) | Variants (×4 each unless noted) |
|---|---|---|---|
| 01 | Unlock | `01-unlock-*` | `-error` (wrong password + countdown) |
| 02 | Home | `02-home-*` | `-empty`, `-loading`, `-error`, `-privacy-off`, `-focus` (desktop only: focus ring on a row action) |
| 03 | Global search (empty query) | `03-search-*` (desktop = palette over Home) | — |
| 04 | Search results "hdfc" | `04-results-*` | `-empty` (no results), `-loading`, `-error`, `-privacy-off` |
| 05 | Password detail | `05-password-*` | — |
| 06 | Money: balances | `06-money-*` | `-update-all`, `-privacy-off` |
| 07 | Cards and Bills & dues | `07-bills-*` | `-markpaid` (sheet/dialog), `-undo` (paid row + Undo toast), `-card` (credit card detail) |
| 08 | Documents | `08-documents-*` | `-empty`, `-loading`, `-error`, `-privacy-off` |
| 09 | Document preview | `09-document-*` | `-error` |
| 10 | Add / edit login | `10-form-*` | `-error` (validation summary) |
| 11 | Privacy mode (bank detail) | `11-privacy-*` (privacy on, masked) | `-revealed` (one value revealed + countdown + clipboard toast), `-privacy-off` |
| 12 | Settings | `12-settings-*` (index) | `-data` (Danger zone entry), `-erase` (T3 erase page) |

## 21. Verification
- **Contrast:** computed for every token pair above (`node prototypes/b/tools/contrast.js`): all pass the stated minimum.
- **Screenshots:** captured with the isolated Playwright venv; the script reports console errors and horizontal overflow inside the phone frame (none reported in the final run).
  Inspected by eye; fixes made during inspection are listed in the report to the orchestrator.
- **Interactions working in the prototype:** copy (clipboard + toast + check), reveal (one at a time, 30 s timer, Keep shown, Hide now), privacy switch (re-masks, live-region text),
  Mark paid (bill: inline + Undo toast; card: sheet → save → Undo toast), Update all (Enter = save + next, empty Enter / No change, Saved · Undo, Done summary), inline Update on
  Money rows, palette keyboard model, T3 validation on press, expand "Show all" in Needs you.
- **Not verified:** screen readers, real touch devices, 320 px and 200 % text, offline behaviour, Android back.
