# Responsive behaviour

Phase: P8 spec (brief 04 · S2) · Author: UX Architect · Date: 2026-12-04
Status: authoritative for **breakpoints, reflow, orientation, safe areas, short screens and text zoom**. It absorbs what was `interaction-rules.md` §14 (that section now points here).
Not restated here: navigation containers per breakpoint (`navigation.md` §1), row anatomy and action strips (`interaction-rules.md` §3), chrome budget (`interaction-rules.md` §2.2),
screen content (`screens.md`). Visual sizes, spacing and type scale are P4 (design system). Platform weighting: **60 phone / 40 desktop** (G2 #7).

## 1. Breakpoints

The project uses Tailwind v4's default breakpoints; `app/globals.css` defines no custom ones [verified: `node_modules/tailwindcss/theme.css:327-331`; no `--breakpoint` in `app/globals.css`].

| Width (CSS px) | Token | Role | Designed or verified |
|---|---|---|---|
| **320** | — (base) | Narrowest supported width (WCAG 1.4.10: 1280 px at 400 % zoom; small phones) | Must work: no horizontal page scroll, no lost function |
| **375** | — (base) | **Phone design width.** Every phone layout is drawn here first | Designed |
| 640 | `sm` | Not a layout switch. Used only for small refinements inside phone layouts (e.g. two-column form field pairs) | — |
| **768** | `md` | Tablet portrait: navigation rail, wider single pane | Designed |
| **1024** | `lg` | Desktop and tablet landscape: sidebar, list-detail split | Designed |
| **1280** | `xl` | **Desktop design width** | Designed |
| **1536+** | `2xl` | Wide desktop: content stays at readable widths, extra space goes to the detail pane | Verified, not separately designed |

Layout decisions use **width only**. Height has its own rule (§6). Device type, user agent and touch support never pick the layout; input type changes only hover affordances
(never hover-only actions, `interaction-rules.md` §3).

## 2. Phone layouts are designed, not shrunk
Phone is the primary platform. A phone screen is a different composition of the same objects, not the desktop squeezed:
- **One task per screen.** List → full-screen detail → full-screen edit (pushed), never a split (`navigation.md` §4).
- **Actions move to the thumb.** Tab bar, Home's Add, row actions, Update all footer and sheet buttons sit in the lower half; rare and destructive actions sit higher or deeper (`interaction-rules.md` §12).
- **Rows grow downward, not narrower.** Action strips take a second line (and a third at 320 or 200 % text) instead of shrinking targets below 44 × 44 px or truncating labels (`interaction-rules.md` §3).
- **Chrome budget:** at most 3 rows above the first item in a Vault view (`interaction-rules.md` §2.2).
- **Scoped tasks are bottom sheets**; longer tasks are pages. One overlay at a time (`interaction-rules.md` §1.5).
- **Desktop-only affordances have phone equivalents:** context menus → visible row actions + detail; keyboard shortcuts → visible controls; split view → push and Back.

## 3. Region × breakpoint

| Region | 320 | 375 (phone) | 768 (tablet portrait) | 1024 (desktop / tablet landscape) | 1280 (desktop design) | 1536+ |
|---|---|---|---|---|---|---|
| **Navigation** (`navigation.md` §1) | Bottom tab bar, 4 items, labels kept (no icon-only) | Bottom tab bar | Navigation rail (icons + labels) with search field and New | Sidebar; **auto-collapses to the rail while a detail is open at 1024–1279** so the list keeps ≥ 375 px (§8) | Sidebar expanded; collapsible (⌘B / Ctrl+B outside text fields) | Same as 1280 |
| **Top bar / content header** | Title · Add (Vault views) · privacy switch · avatar. **Sync icon moves into the avatar menu** ("Sync: up to date"); title truncates first | Title · Add · privacy switch · sync icon · avatar | Title · privacy · sync · avatar | Content header: title · privacy switch · sync status as text | Same | Same |
| **Lists** | Action strips wrap to a further line; chip row keeps fixed "All types" and "Filters · N", type chips scroll between them; zero-count chips off the row | One column; rows per `interaction-rules.md` §3; one chip row | One column, wider; chips wrap onto two lines, zero-count chips included; active filters as removable chips | List pane ≥ 375 px beside the detail | List pane ≈ 400–480 px; detail takes the rest | List pane capped (≈ 480 px), detail grows; line lengths capped (§3 note) |
| **Detail** | Full-screen page; field rows stack label above value when label + value + Show + Copy don't fit on one line | Full-screen page with ‹ Back · title · Edit · ⋯ | Full-screen page (single pane, push) | Detail pane in the split | Detail pane | Detail pane, content max width ≈ 720 px, left-aligned in the pane |
| **Sheets and dialogs** | Bottom sheets at full width; content scrolls inside; buttons stay reachable | Bottom sheets for scoped tasks (capture, mark paid, filters, pins); O-SHARE and O-LINK-PICKER are full-screen pages (`screens.md` §5); T2 confirm and O-DISCARD = centred dialogs | Bottom sheets or centred dialogs ≤ 560 px; palette not used (search field in the rail) | Dialogs and popovers (capture popover anchored to New; palette dialog ≈ 640 px top-centre) | Same | Same |
| **Forms** | One column; paired fields stack; Save bar sticky only on tall screens (§6) | One column, page; Save at the bottom, sticky above the keyboard while there is room | One column, centred, max ≈ 560 px | Form in the detail pane (or a page when launched from Home) | Same; Save bottom-right of the pane | Same, pane max width |
| **Tabular data** (bill history, balance history, Update all, sessions) | Stacked rows (label/value pairs); no table | Rows with two lines; no horizontal scrolling tables | Aligned columns allowed | Aligned columns | Same | Same |
| **Toasts** (`interaction-rules.md` §8) | Full width above the tab bar; list gets bottom padding equal to the toast height | Same | Bottom of the content area, above the rail's bottom | Bottom-right of the content area, never over the detail pane's primary actions | Same | Same |
| **T3 page** | Full-screen page, one column; final button not sticky | Full-screen page | Page | Page in the Settings content pane | Same | Same |
| **Settings** | Index → section page with Back | Same | Same | Two panes: index · section | Same | Same |
| **Home** | One column: Quick access → Needs you → Money line → Add | One column | One column, wider rows | Two columns: Quick access · (Needs you + Money line) | Same | Same, columns capped |

**Line length:** running text (notes, explanations) is capped at about 70 characters per line at every width. Lists and details never stretch edge to edge on wide screens.

## 4. Orientation (ruling D-9)
- **No orientation lock.** The PWA manifest still declares `orientation: "portrait-primary"` (`app/manifest.ts:14` [verified]); ruling D-9 removes it (orchestrator-owned change, with the RomOS rename).
  The Android shell's native orientation is in `android/` (out of scope) and is a P5 check.
- **Phone landscape** uses the phone layout chosen by width (a landscape phone is usually 640–932 px wide, so it may cross `md`: then the tablet layout applies) **plus** the short-screen rules (§6).
- **Tablet landscape** (≥ 1024 wide) gets the split view.
- Rotating keeps the route, the scroll position of the list, the open detail, form input and any reveal (rotation is not "leaving the screen").

## 5. Safe areas
`viewportFit: "cover"` is set (`app/layout.tsx:31-34` [verified]), so every edge must clear its inset:
- Top bar and full-screen pages: `safe-area-inset-top`.
- Tab bar, toasts, bottom sheets, sticky Save bars, Update all footer: `safe-area-inset-bottom` (and the Android gesture bar).
- Landscape: left and right insets on the shell and on full-width rows.
- No touch target inside the system gesture insets at the screen edges (predictive back, `interaction-rules.md` §10).
Today's code already uses these insets in the tab bar, drawers and file viewer (e.g. `components/layout/bottom-tab-bar.tsx:70`, `components/common/form-overlay.tsx:149`, `components/files/file-viewer-dialog.tsx:107` [verified]); the redesign keeps the practice.

## 6. Short screens (height < 500 CSS px)
Examples: landscape phone, 400 % zoom, split-screen on Android.
- Sticky elements **unstick** and scroll with the content: section labels, the form Save bar, the Update all footer, the T3 final button, the detail header.
- The tab bar stays (it is the only navigation on phone); toasts move to the top of the content area.
- Bottom sheets open at full height with their own scroll; the primary button is at the end of the content, not pinned.
- The on-screen keyboard counts: the available height is the visual viewport. When the keyboard leaves less than 500 px, the short-screen rules apply to that form [assumed: measured with `visualViewport`, P5 check on Android WebView and iOS standalone].

## 7. Text zoom and reflow
- **200 % text size** (browser or OS font scaling): no clipped or overlapping text; labels wrap rather than truncate on buttons; action strips wrap to another line; targets stay ≥ 44 px;
  masked values keep their last four digits visible (they never truncate into ambiguity).
- **400 % zoom at 1280** = 320 px layout (§1); everything in §3's 320 column applies.
- Text spacing overrides (WCAG 1.4.12) don't break rows: no fixed row heights; row height grows with content.
- Focused elements are never hidden (WCAG 2.4.11): `scroll-padding-top/bottom` equals the height of the sticky elements currently shown; a focused field scrolls clear of the keyboard and sticky bars.
- Numbers use tabular figures but never a fixed width that clips large amounts or long account numbers at 320.

## 8. Desktop split width
- At **1024–1279 px** the sidebar auto-collapses to the rail while a detail is open, so the list keeps **≥ 375 px**, the width the row anatomy is designed for (LD-01). It re-expands when the detail closes, unless the user collapsed it.
- If the list still can't get 375 px (window narrower than about 1024 px plus the rail), the layout is single-pane with push, as on tablet portrait.
- At ≥ 1280 the sidebar stays expanded and the detail pane takes the remaining width; at ≥ 1536 the list pane stops growing.

## 9. Check matrix for P5 / QA
Every key screen (Home, Search, Passwords list + detail, Cards detail, Money + Update all, Documents + preview, a form, a T3 page, Settings) at **320, 375, 768, 1024, 1280, 1536**,
in light and dark, privacy on; plus **phone landscape (short screen)**, **200 % text at 375**, **400 % zoom at 1280**, keyboard open on a form at 375, and Android gesture navigation
(safe areas, predictive back). Pass criteria: no horizontal page scroll (chip scroller excepted), no target under 44 px on touch layouts, no clipped labels, focus never obscured,
nothing lost relative to the 1280 layout.

## 10. Verified vs assumed
**Verified:** Tailwind default breakpoints and no custom ones (`node_modules/tailwindcss/theme.css:327-331`, `app/globals.css`); `viewportFit: "cover"` (`app/layout.tsx:31-34`);
manifest orientation lock still present (`app/manifest.ts:14`); safe-area use in current components (cited in §5).
**Assumed (P5):** pixel caps given as "≈" (final values are P4 tokens); keyboard measurement via `visualViewport`; landscape widths of common phones; Android shell orientation.
