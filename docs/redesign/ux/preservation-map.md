# Function preservation map

Phase: P2 Define · WP4 · Author: UX analyst · Date: 2026-12-04 · Branch `redesign/romos` · **Revised 2026-12-04 by the UX architect (brief 02b): rows, counts and §3 updated to
the revised architecture; every gap G-1…G-24 now has a resolution (§3). G2 decisions propagated (brief 04 S2): LK-02, CRD-04, CRD-12, BANK-08, BANK-18, SHELL-29/30, G-19**
Inputs: `function-catalogue.md` (WP1, 436 IDs) → recommended architecture in `information-architecture.md`, `navigation.md`, `screens.md` (screen IDs and
"Hosts" lines), `interaction-rules.md`, `rationale.md` (RM-1…RM-17, rulings D-1…D-7), checked against `README.md`, `decisions-g1.md`, R-PRIV, R-DEST,
`functional-bugs.md` and `future-improvements.md`.
Owner rule: **no function is silently removed.** Every catalogue ID has exactly one row below. Anything that is not *Kept*, *Moved* or *Improved* is
listed in §1.2 for owner visibility, the full map is §2, anything `screens.md` doesn't settle is in §3, and the completeness check is §4.

## How to read this map

| Column | Meaning |
|---|---|
| ID | Catalogue ID (`function-catalogue.md`) |
| Function (short) | Shortened from the catalogue's function text (full text and source files stay in the catalogue) |
| Old location | First entry point from the catalogue's "Entry point(s)" column; "(+N more)" = further entry points listed there |
| New screen(s) / overlay | Screen IDs from `screens.md` (`S-` screen, `D-` detail, `F-` form, `O-` overlay). "(system)" = automatic behaviour hosted by that screen |
| Status | One class per row (below) |
| What changes for the user | The visible difference, or "unchanged" in substance |

| Status | Definition |
|---|---|
| **Kept as-is** | Same function, same place in the user's model; at most a restyle or rename that the user won't notice as a change of behaviour |
| **Moved** | Same behaviour, different place or entry point (e.g. Settings › Profile → My details; header button → FAB) |
| **Improved** | Same function, behaviour deliberately changed to fix a defect, a UX problem or an R-PRIV / R-DEST rule |
| **RM-n: …** | Change listed in `rationale.md` §5 for owner approval (removal, merge or replacement of an entry point or control) |
| **Merged into X** / **Replaced by X** (no RM number) | The architecture merges or replaces the function, but `rationale.md` §5 does **not** list it. Needs adding to the RM list or an explicit owner nod (see §3) |
| **Don't promise** | Kept only in an honest form: the UI stops promising behaviour that doesn't work (B2, B3, B15 type; G1 #8) |
| **Deferred-future** | Nothing to build now; logged as a future improvement |

Status precedence: an ID covered by an RM item takes the RM status even when the function itself survives (the RM line says where).
REM-13 and REM-15 are counted under *Don't promise* and also carry RM-13.
Undo in the notes follows ruling D-10 (`interaction-rules.md` §7.2): deletes with files or live share links show the store's real 10 s deadline; every other T1 undo stays available until dismissed (and through "Undo last change") while the vault is unlocked.

---

## 1. Summary

### 1.1 Counts per status and area
| Area | Prefix | Total | Kept as-is | Moved | Improved | Proposed removal/merge (RM-n) | Merged (not in RM list) | Replaced (not in RM list) | Don't promise | Deferred-future |
|---|---|---|---|---|---|---|---|---|---|---|
| App shell, navigation, system | SHELL | 54 | 27 | 3 | 18 | 6 | 0 | 0 | 0 | 0 |
| Home | HOME | 12 | 0 | 1 | 1 | 10 | 0 | 0 | 0 | 0 |
| Lock, unlock, login, session | LK | 30 | 25 | 0 | 3 | 1 | 0 | 0 | 0 | 1 |
| Settings | ST | 41 | 23 | 4 | 12 | 2 | 0 | 0 | 0 | 0 |
| Passwords | PW | 39 | 18 | 3 | 16 | 2 | 0 | 0 | 0 | 0 |
| Emails & mobile numbers | CT | 13 | 7 | 2 | 3 | 1 | 0 | 0 | 0 | 0 |
| Profile and personal details | PR | 9 | 2 | 6 | 1 | 0 | 0 | 0 | 0 | 0 |
| Shared links | SH | 24 | 15 | 2 | 6 | 1 | 0 | 0 | 0 | 0 |
| Documents | DOC | 37 | 16 | 3 | 16 | 1 | 0 | 0 | 1 | 0 |
| Files | FILE | 17 | 14 | 0 | 2 | 0 | 0 | 0 | 1 | 0 |
| Notes | NOTE | 25 | 12 | 2 | 9 | 2 | 0 | 0 | 0 | 0 |
| Bills & Dates | REM | 21 | 10 | 3 | 5 | 1 | 0 | 0 | 2 | 0 |
| Vehicles | VEH | 24 | 12 | 2 | 6 | 3 | 0 | 0 | 1 | 0 |
| Relations | REL | 7 | 5 | 0 | 2 | 0 | 0 | 0 | 0 | 0 |
| Money | MON | 20 | 3 | 2 | 12 | 3 | 0 | 0 | 0 | 0 |
| Bank accounts | BANK | 19 | 4 | 3 | 9 | 3 | 0 | 0 | 0 | 0 |
| Debit cards | DEB | 14 | 5 | 1 | 5 | 3 | 0 | 0 | 0 | 0 |
| Credit cards and bills | CRD | 21 | 3 | 3 | 12 | 3 | 0 | 0 | 0 | 0 |
| Card scanner | SCAN | 9 | 9 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| **Total** | | **436** | **210** | **40** | **138** | **42** | **0** | **0** | **5** | **1** |

**RM coverage check:** all 21 RM items in `rationale.md` §5 are mapped to their catalogue IDs (RM-1 SHELL-02/03 · RM-2 SHELL-18 · RM-3 HOME-03 ·
RM-4 HOME-06, MON-02, BANK-01 · RM-5 HOME-10 · RM-6 HOME-01/02/04/05/08/09/12 · RM-7 DEB-01, NOTE-01 · RM-8 BANK-02, DEB-03, CRD-02, VEH-04 · RM-9 VEH-05 ·
RM-10 ST-17 · RM-11 SH-02 · RM-12 CRD-11 · RM-13 REM-13, REM-15 · RM-14 PW-07 · RM-15 SHELL-08 · RM-16 ST-09 · RM-17 LK-02 · **RM-18 MON-07 · RM-19 SHELL-31 ·
RM-20 PW-15, CT-11, DOC-20, NOTE-20, REM-11, VEH-21, MON-10, BANK-14, DEB-12, CRD-15 · RM-21 SHELL-28**). No RM item points at an ID outside the catalogue.
RM-17 was **withdrawn by the owner (G2 #1)**: LK-02 stays counted under RM-n so the totals match the register, but it is functionally *Kept as-is*. RM-13's two IDs are counted under *Don't promise*; RM-4's BANK-01 and RM-6/RM-15 IDs take their RM status.

### 1.2 Functions that need owner visibility (status is not Kept / Moved / Improved): 48

| Status | Count | IDs |
|---|---|---|
| Proposed removal/merge (RM-n) | 42 | SHELL-02 — RM-1: Replaced by 4-item tab bar<br>SHELL-03 — RM-1: Replaced by 4-item tab bar / tablet rail<br>SHELL-08 — RM-15: FAB replaced by Home Add + Vault top-bar Add<br>SHELL-18 — RM-2: Proposed removal from top bar<br>SHELL-28 — RM-21: Quick-add-open haptic dropped<br>SHELL-31 — RM-19: Replaced overlay model<br>HOME-01 — RM-6: Merged into Attention<br>HOME-02 — RM-6: Merged into Security attention group<br>HOME-03 — RM-3: Replaced by masked "Net after card dues" line<br>HOME-04 — RM-6: Merged into Needs you + Money Bills & dues<br>HOME-05 — RM-6: Merged into bill row anatomy<br>HOME-06 — RM-4: Proposed removal<br>HOME-08 — RM-6: Merged into Attention<br>HOME-09 — RM-6: Merged into Quick access<br>HOME-10 — RM-5: Proposed removal<br>HOME-12 — RM-6: Replaced by new Home order<br>LK-02 — RM-17: withdrawn by the owner (G2 #1), autofocus kept<br>ST-09 — RM-16: Replaced trigger (confirm on the switch)<br>ST-17 — RM-10: Proposed removal of duplicate (Security) entry<br>PW-07 — RM-14: Replaced by expanded section label<br>PW-15 — RM-20: T1 confirm removed (owner Q-13)<br>CT-11 — RM-20: T1 confirm removed (owner Q-13)<br>SH-02 — RM-11: Replaced by in-place document picker<br>DOC-20 — RM-20: T1 confirm removed (owner Q-13)<br>NOTE-01 — RM-7: Replaced by Vault type chips<br>NOTE-20 — RM-20: T1 confirm removed (owner Q-13)<br>REM-11 — RM-20: T1 confirm removed (owner Q-13)<br>VEH-04 — RM-8: Replaced by list<br>VEH-05 — RM-9: Replaced by standard detail<br>VEH-21 — RM-20: T1 confirm removed (owner Q-13)<br>MON-02 — RM-4: Proposed removal<br>MON-07 — RM-18: Replaced by row → detail + Update<br>MON-10 — RM-20: T1 confirm removed (owner Q-13)<br>BANK-01 — RM-4: Proposed removal of "Show/Hide balances"<br>BANK-02 — RM-8: Replaced by list<br>BANK-14 — RM-20: T1 confirm removed (owner Q-13)<br>DEB-01 — RM-7: Replaced by kind chips<br>DEB-03 — RM-8: Replaced by list<br>DEB-12 — RM-20: T1 confirm removed (owner Q-13)<br>CRD-02 — RM-8: Replaced by list<br>CRD-11 — RM-12: Merged into Mark paid<br>CRD-15 — RM-20: T1 confirm removed (owner Q-13) |
| Merged (not in RM list) | 0 | — (HOME-04/05 now in RM-6; DEB-02 now hosted, Moved; DOC-15 listed in rationale §5 "relabelled or merged", Improved) |
| Replaced (not in RM list) | 0 | — (SHELL-31 now RM-19; MON-07 now RM-18) |
| Don't promise | 5 | DOC-26 — Don't promise (relabelled, K17)<br>FILE-15 — Don't promise (B15)<br>REM-13 — Don't promise (RM-13: hidden on web/PWA)<br>REM-15 — Don't promise (RM-13: hidden on web/PWA)<br>VEH-23 — Don't promise (copy fixed) |
| Deferred-future | 1 | LK-30 — Deferred-future FI-6 |

Also worth owner visibility although classed *Improved* or *Moved*: **credit card number now follows privacy mode** instead of being always masked (CRD-04, decided by
G2 #5); **row ⋯ menus removed** in Passwords and Dates, so Open website / Pin / Edit / Delete move to the row (Open site), the detail or the desktop context menu (PW-12–14, REM-10);
**bills moved from Bills & dates to Money** (REM-01, REM-02, REM-04–08, REM-17, REM-19, REM-20, CRD-08–10; legacy URLs still resolve); **no balances on Vault rows** (BANK-01).

---|---|---|
| Proposed removal/merge (RM-n) | 27 | SHELL-02 — RM-1: Replaced by 4-item tab bar<br>SHELL-03 — RM-1: Replaced by 4-item tab bar / tablet rail<br>SHELL-08 — RM-15: Replaced by FAB on Home/Vault only<br>SHELL-18 — RM-2: Proposed removal from top bar<br>HOME-01 — RM-6: Merged into Attention<br>HOME-02 — RM-6: Merged into Security attention group<br>HOME-03 — RM-3: Replaced by masked "Net after card dues" line<br>HOME-06 — RM-4: Proposed removal<br>HOME-08 — RM-6: Merged into Attention<br>HOME-09 — RM-6: Merged into Quick access<br>HOME-10 — RM-5: Proposed removal<br>HOME-12 — RM-6: Replaced by new Home order<br>LK-02 — RM-17: Proposed removal of phone autofocus<br>ST-09 — RM-16: Replaced trigger (confirm on the switch)<br>ST-17 — RM-10: Proposed removal of duplicate (Security) entry<br>PW-07 — RM-14: Replaced by expanded section label<br>SH-02 — RM-11: Replaced by in-place document picker<br>NOTE-01 — RM-7: Replaced by Vault type chips<br>VEH-04 — RM-8: Replaced by list<br>VEH-05 — RM-9: Replaced by standard detail<br>MON-02 — RM-4: Proposed removal<br>BANK-01 — RM-4: Proposed removal of "Show/Hide balances"<br>BANK-02 — RM-8: Replaced by list<br>DEB-01 — RM-7: Replaced by kind chips<br>DEB-03 — RM-8: Replaced by list<br>CRD-02 — RM-8: Replaced by list<br>CRD-11 — RM-12: Merged into Mark paid |
| Merged (not in RM list) | 4 | HOME-04 — Merged into Attention / Money Bills & dues<br>HOME-05 — Merged into Attention / bill row anatomy<br>DOC-15 — Merged into D-DOC Number field reveal<br>DEB-02 — Merged into S-VAULT[cards] |
| Replaced (not in RM list) | 2 | SHELL-31 — Replaced by full-screen detail/forms on phone, list-detail split on desktop<br>MON-07 — Replaced by row → detail |
| Don't promise | 5 | DOC-26 — Don't promise (relabelled, K17)<br>FILE-15 — Don't promise (B15)<br>REM-13 — Don't promise (RM-13: hidden on web/PWA)<br>REM-15 — Don't promise (RM-13: hidden on web/PWA)<br>VEH-23 — Don't promise (copy fixed) |
| Deferred-future | 1 | LK-30 — Deferred-future FI-6 |

Also worth owner visibility although classed *Improved* (behaviour changes the owner will feel, approved in principle by G1 / R-DEST / R-PRIV but not
listed in RM): **confirm dialogs removed from ten single-item deletes** under R-DEST T1 (PW-15, CT-11, DOC-20, NOTE-20, REM-11, VEH-21, MON-10,
BANK-14, DEB-12, CRD-15; see G-10); **credit card number now follows privacy mode** instead of being always masked (CRD-04, G-19); **row ⋯ menus
removed** in Passwords and Bills & dates, so Open website / Pin / Edit / Delete move to the detail or desktop context menu (PW-12–15, REM-10/11).

---

## 2. Preservation map (all 436 IDs)

### SHELL — App shell, navigation, system (54)

| ID | Function (short) | Old location | New screen(s) / overlay | Status | What changes for the user |
|---|---|---|---|---|---|
| SHELL-01 | Top-bar page title | Every in-app page | S-SHELL top bar / desktop content header | Improved | Title kept; fallback and branding become RomOS; `/money/update` gets its own title "Update balances" (C-U22) |
| SHELL-02 | Bottom tab bar | Fixed at bottom | S-SHELL 4-item tab bar (Home · Vault · Money · Search) | RM-1: Replaced by 4-item tab bar | Documents, Cards, Passwords tabs and More tab go; their content is reached via Vault type chips, Home quick access and Search |
| SHELL-03 | Navigation sheet | Phone "More" tab (+1 more) | S-SHELL (removed); items reachable via S-VAULT chips, S-MONEY, O-ACCOUNT-MENU | RM-1: Replaced by 4-item tab bar / tablet rail | No navigation sheet or hamburger; tablet gets a rail; "Install app" moves to S-SET-OFFLINE + S-LOGIN |
| SHELL-04 | Desktop sidebar | Always visible | S-SHELL desktop sidebar | Improved | Sidebar now holds Search (⌘K) · New · Home · Vault · Money + footer Settings, Lock, avatar; per-collection items and counts move to Vault chips (counts kept on chips) |
| SHELL-05 | Collapse/expand sidebar to 64px rail | Sidebar header button, brand mark | S-SHELL desktop sidebar | Kept as-is | Collapse to rail, tooltips, persisted state and cross-tab sync unchanged |
| SHELL-06 | ⌘B / Ctrl+B toggles the sidebar | Keyboard | S-SHELL (keyboard) | Kept as-is | ⌘B / Ctrl+B kept (interaction-rules §9); hint shows ⌘ on Mac, Ctrl elsewhere (C-U23) |
| SHELL-07 | Brand link to Home | Sidebar header (+1 more) | S-SHELL desktop sidebar brand | Moved | Brand link stays in the sidebar; the nav-sheet copy goes with the sheet (RM-1); phone uses the Home tab |
| SHELL-08 | Section-aware add (FAB / top-bar Add) | Phone FAB (+3 more) | Home "Add" (left-aligned); Vault top-bar "Add <type>"; desktop "New"; S-MONEY header and section Adds | RM-15: FAB replaced by Home Add + Vault top-bar Add | Context-aware add kept (a Vault type view's Add opens that type's form); no floating button over any list's copy column (critique R4, TT-03) |
| SHELL-09 | Quick add menu "Add to Vault" | FAB/top-bar Add on Home & Shared (+1 more) | O-CAPTURE type row + "More types…" | Improved | Quick add becomes the capture sheet: text field + Note/Checklist/Link/Login/Card/Document/Bill/Date/More types; "Bill" keeps `?new=bill`; all 11 old types reachable |
| SHELL-10 | Open command search | Top-bar field "Search your vault ⌘K" (+1 more) | S-SEARCH tab (phone) / O-SEARCH palette + Home search field | Moved | Search becomes a primary destination on phone (own tab) and the sidebar field on desktop |
| SHELL-11 | ⌘K / Ctrl+K toggles search | Keyboard | O-SEARCH (keyboard) | Kept as-is | ⌘K / Ctrl+K toggle kept |
| SHELL-12 | Search zero state (Recent, Add, Go to) | Search dialog | S-SEARCH / O-SEARCH zero state | Improved | Empty query shows Go to shortcuts (every Vault view, Money, My details, settings sections), Recently used and commands; "Add" kept as commands; Go to now covers every former nav item (G-12 resolved) |
| SHELL-13 | Search with a query | Search dialog | S-SEARCH / O-SEARCH results | Improved | Same matching rules; results carry inline copy; full numbers matched (shown masked); privacy-safe "Matches <field>" kept; ≤5 per group + "Show all" |
| SHELL-14 | Search coverage | — (automatic / none) | S-SEARCH index (D-3) | Improved | Coverage extended to reminders, holdings, file names, full numbers, personal facts, commands; amounts and S1 never indexed |
| SHELL-15 | Select a search result | Search dialog | S-SEARCH → D-* detail | Kept as-is | Result opens `<module>?id=` as today, now in the Vault view's detail (phone page / desktop split) |
| SHELL-16 | Search no-results message | Search dialog | S-SEARCH / O-SEARCH no-results | Improved | New no-results copy + "Add “q” as a note" + Clear; live count and 16 px phone input kept; phone is a full screen, desktop a top-centre palette |
| SHELL-17 | Privacy mode toggle | Top-bar eye icon (+1 more) | S-SHELL top bar / content header; S-SET-PRIVACY | Improved | Toggle visible on every screen with a state label; live-region text says passwords always stay hidden (R-PRIV §3.9) |
| SHELL-18 | Theme toggle light ↔ dark | Top-bar icon (+1 more) | S-SET-APPEARANCE + palette "Theme" command | RM-2: Proposed removal from top bar | Theme still switchable in Settings › Appearance (adds System) and via palette; no top-bar icon |
| SHELL-19 | Sync status indicator | Top bar | S-SHELL top bar icon (phone) / content header text (desktop) | Kept as-is | All sync states, tooltip and live region kept |
| SHELL-20 | Sync indicator tap actions | Top-bar indicator | S-SHELL sync indicator | Kept as-is | Tap: offline toast, retry, sign in again — unchanged |
| SHELL-21 | Account avatar menu | Top-bar avatar | O-ACCOUNT-MENU | Improved | Menu = name · My details · Settings · Lock vault · Sign out; sign out asks a neutral confirm only with unsynced changes; disabled offline with reason |
| SHELL-22 | Sync conflict toast | Automatic | S-SHELL toasts | Kept as-is | Conflict toast unchanged (navigation §8) |
| SHELL-23 | Undecryptable items toast | Automatic | S-SHELL toasts | Kept as-is | Undecryptable toast unchanged |
| SHELL-24 | Store write-failure toast | Automatic | S-SHELL toasts | Kept as-is | Write-failure toast unchanged |
| SHELL-25 | Copy feedback | All copy buttons | S-SHELL copy feedback (all copy controls) | Improved | Toast names field + item ("Copied password for Gmail"); clipboard line only promises clearing when guaranteed (B5, D-1 approved wording change); check icon 1.5 s kept; haptic on all copies |
| SHELL-26 | Undo toasts after reversible actions | Toast action "Undo" | S-SHELL undo toasts | Improved | Undo toast follows the store's undo window (B17, ruling D-10): 10 s for deletes that schedule file/share cleanup; other undos don't expire in the store, so the toast lifetime is a UI choice (≥ 10 s proposed). Keyboard-reachable; cascades named; "Too late to undo" and "Can't undo" refusals kept |
| SHELL-27 | Toast placement | — (automatic / none) | S-SHELL toasts | Kept as-is | Bottom-right desktop; phone directly above the tab bar; the list gets matching bottom padding so no row action is covered (R4) |
| SHELL-28 | Haptic feedback | Automatic | S-SHELL (feedback) | RM-21: Quick-add-open haptic dropped | Haptic set: copy, save (incl. Move money), mark paid/done, balance saved, share link created; none on delete, error or opening a sheet (G-15 resolved) |
| SHELL-29 | Android back button | Hardware/gesture back | S-SHELL Android back (navigation §6) | Improved | New back order (`navigation.md` §6.2: menu → confirm without acting → viewer → sheet → selection → edit → detail → pushed page → Search → tab root → Home → exit); sub-screens never exit (G2 #8) |
| SHELL-30 | Double back to exit at `/` or `/login` | Back at root | S-SHELL Android back | Kept as-is | Double back to exit kept at Home only (G2 #8); login/gate exit unchanged (LK-16) |
| SHELL-31 | Overlay model | All detail/form/settings overlays | S-SHELL overlay model (navigation §4, K13) | RM-19: Replaced overlay model | Phone detail is a full-screen page; forms are pages/panes; scoped tasks one sheet/dialog; never sheet-on-sheet; T3 a page (G-9 resolved: now RM-19) |
| SHELL-32 | Swipe down to dismiss bottom drawers | Drawer drag | S-SHELL sheets | Kept as-is | Swipe-down dismiss kept for bottom sheets (with Close/Back equivalent), blocked while dirty |
| SHELL-33 | Unsaved-changes guard on every form | All `FormOverlay` forms | O-DISCARD | Improved | Same guard on Cancel/Esc/outside/Back/navigation + beforeunload; now neutral styling (A-U11, R-DEST) |
| SHELL-34 | Enter moves to next field (phone forms) | All `FormOverlay` forms | S-SHELL forms (interaction-rules §5.5) | Kept as-is | Enter moves to next field on phone |
| SHELL-35 | "Skip to content" link | Tab from page top | S-SHELL | Kept as-is | Skip link kept (interaction-rules §12) |
| SHELL-36 | Route loading skeletons | Every route | S-SHELL loading | Improved | Skeleton chosen by exact route; each screen's real row anatomy (fixes B12) |
| SHELL-37 | Vault load failed state | `<main>` | S-LOAD-FAILED | Kept as-is | Same two messages + Try again |
| SHELL-38 | Session ended / expired state in `<main>` | `<main>` (+1 more) | S-SESSION-ENDED | Kept as-is | Two distinct messages (data removed / changes kept) + Sign in again |
| SHELL-39 | Route error page | Any route error | S-ERROR | Improved | "Go to dashboard" becomes "Go to Home"; rest unchanged |
| SHELL-40 | Not-found page "Page not found" + "Go to dashboard" | Unknown route (+1 more) | S-NOT-FOUND | Improved | "Go to Home" label |
| SHELL-41 | Global error page "Vault hit an unexpected error" | Root failure | S-GLOBAL-ERROR | Kept as-is | Try again + Reload; branding RomOS |
| SHELL-42 | Page enter fade 200ms | Every page | S-SHELL motion (interaction-rules §11) | Kept as-is | Functional motion, 150–250 ms, reduced-motion override kept; values decided in P4 |
| SHELL-43 | Browser `theme-color` meta follows the active theme | Automatic | S-SHELL | Kept as-is | theme-color meta kept |
| SHELL-44 | Standalone PWA overscroll and selection lock | Installed app | S-SHELL | Kept as-is | Standalone overscroll/selection lock kept |
| SHELL-45 | PWA "Update available" reload toast | Automatic | S-SHELL toast | Kept as-is | PWA update toast unchanged (navigation §8) |
| SHELL-46 | Android OTA "Update ready" restart toast | Automatic | S-SHELL toast | Kept as-is | Android OTA toast unchanged |
| SHELL-47 | Service worker registration and offline shell warming | Automatic | S-SHELL (system) | Kept as-is | Unchanged; new routes `/vault`, `/cards`, `/search`, `/me` must be added to the route registry for shell warming (D-2) |
| SHELL-48 | Install app (browser install prompt) | Nav sheet (+2 more) | S-SET-OFFLINE + S-LOGIN | Moved | Nav-sheet entry removed with the sheet; install stays in Settings › Offline and on the login screen |
| SHELL-49 | PWA share target | OS share sheet | S-VAULT[notes] (`/notes#share&…` landing) | Kept as-is | Share target unchanged; lands on the Notes view with the import toast |
| SHELL-50 | Tab title template and manifest name | Browser tab, OS launcher | S-SHELL metadata | Improved | Tab title template and manifest name become RomOS (G0 branding); PWA portrait lock removed (ruling D-9, WCAG 1.3.4) |
| SHELL-51 | Item access tracking | Automatic on open | S-SHELL / D-* template / S-SEARCH | Improved | Opening a detail still calls markAccessed; copying also calls it (K16), feeding "Recently used" on Home and Search |
| SHELL-52 | Phone content padding, sticky safe-area top bar | Layout | S-SHELL | Kept as-is | Safe-area padding kept; clears the tab bar and Home's Add button |
| SHELL-53 | Headless background syncers | Automatic | S-SHELL (system) | Kept as-is | Headless syncers unchanged |
| SHELL-54 | Cross-tab sync of device-local preferences | Automatic | S-SHELL (system) | Kept as-is | Cross-tab preference sync unchanged |

### HOME — Home (12)

| ID | Function (short) | Old location | New screen(s) / overlay | Status | What changes for the user |
|---|---|---|---|---|---|
| HOME-01 | KPI "Bills due" | Home KPI strip | S-HOME Needs you groups 1–2 (+ Home tab badge for overdue) | RM-6: Merged into Attention | KPI tile goes; card bills and bill reminders appear as rows in "Overdue and due today" / "Due in the next 7 days" with Mark paid; `#home-bills`/`#home-dates` alias to `#attention` |
| HOME-02 | KPI "Security score" | Home KPI strip | S-HOME Needs you group 5 caption | RM-6: Merged into Security attention group | Score shown as caption "Score 72 · 3 things to fix"; Fix deep-links to `/passwords?filter=attention` (fixes A-U6) or Settings › Security |
| HOME-03 | KPI "Balance" | Home KPI strip | S-HOME Money line | RM-3: Replaced by masked "Net after card dues" line | Unmasked percentage removed; masked net amount + "Updated N days ago" + Update balances |
| HOME-04 | Credit card bills grid | Home | S-MONEY Bills & dues (full list, no cap); S-HOME Needs-you rows (overdue, ≤ 7 days); D-CARD bill block | RM-6: Merged into Needs you + Money Bills & dues | Card-bill grid goes; due/overdue card bills in Needs you (≤3 per group + Show all → Money); every card bill, incl. later ones, in Money › Bills & dues (G-5 resolved) |
| HOME-05 | Bill card content | Home | S-MONEY / S-HOME bill rows | RM-6: Merged into bill row anatomy | Bill card becomes a row: card name, due, amount (S3) or "No amount yet", "Autopay from <account>" / "Check autopay", "Previous bill not paid", Mark paid (G-5 resolved) |
| HOME-06 | Home bills amount eye toggle | Home bills header | — (global privacy toggle + per-value reveal) | RM-4: Proposed removal | Per-page amount eye removed; amounts follow global privacy mode (R-PRIV §3.1) |
| HOME-07 | Card payment reminder prompt (Android) | Under card bills | S-HOME Needs you group 6 "This device" + S-SET-NOTIFY | Moved | Android permission prompt becomes an attention group with "Turn on"; also in Settings › Notifications |
| HOME-08 | "Bills & dates" card | Home | S-HOME Needs you groups 2 and 4 (+ group 3 Expiring) | RM-6: Merged into Attention | Reminder card becomes attention rows; "Show all" → Money › Bills & dues for bills, `/notes/dates` for dates; expiring documents/vehicle papers added (fixes B4) |
| HOME-09 | Recent activity | Home | S-HOME Quick access "recently used" + S-SEARCH zero state | RM-6: Merged into Quick access | Merged into Quick access "Recently used"; the "recently added/updated" feed is **lost and disclosed** in RM-6 (partial substitute: Recently updated sort in Documents and Notes) (G-16) |
| HOME-10 | Categories launcher | Home | S-VAULT type chips | RM-5: Proposed removal | Category launcher removed; Vault chips (with counts) replace it |
| HOME-11 | Empty vault state | Home with no items | S-HOME empty state | Improved | Welcome block with capture types + link to "Add sample data" |
| HOME-12 | Layout order | Home | S-HOME layout | RM-6: Replaced by new Home order | Phone: Quick access · Needs you · Money line · Add (no search field). Desktop: Quick access left, Attention + Money right |

### LK — Lock, unlock, login, session (30)

| ID | Function (short) | Old location | New screen(s) / overlay | Status | What changes for the user |
|---|---|---|---|---|---|
| LK-01 | Vault gate chooses the screen by session status | Wraps every `(app)` route | S-GATE-LOADING (gate) | Kept as-is | Gate logic unchanged |
| LK-02 | Unlock with master password | Lock screen | S-LOCK | RM-17: **withdrawn** (G2 #1) | Functionally kept as-is: unlock unchanged, autofocus kept on every size |
| LK-03 | Wrong password handling | Lock screen | S-LOCK | Kept as-is | Field cleared, inline error |
| LK-04 | Rate-limit countdown on unlock/reset | Lock screen (+1 more) | S-LOCK, S-RECOVERY | Improved | Countdown now states the reason ("Too many attempts. Try again in 24 s") |
| LK-05 | Lock notices | Lock screen | S-LOCK | Kept as-is | Lock notices unchanged |
| LK-06 | Offline chip on lock screen | Lock screen | S-LOCK | Kept as-is | Offline chip unchanged |
| LK-07 | Login/master password mismatch note | Lock screen | S-LOCK | Kept as-is | Mismatch note unchanged |
| LK-08 | "Forgot master password?" | Lock screen link | S-LOCK → S-RECOVERY | Kept as-is | Link unchanged |
| LK-09 | Reset master password with recovery key | Recovery unlock screen | S-RECOVERY | Kept as-is | Reset flow and no-key state unchanged |
| LK-10 | Create master password on first run | Setup screen | S-SETUP | Kept as-is | First-run creation unchanged |
| LK-11 | Recovery key step | After setup, recovery reset, Settings create/regenerate key | S-RECOVERY-KEY | Kept as-is | Key step unchanged (filename branding per G0 only where not a technical identifier) |
| LK-12 | Recovery key held across auto-lock | Automatic | S-RECOVERY-KEY | Kept as-is | Held across auto-lock |
| LK-13 | Vault loading screen "Opening your vault…" | Gate | S-GATE-LOADING | Kept as-is | Skeleton + "Opening your vault…" |
| LK-14 | Vault unavailable | Gate | S-UNAVAILABLE | Kept as-is | Reasons, Try again, Sign out / Sign in unchanged |
| LK-15 | Lock shell (brand + encryption footer) | Gate screens | S-LOCK and gate screens | Kept as-is | Shell kept; brand RomOS |
| LK-16 | Android back on gate screens | Back button | S-LOCK / S-RECOVERY (Android back) | Kept as-is | Recovery → password → exit (navigation §6) |
| LK-17 | Login with master password only | `/login` | S-LOGIN | Kept as-is | Master-password-only login unchanged |
| LK-18 | Login notice banners from URL params | `/login` | S-LOGIN | Kept as-is | Notice banners unchanged |
| LK-19 | `?next=` (sanitized) returns to the original page after login | `/login?next=` | S-LOGIN | Kept as-is | `?next=` return unchanged |
| LK-20 | First sign-in password setup | `/login` | S-LOGIN-SETUP | Kept as-is | First sign-in password setup unchanged |
| LK-21 | Password handoff | After login | S-LOGIN → gate (system) | Kept as-is | Password handoff unchanged |
| LK-22 | Sign-in password alignment after unlock | Automatic after unlock | S-LOGIN / post-unlock toasts (system) | Kept as-is | Alignment toasts unchanged |
| LK-23 | Sign out on this device | Account menu (+4 more) | O-ACCOUNT-MENU, S-SET-SECURITY, S-LOCK, S-UNAVAILABLE, S-SESSION-ENDED | Improved | All entry points kept (nav sheet gone); neutral confirm only when changes are unsynced; offline = disabled with reason (R-DEST §2) |
| LK-24 | Auth layout (brand, install button, footer) | `/login` | S-LOGIN | Kept as-is | Brand, install button, footer kept |
| LK-25 | Auto-lock after inactivity | Automatic | S-SHELL (system) | Kept as-is | Inactivity auto-lock unchanged; reveals reset on lock |
| LK-26 | Lock when the app is hidden, after a grace delay | Automatic | S-SHELL (system) | Kept as-is | Lock-when-hidden unchanged |
| LK-27 | Lock vault now | Account menu "Lock vault" (+1 more) | O-ACCOUNT-MENU, S-SET-SECURITY "Lock now", desktop sidebar footer, palette "Lock vault" | Improved | 1 click on desktop (sidebar footer), 2 taps on phone (account menu); cross-tab broadcast unchanged |
| LK-28 | Session watchdog | Automatic | S-SHELL (system) | Kept as-is | Watchdog unchanged |
| LK-29 | Cross-tab sign-out signal | Automatic | S-SHELL (system) | Kept as-is | Cross-tab sign-out unchanged |
| LK-30 | Biometric unlock (recorded absence) | — (automatic / none) | — (recorded absence; screens.md gate note) | Deferred-future FI-6 | Not a function: no biometric unlock exists; nothing designed (FI-6) |

### ST — Settings (41)

| ID | Function (short) | Old location | New screen(s) / overlay | Status | What changes for the user |
|---|---|---|---|---|---|
| ST-01 | Open Settings | Account menu "Settings" (+3 more) | O-ACCOUNT-MENU, desktop sidebar footer, palette "Go to <section>" | Moved | Nav-sheet footer entry goes with the sheet; account menu and sidebar footer kept; palette command added |
| ST-02 | Settings list, groups and section routes | `/settings` | S-SETTINGS | Improved | Index lists each section once with a one-line status; Profile leaves Settings for My details (`/settings/profile` hands off to `/me`); two-pane at ≥1024 |
| ST-03 | Section header with "Back to settings" arrow | Every section | S-SETTINGS section pages | Kept as-is | Back to settings on phone; header kept |
| ST-04 | Master password status | Security | S-SET-SECURITY | Kept as-is | Status and badges unchanged |
| ST-05 | Change master password dialog | Security › Change | S-SET-SECURITY → O-CHANGE-MP | Kept as-is | Flow unchanged; page on phone, dialog on desktop |
| ST-06 | Create / regenerate recovery key | Security › Create key / Create new key | S-SET-SECURITY → O-RECOVERY-REGEN (+ O-CONFIRM T2) | Improved | Regenerate gets a T2 confirm "Your old key stops working" before the key step |
| ST-07 | Lock after inactivity select | Security › Auto-lock | S-SET-SECURITY | Kept as-is | Inactivity options unchanged |
| ST-08 | Lock when hidden switch | Security › Auto-lock | S-SET-SECURITY | Kept as-is | Lock-when-hidden + delay unchanged |
| ST-09 | Stay unlocked on this device switch | Security › Auto-lock | S-SET-SECURITY → O-STAY-UNLOCKED | RM-16: Replaced trigger (confirm on the switch) | Confirm moves from choosing "Never" to the Stay-unlocked switch; neutral styling (fixes B7) |
| ST-10 | Sessions list | Security | S-SET-SECURITY | Kept as-is | Sessions list and states unchanged; offline banner on this section |
| ST-11 | Sign out one other session | Session row "Sign out" | S-SET-SECURITY → O-CONFIRM (T2) | Improved | Confirm kept, now the standard T2 pattern (object named, Cancel focused) |
| ST-12 | Sign out other devices / Sign out everywhere | Security sessions group | S-SET-SECURITY → O-CONFIRM (T2) | Improved | Same, T2 pattern; never offered as a palette command |
| ST-13 | Device history | Security | S-SET-SECURITY | Kept as-is | Device history unchanged |
| ST-14 | "Trust this device" switch | Device history | S-SET-SECURITY | Kept as-is | Trust switch unchanged |
| ST-15 | Remove another device | Device history | S-SET-SECURITY → O-CONFIRM (T2) | Improved | T2 pattern |
| ST-16 | Recent security activity | Security | S-SET-SECURITY | Kept as-is | Security activity unchanged |
| ST-17 | Delete account | Security › Danger zone (+1 more) | S-SET-DATA Danger zone → O-T3-DELETE | RM-10: Proposed removal of duplicate (Security) entry | Kept once in Data & backup; T3 flow: counts, backup, password + `DELETE` |
| ST-18 | Sign out (This device) | Security › This device | S-SET-SECURITY "This device" | Kept as-is | Same as LK-23 |
| ST-19 | Privacy mode switch (Settings) | Settings › Privacy | S-SET-PRIVACY | Improved | Exact label "Hide numbers, amounts and personal details. Passwords and CVVs always stay hidden." + how copying works |
| ST-20 | Card "Payment reminders" switch | Settings › Reminders | S-SET-NOTIFY | Moved | Section renamed Notifications (URL `/settings/reminders` kept); switch unchanged |
| ST-21 | Notification permission row | Settings › Reminders | S-SET-NOTIFY | Moved | Permission row unchanged inside renamed section |
| ST-22 | "Remind me" day chips | Settings › Reminders | S-SET-NOTIFY | Moved | Day chips and time unchanged inside renamed section |
| ST-23 | Theme picker Light / Dark / System radio cards | Settings › Appearance | S-SET-APPEARANCE | Kept as-is | Light/Dark/System unchanged; also palette command |
| ST-24 | Server storage usage vs quota, item and file counts | Data & backup | S-SET-DATA | Kept as-is | Storage usage unchanged |
| ST-25 | Export backup | Data & backup › Export | S-SET-DATA → O-EXPORT; also inside O-T3-ERASE / O-T3-DELETE step 2 | Improved | Export also reachable inline from the T3 flows; palette "Export backup" |
| ST-26 | Restore backup | Data & backup › Restore | S-SET-DATA → O-RESTORE (+ O-CONFIRM T2 on overwrite) | Improved | Overwrite confirm becomes T2 pattern, no longer misuses delete styling for non-overwrite steps |
| ST-27 | Add sample data | Data & backup | S-SET-DATA (+ link from S-HOME empty state) | Improved | Unchanged action; also linked from Home's welcome block |
| ST-28 | Erase vault data | Data & backup › Danger zone | S-SET-DATA Danger zone → O-T3-ERASE | Improved | T3 flow: counted consequences incl. all file sources (fixes B6), backup first, password + `ERASE` |
| ST-29 | App install row | Settings › Offline | S-SET-OFFLINE | Kept as-is | Install row unchanged |
| ST-30 | Offline readiness status badge | Settings › Offline | S-SET-OFFLINE | Kept as-is | Readiness badge unchanged |
| ST-31 | "Use Vault offline" switch | Settings › Offline | S-SET-OFFLINE | Kept as-is | Offline switch unchanged |
| ST-32 | "App shell" unsupported warning | Settings › Offline | S-SET-OFFLINE | Kept as-is | Warning unchanged |
| ST-33 | Sync now with status text | Settings › Offline › Sync (+1 more) | S-SET-OFFLINE; S-SHELL sync indicator retry | Kept as-is | Both entry points kept |
| ST-34 | Pending changes count | Settings › Offline › Sync | S-SET-OFFLINE | Kept as-is | Pending count unchanged |
| ST-35 | Discard changes that can't sync | Settings › Offline › Sync | S-SET-OFFLINE → O-CONFIRM (T2) | Improved | T2 pattern |
| ST-36 | Offline files row | Settings › Offline › Sync | S-SET-OFFLINE | Kept as-is | Offline files row unchanged |
| ST-37 | Storage on this device | Settings › Offline | S-SET-OFFLINE | Kept as-is | Storage + Keep data unchanged |
| ST-38 | Clear local data | Settings › Offline › Danger zone | S-SET-OFFLINE Danger zone → O-CONFIRM (T2) | Improved | T2 pattern; second unsynced-changes confirm kept |
| ST-39 | Version: app version / installed update, last updated, update status | Settings › About | S-SET-ABOUT | Kept as-is | Version and update status unchanged |
| ST-40 | "Technical details" disclosure | Settings › About | S-SET-ABOUT | Kept as-is | Technical details unchanged |
| ST-41 | Automatic offline copy | Automatic | S-SET-OFFLINE (system) | Kept as-is | Automatic offline copy unchanged |

### PW — Passwords (39)

| ID | Function (short) | Old location | New screen(s) / overlay | Status | What changes for the user |
|---|---|---|---|---|---|
| PW-01 | Passwords header with health counts | `/passwords` | S-VAULT[logins] header | Improved | Counts kept; each count links to `filter=attention` |
| PW-02 | Search logins | Passwords toolbar | S-VAULT[logins] filter field "Filter logins" | Improved | Same matching; becomes the view's filter field with "Search everywhere for “q”" |
| PW-03 | `/` focuses login search | Keyboard | S-SEARCH / S-VAULT[logins] (keyboard `/`) | Improved | `/` generalised: in a Vault view it focuses that view's filter, elsewhere it opens search; never in fields, widgets or dialogs; can be turned off (G-3 resolved, KB-01) |
| PW-04 | Sort Name / Last used | Toolbar select | S-VAULT[logins] toolbar; O-FILTERS (phone) | Improved | Sort Name / Last used now kept in URL (`sort=`) |
| PW-05 | Filter chips | Toolbar | S-VAULT[logins] toolbar; O-FILTERS | Improved | Chips kept, now in URL (`filter=`), fixing A-U6 |
| PW-06 | Pinned strip with key quick-copy | List top | S-VAULT[logins] Pinned section; S-HOME Quick access | Improved | Tile strip becomes an expanded "Pinned" section with inline Copy username/Copy password; pinned logins also on Home and Search zero state |
| PW-07 | Same-site grouping | "All passwords" list | S-VAULT[logins] section labels | RM-14: Replaced by expanded section label | Same-site grouping kept as a visible section label instead of a collapsed accordion (A-U3) |
| PW-08 | Login row anatomy | List | S-VAULT[logins] row anatomy | Improved | Monogram, name, username, host, health marker kept; "last used" shown as subtitle when sorted by Last used; desktop masked dots dropped (no information) (G-24 resolved) |
| PW-09 | Copy password | Row key button (+2 more) | S-VAULT[logins] row; D-LOGIN; S-HOME Quick access; S-SEARCH results | Improved | Copy without reveal everywhere; `lastUsedAt` write kept; also from Home and Search |
| PW-10 | Copy username | Row (+1 more) | S-VAULT[logins] row; D-LOGIN; S-HOME; S-SEARCH | Improved | Username copy now visible on phone rows and never hover-only (A-U4) |
| PW-11 | Open login detail | Tap row (+4 more) | S-VAULT[logins] row tap → D-LOGIN | Kept as-is | Row/pinned/search/`?id=` open the detail; row ⋯ "View details" goes (no row menus) |
| PW-12 | Open website | Row menu "Open website" (+1 more) | D-LOGIN Website (Open); S-SEARCH result inline Open; desktop context menu | Moved | Row ⋯ "Open website" removed (no row overflow); safe-URL check and `lastUsedAt` kept |
| PW-13 | Pin / unpin login | Row menu (+2 more) | D-LOGIN ⋯ Pin; F-LOGIN Pin switch; desktop context menu | Moved | Row ⋯ star removed; one pin icon/wording (A-U18) |
| PW-14 | Edit login | Row menu "Edit login" (+2 more) | D-LOGIN Edit; health warning action; desktop context menu | Kept as-is | Row ⋯ "Edit login" goes; detail Edit and "Update saved password" kept |
| PW-15 | Delete login | Row menu (+1 more) | D-LOGIN ⋯ Delete (last) | RM-20: T1 confirm removed (owner Q-13) | No confirm; undo toast; Undo per D-10 (`interaction-rules.md` §7.2); row ⋯ entry goes (G-10 resolved) |
| PW-16 | Passwords empty state | `/passwords` empty | S-VAULT[logins] empty state | Kept as-is | "No passwords yet…" + Add login + Generator |
| PW-17 | Passwords no-results states | List | S-VAULT[logins] no-results | Improved | Standard no-results + "Search everywhere"; Needs-attention clear message kept |
| PW-18 | Deep link `?id=` opens detail | Search, contact "Used in", Home security tile | S-VAULT[logins] deep link | Improved | Unknown `id` → list + toast, never another item; phone detail page / desktop split |
| PW-19 | Deep link `?new=1` opens add form | FAB, Quick add, search Add | S-VAULT[logins] `?new=1` → F-LOGIN | Kept as-is | Unchanged |
| PW-20 | Detail header | Detail | D-LOGIN header | Kept as-is | Template header; "Encrypted in your vault" footnote not specified but harmless |
| PW-21 | Health warnings in detail | Detail | D-LOGIN alerts | Kept as-is | Expanded when present with "Update saved password" |
| PW-22 | Username field | Detail | D-LOGIN primary fields | Kept as-is | Unmasked, copy, contact label |
| PW-23 | Password field | Detail | D-LOGIN primary fields | Improved | Always masked (G1-3), reveal now auto re-masks after 30 s / on close / lock / hide |
| PW-24 | Recovery accordion | Detail | D-LOGIN Recovery section | Kept as-is | Copy + open contact |
| PW-25 | Custom fields in detail | Detail accordion | D-LOGIN Custom fields | Improved | Values masked as S4 (S1 when label looks like PIN/CVV) while privacy is on; copy without reveal |
| PW-26 | Notes in detail | Detail accordion | D-LOGIN Notes | Improved | Masked as S4 while privacy is on |
| PW-27 | Details accordion | Detail | D-LOGIN Details section | Kept as-is | Category, last used, changed, added |
| PW-28 | Add login | Header "Add password" (+6 more) | O-CAPTURE "Login"; top-bar Add on the Passwords view; desktop New; palette Add; empty state; O-GENERATOR "Save as new login" | Moved | md+ header "Add password" button replaced by the top-bar Add / New (context-aware) |
| PW-29 | Website suggests name and category | Add/edit form | F-LOGIN | Kept as-is | Name/category from website kept |
| PW-30 | Name (required) with live monogram preview | Form | F-LOGIN | Kept as-is | Required rule shown as "Website or name" (name auto-filled from website) |
| PW-31 | Username field | Form | F-LOGIN | Kept as-is | Contact picker, personal chips, auto contactId kept |
| PW-32 | Password input | Form | F-LOGIN | Kept as-is | Paste, Generate (inline O-GENERATOR), strength kept; masked edit field rules (R-PRIV §3.7) |
| PW-33 | Reuse warning "Same password as X, Y and N more" | Form | F-LOGIN | Kept as-is | Reuse warning kept |
| PW-34 | "More details" accordion | Form | F-LOGIN | Improved | "More details" accordion contents rendered as always-visible fields under headings (interaction-rules §1.4) |
| PW-35 | Form validation order and first-error focus | Form | F-LOGIN | Kept as-is | Validation order and first-error focus kept |
| PW-36 | Save: haptic, toast "{name} added/saved" | Form submit | F-LOGIN → D-LOGIN | Improved | After save the detail opens (A-U14); `passwordChangedAt` rule and haptic kept |
| PW-37 | Password generator dialog/drawer | Header "Generate" (+2 more) | O-GENERATOR (empty state, F-LOGIN, Search/palette command "Generate password", desktop empty detail pane) | Kept as-is | Generator and persisted options kept; standalone entry with passwords present = command + desktop empty pane (G-4 resolved) |
| PW-38 | Generator "Save as a password" | Generator primary button | O-GENERATOR → F-LOGIN | Kept as-is | "Save as new login" opens F-LOGIN prefilled |
| PW-39 | Password health engine | Automatic | S-VAULT[logins] + S-HOME Needs you group 5 (system) | Kept as-is | Health engine unchanged; drives counts, chips, row markers, attention |

### CT — Emails & mobile numbers (13)

| ID | Function (short) | Old location | New screen(s) / overlay | Status | What changes for the user |
|---|---|---|---|---|---|
| CT-01 | Contacts header and groups | `/emails-mobile` | S-VAULT[contacts] | Moved | Now a Vault type view ("Emails & phones"); groups and order kept |
| CT-02 | Search by address, number or label | List | S-VAULT[contacts] filter field | Kept as-is | Matching kept; `/` per Gaps G-3 |
| CT-03 | Segmented filter All / Email / Mobile with counts | List | S-VAULT[contacts] kind chips (`kind=` in URL) | Improved | Segmented filter becomes chips with counts, in URL |
| CT-04 | Contact row anatomy | List | S-VAULT[contacts] row | Kept as-is | Unmasked value, Primary, "Used in N" |
| CT-05 | Copy email or mobile number | Row copy button (+2 more) | S-VAULT[contacts] row; D-CONTACT; D-LOGIN Recovery; S-SEARCH; S-ME | Kept as-is | 1-tap copy everywhere |
| CT-06 | Contact detail | Tap row (+2 more) | D-CONTACT | Improved | "Shown on your profile" now links to My details |
| CT-07 | Make primary | Detail "More" | D-CONTACT secondary action; S-ME primary email/mobile edit | Moved | Make primary stays on the contact and is also the path S-ME uses (B8) |
| CT-08 | Edit contact | Detail footer | D-CONTACT Edit → F-CONTACT | Kept as-is | Type locked when editing |
| CT-09 | Add email or mobile | Header Add (+5 more) | O-CAPTURE "More types… Email or phone"; top-bar Add on the view; empty states; palette | Improved | `new=phone` opens Mobile directly (A-U5); md+ header Add replaced by the top-bar Add / New |
| CT-10 | Contact form | Form | F-CONTACT | Kept as-is | Fields, duplicate warning, primary switch kept |
| CT-11 | Delete contact | Detail "More" | D-CONTACT ⋯ Delete | RM-20: T1 confirm removed (owner Q-13) | No confirm; impact shown before deleting in D-CONTACT's always-expanded "Used in" and named in the toast; still unavailable while on profile (focusable, with reason) (G-10 resolved) |
| CT-12 | Empty states | List | S-VAULT[contacts] states | Kept as-is | Per-kind and no-results states kept |
| CT-13 | Deep links `?id=` | Password Recovery link, Settings › Profile, search | S-VAULT[contacts] deep links | Kept as-is | `?id=`, `?new=`; unknown id → toast |

### PR — Profile and personal details (9)

| ID | Function (short) | Old location | New screen(s) / overlay | Status | What changes for the user |
|---|---|---|---|---|---|
| PR-01 | Profile overview | Settings › Profile | S-ME (read-only view); account metadata in S-SETTINGS account block | Moved | From Settings › Profile to My details (`/me`), now a read-only view whose rows open their source; member since / vault ID moved to the Settings index (critique R9) |
| PR-02 | Edit full name inline | Settings › Profile | F-PROFILE (from an S-ME row) | Moved | Name edited in F-PROFILE (`/me?edit=1`), opened from the name row |
| PR-03 | Edit date of birth inline | Settings › Profile | F-PROFILE (from an S-ME row) | Moved | DOB edited in F-PROFILE; S4 masked on S-ME |
| PR-04 | Choose profile Email | Settings › Profile › Contact | F-PROFILE (from an S-ME row); S-ME mismatch row | Moved | Primary email/mobile go through contact make-primary (B8); S-ME flags an existing mismatch with "Make <other> primary" (F-2); "None" for email stays out until P5 verifies `updateProfile` accepts it (A-U21, G-18) |
| PR-05 | Edit City and Country | Settings › Profile › Address | F-PROFILE (from an S-ME row) | Moved | City/Country in F-PROFILE; address, gender, blood group are edited in their source document (Profile has no such fields, `lib/types.ts:20-31`; G-18 resolved by routing) |
| PR-06 | Profile saved toast | Each profile save | F-PROFILE (from an S-ME row) | Moved | "Profile saved" toast kept (F-PROFILE) |
| PR-07 | Personal-detail suggestion chips in forms | Credential username/recovery, custom fields | F-LOGIN, F-BANK, F-CARD-CREDIT, F-DOC, F-VEHICLE + custom fields with personal-detail labels | Kept as-is | Suggestion chips kept; F-VEHICLE and custom fields now hosted in `screens.md` (G-2 resolved) |
| PR-08 | Derived personal facts | Automatic | S-ME facts; S-SEARCH (fact labels) | Improved | Derived facts now visible and copyable on My details with source and confirmed/expired labels |
| PR-09 | Owner-name fallback | Automatic | S-ME (system) | Kept as-is | Hidden fallback unchanged |

### SH — Shared links (24)

| ID | Function (short) | Old location | New screen(s) / overlay | Status | What changes for the user |
|---|---|---|---|---|---|
| SH-01 | Shared page header stats + nav label + badge | `/shared` | S-VAULT[shared] header; Vault chip count | Moved | Nav label "Shared Documents" → Vault chip "Shared links"; **the chip counts live (active) links**, like today's badge (G-13 resolved) |
| SH-02 | "Choose documents" | Shared header primary button | S-VAULT[shared] "Share documents" → document picker → O-SHARE | RM-11: Replaced by in-place document picker | No dead end to Documents |
| SH-03 | Tabs Active / History with counts | Shared page | S-VAULT[shared] tabs | Improved | Active/History in URL (`tab=`); arrow/Home/End kept |
| SH-04 | Search links | Shared page | S-VAULT[shared] filter field | Kept as-is | Same matching |
| SH-05 | Share row anatomy | Shared list | S-VAULT[shared] row | Improved | Row adds inline Copy link (active only); tap opens D-SHARE |
| SH-06 | Copy share link | Shared row (+3 more) | S-VAULT[shared] row; D-SHARE; O-SHARE result; D-DOC Sharing link rows | Kept as-is | Copy link kept everywhere, incl. each live link in D-DOC's Sharing section (replaces the share sheet's "Active links" copy) (G-11 resolved) |
| SH-07 | Status badges | Rows, detail | S-VAULT[shared] rows; D-SHARE | Kept as-is | Badges unchanged |
| SH-08 | Server-check banner + Retry | Shared page | S-VAULT[shared] | Kept as-is | Server-check banner + Retry; plus offline banner |
| SH-09 | Empty states | Shared page | S-VAULT[shared] states | Improved | Active empty points to "Share documents" (picker) instead of "Go to documents" |
| SH-10 | Share background polling and revoke retry | Automatic | S-VAULT[shared] (system) | Kept as-is | Polling, clock, retry unchanged |
| SH-11 | Share detail link panel | Share detail | D-SHARE | Kept as-is | Link panel and expiry meter |
| SH-12 | Share detail documents list | Share detail | D-SHARE | Kept as-is | Documents list and flags |
| SH-13 | Share detail accordion | Share detail | D-SHARE | Kept as-is | Access and Activity sections (collapsed with summaries) |
| SH-14 | Revoke share link | Share detail footer "Revoke access" / "Try revoking again" (+2 more) | D-SHARE → O-CONFIRM (T2); reached from D-DOC Sharing link row (1 tap) | Improved | T2 pattern, no undo; revoke from a document = Sharing link row → D-SHARE → Revoke (R-DEST "one place"; the share sheet's direct revoke goes) (G-11, FP-14) |
| SH-15 | Shared `?id=` deep link | URL only | S-VAULT[shared] `?id=` → D-SHARE | Improved | Now linked from D-DOC "Manage"; unknown id → toast |
| SH-16 | Create share link | Document detail footer "Share" (+2 more) | O-SHARE from D-DOC (⋯ Share, Sharing section), Documents selection bar, Shared links picker | Moved | Same form, limits and progress; page on phone, dialog on desktop; offline disabled with reason |
| SH-17 | Share result | After creating | O-SHARE result | Kept as-is | Copy, Share via…, key warning, Create another |
| SH-18 | Public viewer | `/s/[token]` | S-SHARE-VIEWER | Improved | Unchanged behaviour; branding RomOS |
| SH-19 | Viewer password form | Viewer | S-SHARE-VIEWER | Kept as-is | Password form unchanged |
| SH-20 | Viewer problem panels | Viewer | S-SHARE-VIEWER | Kept as-is | Nine problem panels unchanged |
| SH-21 | Viewer ready header | Viewer | S-SHARE-VIEWER | Kept as-is | Ready header unchanged |
| SH-22 | Viewer document card | Viewer | S-SHARE-VIEWER | Kept as-is | Masked number with reveal + copy |
| SH-23 | Viewer files | Viewer | S-SHARE-VIEWER (+ O-FILE-VIEWER) | Kept as-is | Preview, full screen, thumbnails, download with access check |
| SH-24 | Document Sharing section (count, Manage, Create) | Document detail | D-DOC Sharing section | Kept as-is | Live count, Manage → `/shared?id=`, Create share link |

### DOC — Documents (37)

| ID | Function (short) | Old location | New screen(s) / overlay | Status | What changes for the user |
|---|---|---|---|---|---|
| DOC-01 | Search documents | Documents toolbar | S-VAULT[documents] filter field; S-SEARCH (file names) | Improved | Filter field keeps `#tag` syntax; file names now matched by global search (D-3) |
| DOC-02 | Document filter chips | Toolbar | S-VAULT[documents] chips; O-FILTERS | Improved | Chips kept + "Vehicle papers"; in URL (`filter=`) |
| DOC-03 | Document sort and tag select | Toolbar | S-VAULT[documents] toolbar | Improved | Sort and tag select kept, in URL (`sort=`, `tag=`) |
| DOC-04 | Document groups (Needs attention, Identity…) | List | S-VAULT[documents] sections | Improved | All sections expanded (fixes B-P13); new "Vehicle papers" section |
| DOC-05 | Sets shown as a stack | List | S-VAULT[documents] set row | Kept as-is | Stack expands in place; "Add to set" kept |
| DOC-06 | Document list item | List | S-VAULT[documents] row | Improved | Row: thumbnail, title, holder/type, status, Reveal + Copy number, favourite marker; masked per S2 |
| DOC-07 | Per-item eye toggle | List item | S-VAULT[documents] row Reveal | Improved | Row reveal kept, now auto re-masks (30 s, close, lock, hide) |
| DOC-08 | Results bar when filtered | List | S-VAULT[documents] states | Improved | Standard count/empty/no-results with "Search everywhere" |
| DOC-09 | Selection mode | Toolbar "Select documents" | S-VAULT[documents] Select mode | Kept as-is | Visible Select button; bar with count, All, Clear; Android back exits; long-press optional |
| DOC-10 | Bulk delete selected documents | Selection bar trash | S-VAULT[documents] selection bar Delete | Improved | T1 undo for ≤5 items, T2 O-CONFIRM above 5 (threshold = owner question Q-5) |
| DOC-11 | Deep links `?id=` | Search, related items, share detail | S-VAULT[documents] deep links | Kept as-is | Unknown id → toast + list |
| DOC-12 | Favourite / unfavourite document | Detail header star | D-DOC ⋯ Pin/Favourite; row favourite marker; Favorites chip | Moved | Header star moves into the template ⋯ menu (one extra tap to toggle; display unchanged) |
| DOC-13 | Expiry banner + Update | Detail | D-DOC alert | Kept as-is | Expiry alert with Update kept (opens edit; not field-focused as for vehicles) |
| DOC-14 | Missing-info banner "Add X" | Detail | D-DOC alert | Kept as-is | "Add X" kept |
| DOC-15 | Document face in detail | Detail | D-DOC Number field (one reveal covers face + field) | Improved | Face and number share one reveal (fixes B-P20); listed in rationale §5 "relabelled or merged" (G-14 resolved) |
| DOC-16 | Document number in large `MaskedValue` | Detail | D-DOC primary field | Improved | Follows privacy; reveal re-masks; copy without reveal |
| DOC-17 | Tags shown in detail | Detail | D-DOC Tags section | Kept as-is | Tags shown |
| DOC-18 | Detail accordion | Detail | D-DOC secondary sections | Improved | Details, Dates & issuer, Additional details kept; S4 values masked while privacy is on |
| DOC-19 | Detail footer | Detail | D-DOC header Edit + ⋯ (Share, Download all, Delete) + Sharing section | Moved | Footer actions move to the template header; Share also in the Sharing section |
| DOC-20 | Delete document | Detail ⋯ | D-DOC ⋯ Delete | RM-20: T1 confirm removed (owner Q-13) | No confirm; toast names files and links with the real 10 s deadline; links are revoked only when the window ends (verified `cleanupFor`, `vault-store-core.ts:600-612`), so Undo restores them (G-10 resolved) |
| DOC-21 | Add document | Toolbar "Add document" (+5 more) | O-CAPTURE "Document"; top-bar Add on Documents; New; palette; empty state; "Add to set" | Moved | md+ toolbar "Add document" replaced by the top-bar Add / New; Add from Documents offers Document or Vehicle paper |
| DOC-22 | Form: file dropzone first, then Type | Add/edit form | F-DOC | Improved | Type first, then files (B-T2); dropzone kept |
| DOC-23 | Document name auto-filled from the type or the first file name | Form | F-DOC | Kept as-is | Auto name kept |
| DOC-24 | Number field (required for ID types) + suggestions | Form | F-DOC | Kept as-is | Number rules and suggestions kept |
| DOC-25 | Expires on (types that expire) + live expiry status preview | Form | F-DOC | Kept as-is | Expiry + live status preview |
| DOC-26 | Document "Remind me" before expiry | Form (+1 more) | F-DOC "Show as expiring … before"; D-DOC Dates | Don't promise (relabelled, K17) | Same stored `reminderDays`, honest label: it sets the Home/attention expiry window, not a notification (B2, G1-8; owner Q-10) |
| DOC-27 | Set field (datalist of existing sets) | Form | F-DOC | Kept as-is | Set datalist kept |
| DOC-28 | Linked documents field | Form | F-DOC; D-DOC Linked documents | Kept as-is | Two-way link field kept; shown in the detail |
| DOC-29 | More details | Form | F-DOC | Improved | "More details" fields always rendered under headings; tags input behaviour kept |
| DOC-30 | Validation focuses first invalid field and auto-opens More details | Form | F-DOC | Kept as-is | First invalid field focused, its section opens |
| DOC-31 | Save: haptic | Form submit | F-DOC → D-DOC | Improved | Toasts kept; detail opens after save (A-U14) |
| DOC-32 | "Save and add another" | Form | F-DOC | Kept as-is | Save and add another kept |
| DOC-33 | Closing the form deletes files uploaded but not saved | Form close | F-DOC (system) | Kept as-is | Unsaved upload cleanup kept |
| DOC-34 | Driving licence shown read-only from Vehicles | Vehicles header | S-VAULT[vehicles] "Driving licence" link → D-DOC (read-only, Download only); D-VEHICLE linked row | Kept as-is | Same read-only licence view |
| DOC-35 | Document expiry status, missing parts | Automatic | S-HOME Needs you group 3; S-VAULT[documents] status (system) | Improved | Expiry computation now reaches Home via `getExpiringItems` (fixes B4) |
| DOC-36 | Owner-matched identity documents feed personal details | Automatic | S-ME (system) | Improved | Owner-matched documents now visibly feed My details facts with source |
| DOC-37 | Documents loading skeleton | `/documents` loading | S-VAULT[documents] loading | Kept as-is | Skeleton of the real row anatomy |

### FILE — Files (17)

| ID | Function (short) | Old location | New screen(s) / overlay | Status | What changes for the user |
|---|---|---|---|---|---|
| FILE-01 | Take photo (rear camera, one file per launch) | Document form dropzone (+1 more) | F-DOC dropzone; D-VEHICLE paper slots (camera) | Kept as-is | One photo per launch unchanged |
| FILE-02 | Choose from gallery | Document form dropzone | F-DOC dropzone | Kept as-is | Gallery multi-pick |
| FILE-03 | Drag and drop files | Document form dropzone (+1 more) | F-DOC dropzone; D-VEHICLE "Attach another document" | Kept as-is | Drag and drop |
| FILE-04 | Before save: move file earlier, remove, preview | Document form | F-DOC | Kept as-is | Reorder, remove, preview |
| FILE-05 | Upload queue rows with progress, retry, dismiss | Document, reminder, vehicle forms | F-DOC, F-REMINDER, D-VEHICLE / F-VPAPER (system) | Kept as-is | Upload queue unchanged |
| FILE-06 | Accepted types pdf/png/jpeg/webp/gif/heic/heif, 25 MB limit | All uploads | All upload points (system) | Kept as-is | Types, limit and error copy unchanged |
| FILE-07 | Inline preview frame states | Document preview, vehicle paper preview, reminder… | D-DOC, D-REMINDER, D-VPAPER, S-SHARE-VIEWER | Kept as-is | Preview frame states unchanged |
| FILE-08 | Thumbnail strip to switch the active file | Document preview (+1 more) | D-DOC; S-SHARE-VIEWER | Kept as-is | Thumbnail strip |
| FILE-09 | PDF: password prompt for protected PDFs | Any PDF preview | O-FILE-VIEWER / preview frames | Kept as-is | PDF password + lazy pages |
| FILE-10 | Fullscreen viewer | "Open full screen" on document preview, vehicle paper… | O-FILE-VIEWER | Improved | Visible Previous/Next and zoom buttons (swipe/pinch are extras); keys kept; Back closes first |
| FILE-11 | Download one file | Document preview download (+1 more) | D-DOC, D-REMINDER, D-VPAPER | Kept as-is | Single download and offline message |
| FILE-12 | Download all files of an item | Document detail ⋯ "Download files" (+2 more) | D-DOC ⋯ Download all; D-VEHICLE ⋯; licence D-DOC (read-only) | Kept as-is | Toasts unchanged |
| FILE-13 | Replace file | Document preview (+1 more) | D-DOC files; D-VPAPER Replace | Kept as-is | Cancellable replace |
| FILE-14 | Delete one file from a document | Document preview delete | D-DOC files → O-CONFIRM (T2) | Improved | T2 pattern naming the file ("Delete passport-front.jpg") |
| FILE-15 | HEIC/HEIF accepted but not previewable | Any preview | O-FILE-VIEWER message | Don't promise (B15) | "Preview isn't available for HEIC photos. Download to view"; conversion deferred (F2) |
| FILE-16 | Transfer progress bar | Upload rows, replace, downloads | Upload rows, replace, downloads (system) | Kept as-is | Transfer bar unchanged |
| FILE-17 | Files opened are cached for offline use automatically | Automatic | S-SET-OFFLINE copy (system) | Kept as-is | Unchanged (engine path unverified, as in WP1) |

### NOTE — Notes (25)

| ID | Function (short) | Old location | New screen(s) / overlay | Status | What changes for the user |
|---|---|---|---|---|---|
| NOTE-01 | Notes / Bills & dates tabs with due badge | Top of `/notes` and `/notes/dates` | S-VAULT chips (Notes, Dates as separate types; bills in Money) | RM-7: Replaced by Vault type chips | Notes \| Bills & dates tabs removed; bills move to Money › Bills & dues; overdue count moves to Home tab badge/Attention |
| NOTE-02 | Heading "Notes & links" with summary | `/notes` | S-VAULT[notes] title + count; top-bar Add / New | Moved | "Notes & links" heading becomes the view title; md+ "New note" replaced by the top-bar Add / New |
| NOTE-03 | Quick capture | Top of Notes list | S-VAULT[notes] inline capture; O-CAPTURE | Improved | Same Enter/URL/inherit behaviour; adds Checklist (fixes B-P16) |
| NOTE-04 | Search notes + `/` shortcut | Notes toolbar | S-VAULT[notes] filter field; S-SEARCH | Improved | Filter field kept; `/` focuses it inside the Notes view (G-3 resolved) |
| NOTE-05 | View radios All / Pinned / Favorites | Toolbar | S-VAULT[notes] views | Kept as-is | All / Pinned / Favorites, in URL (`view=`), inside "Filters · N"; "Favorites" labelled **"Starred"** in the UI (no collision with Pin to Home) |
| NOTE-06 | Filter panel | Toolbar "Filter" | S-VAULT[notes] Filter; O-FILTERS (phone) | Improved | Same options and removable chips, now in URL |
| NOTE-07 | List sections Pinned / Other | List | S-VAULT[notes] sections | Kept as-is | Pinned / Other |
| NOTE-08 | Note card: title, preview, checklist preview | List | S-VAULT[notes] row | Improved | Preview hidden while privacy is on (G1-5); checklist rows show the first 2 unticked items as checkboxes + "3 of 7" (G-17 resolved) |
| NOTE-09 | Pin / unpin note | Card button (+2 more) | S-VAULT[notes] row; D-NOTE; F-NOTE Pin | Kept as-is | Pin inline, in detail and editor |
| NOTE-10 | Favourite / unfavourite note | Card star (+2 more) | S-VAULT[notes] row; D-NOTE; F-NOTE | Kept as-is | Favourite kept inline, in detail and editor, labelled "Star" |
| NOTE-11 | Toggle checklist item | Card checklist preview (+1 more) | S-VAULT[notes] row (when shown); D-NOTE checklist | Kept as-is | Toggle kept from the list row (first 2 unticked items) and D-NOTE (G-17 resolved); hidden while privacy is on until shown |
| NOTE-12 | Restore archived note | Card "Restore" (+1 more) | S-VAULT[notes] row (archived); D-NOTE | Kept as-is | Restore + Undo |
| NOTE-13 | Empty states | List | S-VAULT[notes] states | Kept as-is | All five empty states + reset filters |
| NOTE-14 | Deep links `?id=` | Search, related, quick add, share target | S-VAULT[notes] deep links | Improved | `?id=`, `#share&…` kept; `new=checklist\|link` added |
| NOTE-15 | Link note: link preview, Open link, Copy link | Detail | D-NOTE; S-VAULT[notes] link row (Copy link · Open) | Improved | Open/Copy link also inline on link-note rows |
| NOTE-16 | Copy text of a note | Detail | D-NOTE | Improved | Copy text kept; content hidden with "Show note" while privacy is on (G1-5) |
| NOTE-17 | Category and tag chips in detail filter the list | Detail | D-NOTE | Kept as-is | Category/tag chips filter the list |
| NOTE-18 | Detail extras | Detail | D-NOTE template | Moved | Footer actions move to header Edit + ⋯ (Pin/Restore, Favourite, Archive, Delete); Related and Dates kept |
| NOTE-19 | Archive note | Detail ⋯ | D-NOTE ⋯ Archive | Kept as-is | T1 undo (U-open: stays until dismissed, D-10) |
| NOTE-20 | Delete note → confirm | Detail ⋯ | D-NOTE ⋯ Delete | RM-20: T1 confirm removed (owner Q-13) | No confirm; Undo per D-10 (`interaction-rules.md` §7.2) (G-10 resolved) |
| NOTE-21 | New note / edit note editor | "New note" (+6 more) | F-NOTE (editor); O-CAPTURE; Home Add; palette; empty state; D-NOTE Edit | Improved | Adds Checklist type; "Note added · Open" toast kept |
| NOTE-22 | Autosave while editing an existing note | Editor | F-NOTE | Kept as-is | Autosave with status |
| NOTE-23 | Edit conflict banner | Editor when edited elsewhere | F-NOTE | Kept as-is | Conflict banner |
| NOTE-24 | Editor discard guards + beforeunload | Editor close | F-NOTE → O-DISCARD | Improved | Discard guards kept, neutral styling |
| NOTE-25 | Share-in creates notes | OS share sheet | S-VAULT[notes] (system import + toast) | Kept as-is | Share-in import, dedupe and Undo unchanged |

### REM — Bills & Dates (21)

| ID | Function (short) | Old location | New screen(s) / overlay | Status | What changes for the user |
|---|---|---|---|---|---|
| REM-01 | Bills & Dates summary counts | `/notes/dates` | S-VAULT[dates] first section header (dates); S-MONEY Bills & dues (bills) | Kept as-is | "N overdue · N today · N upcoming" for dates; bill counts in Money |
| REM-02 | Add bill or date | Header "Add bill or date" (+4 more) | O-CAPTURE "Bill"/"Date"/"Birthday"; Money "Add bill"; Dates top-bar Add; New; palette; empty state | Moved | Header button replaced by top-bar Add (Dates) and Money's section Add bill; `?new=bill|birthday` kept (`new=bill` renders over Money) |
| REM-03 | Notification notice | Bills & Dates header | S-VAULT[dates] header | Improved | Android notice kept; web/PWA gets one honest line "Notifications for dates work in the Android app" (fixes B3) |
| REM-04 | Search bills and dates + clear | Bills & Dates | S-VAULT[dates] filter field; S-MONEY; S-SEARCH | Improved | Reminders now also in global search (D-3); bills found in Money and search |
| REM-05 | Filter chips All / Due soon / Overdue / Bills / Birthdays | Bills & Dates | S-VAULT[dates] Filters (All / Due soon / Overdue / Birthdays / Completed); S-MONEY Bills & dues filters (Overdue / Due soon / Card bills / Completed) | Moved | Bills and Card-bills filters move to Money (bills have one home, R1); legacy `filter=bills|card-bills` URLs render Money |
| REM-06 | Sections Overdue / Today / Upcoming / Completed | Bills & Dates | S-VAULT[dates] sections; S-MONEY Bills & dues sections | Improved | Dates: Overdue / Today / Upcoming / Completed (collapsed); bills: Overdue / Due in 7 days / Later / Completed (collapsed) in Money |
| REM-07 | Reminder row anatomy | List | S-VAULT[dates] row; S-MONEY bill row | Improved | Amount only on bill rows in Money (S3, amount rule); trailing labelled Mark done / Mark paid (TT-04) |
| REM-08 | Mark paid / done | Row checkbox (+1 more) | S-VAULT[dates] row (Mark done); S-MONEY Bills & dues and S-HOME Needs you (Mark paid); D-REMINDER | Improved | Same action from Home and Money; verb "Mark paid" for bills; row stays in place, struck through, with Undo |
| REM-09 | Mark not done | Detail primary button on completed (+1 more) | S-VAULT[dates] row; D-REMINDER | Kept as-is | Mark not done + Undo |
| REM-10 | Edit reminder | Row ⋯ "Edit" (+1 more) | D-REMINDER Edit → F-REMINDER; desktop context menu | Moved | Row ⋯ "Edit" removed (no row overflow) |
| REM-11 | Delete reminder | Row ⋯ "Delete" (+1 more) | D-REMINDER ⋯ Delete | RM-20: T1 confirm removed (owner Q-13) | No confirm; Undo per D-10 (`interaction-rules.md` §7.2); row ⋯ entry removed (G-10 resolved) |
| REM-12 | Reminder detail | Tap row (+2 more) | D-REMINDER | Kept as-is | Status, amount, repeats, note, attachments, links |
| REM-13 | "Notify me" switch in detail | Detail | D-REMINDER Notify (Android only) | Don't promise (RM-13: hidden on web/PWA) | Switch shown only where it works; web/PWA: "Notifications work in the Android app" (fixes B3) |
| REM-14 | Form: type Date / Bill / Birthday | Add/edit form | F-REMINDER | Kept as-is | Types, quick dates, repeats |
| REM-15 | Form Notify switch + alert chips 1 week / 3 days / 1 day / on the day | Form | F-REMINDER Notify + alert chips (Android only) | Don't promise (RM-13: hidden on web/PWA) | Explanatory line on web/PWA instead of a dead switch (B3) |
| REM-16 | More details | Form | F-REMINDER | Kept as-is | Time, note, attachments, links |
| REM-17 | Bill defaults | Quick add "Bill" | F-REMINDER (`?new=bill`, Money section "Add bill") | Kept as-is | Bill defaults kept |
| REM-18 | Save toast "Bill/Date added/saved" + haptic | Form | F-REMINDER (system) | Kept as-is | Toast, permission ask, orphan cleanup |
| REM-19 | Deep links `?id=` | Home, notifications, quick add | S-VAULT[dates] deep links; bill ids render in Money context | Kept as-is | `?id=`, `?new=1|bill`; bill reminders open in Money context at the same URL; unknown id → toast |
| REM-20 | Important-date notifications (Android) + tap routing | Automatic (+1 more) | D-REMINDER (Dates view, or Money context for bills) | Kept as-is | `/notes/dates?id=` kept as the canonical route (K8); bill reminders render in Money context, no redirect |
| REM-21 | Live clock: statuses | Automatic | S-VAULT[dates] (system) | Kept as-is | 30 s live clock |

### VEH — Vehicles (24)

| ID | Function (short) | Old location | New screen(s) / overlay | Status | What changes for the user |
|---|---|---|---|---|---|
| VEH-01 | Garage header + summary | `/vehicle` | S-VAULT[vehicles] | Kept as-is | Garage summary in the first section header ("1 renewal needs attention · 1 has dates not added" / "All papers up to date"); per-vehicle status on rows (G-7 resolved) |
| VEH-02 | Driving licence button | Garage header | S-VAULT[vehicles] header link; D-VEHICLE linked licence row | Kept as-is | Read-only DL view, Download only |
| VEH-03 | Add vehicle | Header "Add vehicle" (+5 more) | O-CAPTURE "More types… Vehicle"; top-bar Add on the view; New; palette; empty state | Moved | Carousel "Add another vehicle" tile and md+ header button replaced by the top-bar Add / New |
| VEH-04 | Vehicle carousel | Garage | S-VAULT[vehicles] list | RM-8: Replaced by list | Carousel, dots and ←/→ removed; list with keyboard row navigation |
| VEH-05 | Active vehicle rendered inline | Garage | D-VEHICLE (standard template) | RM-9: Replaced by standard detail | No inline garage panel; name, Edit, ⋯ (Download all, Delete) in the template |
| VEH-06 | Needs attention list | Vehicle overview | D-VEHICLE Renewals (Update date → F-VEHICLE `?focus=`) | Improved | Opens the form focused on that date (fixes B-P8) |
| VEH-07 | Registration section | Overview accordion | D-VEHICLE | Kept as-is | Reg. no. copy; chassis/engine masked S2 |
| VEH-08 | Insurance section | Overview accordion | D-VEHICLE Insurance section | Improved | Policy number masked as S2 with reveal/copy |
| VEH-09 | PUC, Service, Specs, Custom fields sections | Overview accordion | D-VEHICLE sections | Kept as-is | PUC (not EV), Service, Specs, Custom fields |
| VEH-10 | Vehicle paper slots RC / Insurance / PUC | Overview "Documents" | D-VEHICLE Papers; S-VAULT[documents] "Vehicle papers" section | Improved | Paper slots kept; papers also presented in Documents (G1-9) |
| VEH-11 | Paper kind guessed from file name | After attach | D-VEHICLE → F-VPAPER | Kept as-is | Kind guessed; toast "Edit details" |
| VEH-12 | "Attach another document" | Overview | D-VEHICLE Papers | Kept as-is | Attach another |
| VEH-13 | "Link from Documents" | Overview | D-VEHICLE → O-LINK-PICKER (documents only) | Kept as-is | Link from Documents |
| VEH-14 | Paper preview sheet | Tap a paper | D-VPAPER (`/vehicle?id=&paper=`) | Moved | Preview sheet becomes the D-VPAPER detail (deep-linkable) |
| VEH-15 | Paper details form | Preview "Edit details" (+1 more) | F-VPAPER | Kept as-is | Valid till syncs to renewal; 60-day hint |
| VEH-16 | Delete vehicle paper | Preview sheet Delete | D-VPAPER → O-CONFIRM (T2) | Improved | T2 pattern; loading toast kept |
| VEH-17 | Vehicle form main fields | Add/edit form | F-VEHICLE | Kept as-is | Main fields kept |
| VEH-18 | Vehicle form "More details" fields | Form | F-VEHICLE | Improved | All fields rendered for new vehicles under headings (fixes B1) |
| VEH-19 | Custom fields in vehicle form | Form | F-VEHICLE | Kept as-is | Custom fields |
| VEH-20 | Save vehicle | Form submit | F-VEHICLE → D-VEHICLE | Kept as-is | Toast + haptic; detail opens |
| VEH-21 | Delete vehicle | Vehicle ⋯ | D-VEHICLE ⋯ Delete | RM-20: T1 confirm removed (owner Q-13) | No confirm; toast says linked items stay; paper files → 10 s deadline (G-10 resolved) |
| VEH-22 | Deep links `?id=` | Search, related | S-VAULT[vehicles] deep links | Improved | Unknown id → list + toast (no inline notice); `id` handled like every view |
| VEH-23 | Garage empty state (copy promises reminders) | Garage empty | S-VAULT[vehicles] empty state | Don't promise (copy fixed) | "Keep RC, insurance and PUC together and see renewals on Home" — no reminder promise (B2, G1-8) |
| VEH-24 | Renewals computed | Automatic | S-HOME Needs you group 3; D-VEHICLE Renewals (system) | Kept as-is | Renewal computation unchanged |

### REL — Relations (7)

| ID | Function (short) | Old location | New screen(s) / overlay | Status | What changes for the user |
|---|---|---|---|---|---|
| REL-01 | Related items section | Detail of password, contact | D-* template Related section (login, contact, document, note, vehicle, bank, debit, credit) | Kept as-is | Same section in every detail |
| REL-02 | Link items picker | "Link item" in any Related section (+1 more) | O-LINK-PICKER | Kept as-is | Page on phone / dialog on desktop; same behaviour |
| REL-03 | Unlink with Undo | Related item row | D-* Related row Unlink | Improved | Always visible (no hover-reveal); T1 undo (U-open, D-10) |
| REL-04 | "Suggested from your documents" | Related section | D-* Related / O-LINK-PICKER (top) | Kept as-is | Suggestions kept (no undo, as today) |
| REL-05 | Implicit relations computed and shown | Automatic | D-* Related; D-BANK linked cards; D-CARD account (system) | Kept as-is | Implicit relations shown |
| REL-06 | Navigate to a related item | Related row tap | D-* Related row tap | Kept as-is | Navigates to `<module>?id=` |
| REL-07 | Deleting an item strips links on the other side | Automatic on delete | Store (system); T1 undo toast names cascade | Improved | Cascade now named in the undo toast |

### MON — Money (20)

| ID | Function (short) | Old location | New screen(s) / overlay | Status | What changes for the user |
|---|---|---|---|---|---|
| MON-01 | Money hero (net or total) + breakdown | `/money` | S-MONEY headline; S-HOME Money line | Improved | One label "Net after card dues" always (fixes C-U16); breakdown kept; masked S3 |
| MON-02 | Page-level show/hide amounts eye | Money hero (+4 more) | — (global privacy + per-value reveal) | RM-4: Proposed removal | Page-level amount eye removed from Money, Update all, Bank, Cards and Home (R-PRIV §3.1) |
| MON-03 | "Quick update" button | Money hero | S-MONEY "Update all" (primary); S-HOME "Update balances"; palette command | Improved | Promoted to the primary Money action and a Home shortcut |
| MON-04 | Add money item | Money hero "Add" (+7 more) | S-MONEY header Add + **section Adds** (preset kind; Cash Add hidden once cash exists); S-MONEY-UPDATE footer Add; O-CAPTURE "More types…" → F-HOLDING (incl. minimal bank/card kinds); `/investments-wallets` redirect | Moved | Money FAB removed (RM-15); section "+" kept; bank/card adds from Money keep the existing minimal form, then the detail offers the full form (G-23 resolved) |
| MON-05 | Money sections "What you have" / "What you owe" | Money | S-MONEY sections | Improved | Sections reordered: Bank accounts · Credit cards · Bills & dues (new) · Wallets & cash · Investments; per-section empty one-liners |
| MON-06 | Inline balance edit | Money row tap (+2 more) | S-MONEY rows (Update button); D-BANK; D-CARD; D-HOLDING; S-MONEY-UPDATE | Improved | Working Save button (fixes B9); a trailing Update button opens the field (row tap opens the detail, TT-05); Enter/Esc kept; no reveal on focus; Undo + refusal rule kept |
| MON-07 | Money row menu | Row ⋯ | Row tap → D-HOLDING / D-BANK / D-CARD (Edit, Delete, Open in detail) | RM-18: Replaced by row → detail + Update | Row ⋯ menu removed; Edit/Delete in the detail; amount edit via the row's Update button (G-8 resolved: now RM-18) |
| MON-08 | Credit utilization | Money "What you owe" | S-MONEY Credit cards | Improved | Utilisation % now masked as S3 while privacy is on |
| MON-09 | Edit holding with balance history | Row ⋯ Edit | D-HOLDING; F-HOLDING | Improved | Balance history masked per privacy (no hard-coded show) |
| MON-10 | Delete holding | Row ⋯ Delete | D-HOLDING ⋯ Delete | RM-20: T1 confirm removed (owner Q-13) | No confirm; Undo per D-10 (`interaction-rules.md` §7.2) (G-10 resolved) |
| MON-11 | Quick update page | `/money/update` | S-MONEY-UPDATE header | Improved | Title "Update balances" (fixes C-U22); page eye removed (RM-4) |
| MON-12 | Quick update row (save, undo, hidden-amount input) | Quick update | S-MONEY-UPDATE rows | Improved | Adds "No change" (no write, verified; "Checked · no change" for the session; FI-4); "Saved · Undo" per row; focus never reveals; Enter → next; save on blur/hide/unmount kept |
| MON-13 | Quick update sticky total bar + Done | Quick update | S-MONEY-UPDATE sticky footer | Improved | "Net after card dues" + Done; one summary toast on Done |
| MON-14 | Move money between accounts, wallets, cash, investments | Quick update footer "Move money" | O-MOVE-MONEY (from S-MONEY-UPDATE footer, S-MONEY secondary, palette) | Moved | Same rules; hint "To record a card payment, use Mark paid on the card" |
| MON-15 | Bank SMS balance sync | Automatic | S-MONEY (system) | Improved | Unchanged sync; adds toast "N balances updated from SMS · View" (no change log, F8) |
| MON-16 | SMS status row | Money | S-MONEY SMS status row (Android) | Kept as-is | Moved to the bottom of Money (priority 8) |
| MON-17 | Money totals | Automatic | S-MONEY headline (system) | Kept as-is | Totals logic unchanged |
| MON-18 | Balance history recorded on every balance change | Automatic | D-BANK, D-CARD, D-HOLDING history sections (system) | Kept as-is | History recording unchanged |
| MON-19 | Section anchors `#bank`, `#wallets`, `#cash`, `#investments`,… | URL only | S-MONEY anchors (`#bank #cards #due #wallets #cash #investments`) | Improved | Anchors now linked from Home and Needs you; `#due` added (bills' single home) |
| MON-20 | Money loading skeleton | Loading | S-MONEY / S-MONEY-UPDATE skeletons | Improved | Update all gets its own skeleton (fixes B12) |

### BANK — Bank accounts (19)

| ID | Function (short) | Old location | New screen(s) / overlay | Status | What changes for the user |
|---|---|---|---|---|---|
| BANK-01 | Bank header (count, total, Show/Hide balances, Add) | `/bank-accounts` | S-VAULT[bank] header | RM-4: Proposed removal of "Show/Hide balances" | Count kept; **no balance total on the Vault header or rows** (amount rule, R3; totals in Money); per-page balance button removed; Add in the top bar |
| BANK-02 | Account carousel | Bank accounts | S-VAULT[bank] list rows | RM-8: Replaced by list | Carousel removed; two-line rows with action strip (Account no. · IFSC · All details) |
| BANK-03 | Initial selection `?id=` | URL | S-VAULT[bank] deep link | Improved | Unknown `id` → toast, never another account (fixes B13); selection in URL |
| BANK-04 | Current balance tap-to-edit | Account detail | D-BANK balance; S-MONEY row inline balance; S-MONEY-UPDATE | Moved | Balance edit primarily in Money; also in the detail |
| BANK-05 | Copy account details | Detail action "Copy" | S-VAULT[bank] row "All details"; D-BANK "Copy all details" | Improved | Copy all now one tap from the row |
| BANK-06 | Share account details via native share sheet | Detail action "Share" | D-BANK "Share details" | Kept as-is | Native share unchanged (text includes full number, R-PRIV S2 note stays) |
| BANK-07 | Account number `MaskedValue` | Detail fields | D-BANK; S-VAULT[bank] row "Account no." | Improved | Follows privacy; copy without reveal also from the row |
| BANK-08 | IFSC copy, account holder copy, UPI ID copy | Detail fields | D-BANK; S-VAULT[bank] row "IFSC" | Improved | UPI masked as S2 with its own Copy, and included in the bank-details block (G2 #9); IFSC copy also on the row |
| BANK-09 | Linked cards list | Detail | D-BANK Linked cards | Kept as-is | Add debit card passes `account=` |
| BANK-10 | Balance history accordion | Detail accordion | D-BANK Balance history | Improved | Masked per global privacy (no page toggle) |
| BANK-11 | Branch accordion | Detail accordion | D-BANK Branch section | Kept as-is | Collapsed with summary; copy kept |
| BANK-12 | Account info accordion | Detail accordion | D-BANK Account info | Improved | Customer ID masked as S2 |
| BANK-13 | Make primary | Detail header kebab | D-BANK ⋯ Make primary | Moved | Make primary in D-BANK's ⋯ menu (hidden when already primary), same toast (G-11 resolved) |
| BANK-14 | Delete account | Detail header kebab | D-BANK ⋯ Delete | RM-20: T1 confirm removed (owner Q-13) | No confirm; toast names the cascade ("and 1 linked debit card"); Undo per D-10 (`interaction-rules.md` §7.2) (G-10 resolved) |
| BANK-15 | Add bank account | Header "Add account" (+6 more) | O-CAPTURE "More types… Bank account"; top-bar Add on the view; New; palette; empty state; F-CARD-DEBIT link; S-MONEY Add | Moved | Desktop header Add replaced by the top-bar Add / New |
| BANK-16 | Bank form main fields | Add/edit form | F-BANK | Improved | `maxLength` = validation limit (fixes B10); IFSC warning kept |
| BANK-17 | Bank form "More details" (branch, UPI, nominee…) | Form | F-BANK | Improved | More-details fields always rendered under headings |
| BANK-18 | Joint holder | — (automatic / none) | D-BANK Joint holder (when stored); F-BANK optional field; S-SEARCH | Improved | Joint holder shown when stored and optionally editable, never mandatory (fixes B16; G1-10, G2 #6) |
| BANK-19 | Bank empty state, footer, skeleton | Bank accounts | S-VAULT[bank] states | Kept as-is | Empty state copy updated; skeleton kept |

### DEB — Debit cards (14)

| ID | Function (short) | Old location | New screen(s) / overlay | Status | What changes for the user |
|---|---|---|---|---|---|
| DEB-01 | Card kind switch Credit / Debit | Top of `/credit-cards` and `/debit-cards` | S-VAULT[cards] kind chips All · Credit · Debit | RM-7: Replaced by kind chips | Credit/Debit switch removed; `/credit-cards` and `/debit-cards` stay as aliases with the kind preset |
| DEB-02 | Debit header (count, expiry stats, Add) | `/debit-cards` | S-VAULT[cards] Debit cards section header | Moved | "Debit cards · 1 expires soon · 1 expired" in the Debit section header; Add in the top bar (G-6 resolved) |
| DEB-03 | Debit card carousel | Debit cards | S-VAULT[cards] rows; card face in D-CARD header | RM-8: Replaced by list | Carousel removed; rows with action strip Number · Expiry · CVV; card face kept in the detail |
| DEB-04 | Card number `MaskedValue` | Detail | D-CARD (debit) Number; S-VAULT[cards] row "Number" | Improved | Copy without reveal also from the row; one masking family |
| DEB-05 | Copy expiry | Detail | D-CARD (debit); row "Expiry" | Improved | Expiry copy also on the row |
| DEB-06 | CVV always masked, eye reveal + copy | Debit detail (+1 more) | D-CARD CVV; row "CVV" | Improved | Always masked; copy without reveal from row; reveal re-masks after 30 s |
| DEB-07 | Expiry badge | Detail | D-CARD (debit) header status; row status | Kept as-is | Expired / expires soon |
| DEB-08 | Linked account row | Detail | D-CARD (debit) Linked account | Kept as-is | Opens account or "Linked account was removed" |
| DEB-09 | Copy card summary | Card actions row | D-CARD (credit and debit) actions | Kept as-is | Copy summary at the end of D-CARD's primary block, credit and debit (G-11 resolved) |
| DEB-10 | Share card summary | Card actions ⋯ | D-CARD ⋯ Share | Kept as-is | Native share summary |
| DEB-11 | Detail accordion | Detail | D-CARD (debit) secondary sections | Kept as-is | Card type, daily limits, custom fields |
| DEB-12 | Delete debit card | Card actions ⋯ | D-CARD ⋯ Delete | RM-20: T1 confirm removed (owner Q-13) | No confirm; Undo per D-10 (`interaction-rules.md` §7.2) (G-10 resolved) |
| DEB-13 | Add / edit debit card | Header "Add card" (+6 more) | F-CARD-DEBIT | Improved | "Add a bank account first" opens F-BANK as the next page; the debit draft stays as the parent and returns with the new account selected (fixes B14; one rule, F-3) |
| DEB-14 | Deep links `?id=` | URL (+1 more) | S-VAULT[cards] deep links / empty state | Improved | Unknown `id` → toast (fixes B13); `account=` kept; combined empty state |

### CRD — Credit cards and bills (21)

| ID | Function (short) | Old location | New screen(s) / overlay | Status | What changes for the user |
|---|---|---|---|---|---|
| CRD-01 | Credit summary card (owed, available, payments) | `/credit-cards` | S-VAULT[cards] summary line; S-MONEY Credit cards | Moved | "Owed across N cards" + "Next due" → Money; Available/limit shown in Money utilisation |
| CRD-02 | Credit card carousel | Credit cards | S-VAULT[cards] rows | RM-8: Replaced by list | Carousel removed; bill status shown on the row |
| CRD-03 | Usage block (owed, % used, inline edit) | Detail | D-CARD Owed/limit section; S-MONEY Credit cards inline owed | Moved | Owed edit primarily in Money; % used masked S3 |
| CRD-04 | Card number `SecretField` | Detail | D-CARD Number; row "Number" | Improved | One S2 masking rule (follows privacy mode, unlike today's always-masked credit number); one reveal covers the face; **decided G2 #5** (G-19) |
| CRD-05 | Credit expiry has no copy field (recorded gap) | Detail | D-CARD Expiry (copy); row "Expiry" | Improved | Recorded absence resolved: expiry copy added (C-U11) |
| CRD-06 | CVV always masked, reveal + copy | Detail | D-CARD CVV; row "CVV" | Improved | Copy without reveal from row; 30 s re-mask |
| CRD-07 | Card actions | Detail | D-CARD header Edit + ⋯ (Share, Delete) + Copy summary | Moved | Template placement; Delete last in ⋯ (C-U18) |
| CRD-08 | Bills section | Detail | D-CARD Bill status block; **S-MONEY Bills & dues** (single bill list); S-HOME Needs you | Improved | Card bills presented with other bills in Money only (G1-9, critique R1); ownership unchanged |
| CRD-09 | Card bill state machine | Automatic | S-MONEY Bills & dues, S-HOME, D-CARD (system) | Kept as-is | State machine unchanged |
| CRD-10 | Mark bill paid | Home bill card (+1 more) | D-CARD; S-MONEY Bills & dues; S-HOME Needs you; O-MARK-PAID (statement path) | Improved | Single "Mark paid" verb (trailing, labelled); row stays in place struck through; U-open undo; optional "Update <account> balance" opens Money with the field empty (F7, FP-10) |
| CRD-11 | Clear amount owed | Credit card Bills row | O-MARK-PAID "Also set amount owed to ₹0"; inline Owed edit | RM-12: Merged into Mark paid | Standalone "Clear amount owed" button removed; same save performed |
| CRD-12 | Add / edit bill | Home bill card "Add bill" (+2 more) | F-BILL; O-MARK-PAID (no-statement path) | Improved | Add/Edit bill kept; "Record payment" sheet performs the existing Add bill + Already paid save; "Also set amount owed to ₹0" ticked by default when paid ≥ owed (G2 #4, B18) |
| CRD-13 | Remove this bill | Bill form | F-BILL Remove this bill | Improved | T1: no confirm; undo toast lengthened per B17 (whole-card snapshot undo; D-10) |
| CRD-14 | More details accordion | Detail | D-CARD secondary sections | Kept as-is | Billing, Bill history, Balance history, Benefits, Card type/holder, Custom fields, Notes; notes masked S4 |
| CRD-15 | Delete credit card | Card actions ⋯ | D-CARD ⋯ Delete | RM-20: T1 confirm removed (owner Q-13) | No confirm; Undo per D-10 (`interaction-rules.md` §7.2) (G-10 resolved) |
| CRD-16 | Add / edit credit card | Desktop "Add card" (+6 more) | F-CARD-CREDIT | Improved | All fields always rendered under headings; `maxLength` = validation (B10) |
| CRD-17 | Due-day change re-dates open statement | Card form save | F-CARD-CREDIT (system) | Kept as-is | Re-dating unchanged |
| CRD-18 | Card bill notifications | Automatic (+1 more) | S-VAULT[cards] + D-CARD (notification landing, scrolled to Bills) | Improved | `/credit-cards?id=` kept as alias; lands on the card's Bills section |
| CRD-19 | Deep links `?id=` | URL | S-VAULT[cards] deep links | Improved | Unknown `id` → toast (fixes B13); selection in URL |
| CRD-20 | Credit cards empty state | Credit cards | S-VAULT[cards] empty state | Improved | Combined "No cards yet…" + Add credit card / Add debit card |
| CRD-21 | Available credit from SMS | Automatic | D-CARD "Available (from SMS)" | Improved | Hidden data now labelled in the detail |

### SCAN — Card scanner (9)

| ID | Function (short) | Old location | New screen(s) / overlay | Status | What changes for the user |
|---|---|---|---|---|---|
| SCAN-01 | "Scan card" opens an inline scanner panel inside the form | Debit card add form (+1 more) | F-CARD-CREDIT, F-CARD-DEBIT → O-SCAN | Kept as-is | Inline panel, adding only |
| SCAN-02 | Rear-camera preview with frame and detected-text boxes | Scanner panel | O-SCAN | Kept as-is | Camera preview |
| SCAN-03 | Flashlight toggle | Scanner panel | O-SCAN | Kept as-is | Torch |
| SCAN-04 | Scanner step list and capture hints | Scanner panel | O-SCAN | Kept as-is | Steps and hints |
| SCAN-05 | "Use number only" while expiry is being read | Scanner panel | O-SCAN | Kept as-is | Use number only |
| SCAN-06 | Failure handling | Scanner panel | O-SCAN | Kept as-is | Failures, Try again, Enter manually |
| SCAN-07 | Result fills number, network, expiry | After scan | O-SCAN → form | Kept as-is | Fills fields; toasts |
| SCAN-08 | On-device scanner privacy note | Scanner panel | O-SCAN | Kept as-is | On-device note |
| SCAN-09 | Drawer drag disabled while scanning | Scanner inside phone drawer | O-SCAN | Kept as-is | Drag disabled while scanning |
---

## 3. Gaps and ambiguities (for the architect and orchestrator)

Each item is mapped to the most plausible screen in §2. None of these is guessed silently. The last column records how revision 02b resolved it.

| # | IDs | Issue | Mapped to (plausible) | Needed decision / fix | Resolution (revision 02b) |
|---|---|---|---|---|---|
| G-1 | LK-30 | Recorded absence (no biometric unlock). `screens.md` mentions it only in an italic note, not on a Hosts line | Deferred-future FI-6 | None; informational, so the completeness check doesn't flag it later | **Justified, no change.** LK-30 is a recorded absence (FI-6); the completeness check treats it as Deferred-future |
| G-2 | PR-07 | Catalogue lists suggestion chips in **vehicle** forms and in **custom fields** (by label alias). `screens.md` hosts PR-07 only in F-LOGIN, F-BANK, F-CARD-CREDIT, F-DOC | F-VEHICLE + custom fields in every form | Add PR-07 to F-VEHICLE's Hosts and state the custom-field behaviour | **Resolved.** F-VEHICLE hosts PR-07; custom fields with personal-detail labels get chips (`screens.md` §4, `interaction-rules.md` §5.3) |
| G-3 | PW-03, NOTE-04, CT-02 | `navigation.md` §2.1 and `interaction-rules.md` §9: `/` focuses **global search** from anywhere. `screens.md` S-VAULT[logins] and [notes]: `/` focuses the **view filter field**. Contradiction | Global search (navigation.md wins as the model doc) | Pick one rule. Suggested: inside a Vault view `/` focuses the filter field, elsewhere it opens search; document it in both files | **Resolved (one rule).** In a Vault view `/` focuses that view's filter; elsewhere it opens search; never in fields, widgets or dialogs; can be turned off (D-8) (`interaction-rules.md` §9, `navigation.md` §2.1) |
| G-4 | PW-37 | The standalone generator's old entry was the Passwords header "Generate". New entries: empty state and inside F-LOGIN only. With logins present there is no standalone entry | O-GENERATOR (empty state + F-LOGIN) | Add a palette command "Generate password" and/or a Logins toolbar entry | **Resolved.** "Generate password" command (palette and phone Search), desktop empty detail pane, Passwords empty state (`screens.md` O-GENERATOR) |
| G-5 | HOME-04, HOME-05 | Card-bill grid and bill card are merged into Attention, but **RM-6 doesn't list them**. Attention shows only overdue and ≤7-day bills (≤3 per group), so bills due later, "No due date", "Check autopay" and "Previous bill not paid" no longer show on Home; they remain in Money › Bills & dues (30 days) and Vault › Bills & dates. Row anatomy doesn't specify the "Previous bill not paid" and autopay markers | S-HOME Attention + S-MONEY Bills & dues + S-VAULT[dates] | Add HOME-04/05 to RM-6; specify card-bill row markers (carried-over bill, autopay) | **Resolved.** HOME-04/05 added to RM-6. Money › Bills & dues is the single bill list with no cap; rows show "Autopay from…/Check autopay", "Previous bill not paid", "No amount yet" (`screens.md` S-MONEY, IA §6–7) |
| G-6 | DEB-02 | The debit header ("N cards · N expire soon · N expired", Add card) has no stated home. The Cards summary line covers credit only | S-VAULT[cards] Debit cards section header | Specify the debit expiry summary (section header or Attention group 3, which covers card expiry) | **Resolved.** "Debit cards · N expire soon · N expired" in the Debit section header (`screens.md` S-VAULT[cards]); DEB-02 → Moved |
| G-7 | VEH-01 | Garage summary ("renewals needing attention / dates not added / all in order") isn't described in S-VAULT[vehicles] | S-VAULT[vehicles] header | Confirm a header summary, or rely on row statuses + Attention and say so | **Resolved.** Garage summary in the Vehicles view's first section header (`screens.md` S-VAULT[vehicles]) |
| G-8 | MON-07 | Money row ⋯ menu is replaced by row → detail (no row overflow menus, `interaction-rules.md` §3), but this isn't an RM item | Row tap → D-HOLDING / D-BANK / D-CARD | Add to the RM list. Also specify how a Money row separates "tap amount to edit" from "tap row to open" on phone | **Resolved.** MON-07 is RM-18; Money rows separate open (row) from edit (trailing Update button) (`interaction-rules.md` §3) |
| G-9 | SHELL-31 | Overlay model replaced (phone detail = full-screen page, forms = pages/panes, K13). A structural replacement not in the RM list | navigation.md §4 | Add to the RM list for owner visibility (low risk; K13 already justifies it) | **Resolved.** SHELL-31 is RM-19 |
| G-10 | PW-15, CT-11, DOC-20, NOTE-20, REM-11, VEH-21, MON-10, BANK-14, DEB-12, CRD-15 | Today these deletes show a confirm (per the catalogue rows); under R-DEST T1 (G1-approved) they lose it and get a 10 s undo naming cascades. Covered by R-DEST, but no RM line tells the owner which confirms disappear. Two need care: **CT-11** (today's dialog lists what uses the contact *before* deleting; under T1 the user learns it only from the toast) and **DOC-20** (deleting a document revokes its share links, which is server-side. Ruling D-10 says the store's undo expires exactly when the delete's scheduled file/share cleanup runs, which implies revocation waits for that window; P5 should still confirm, because if revocation were immediate Undo couldn't restore the link and the action would be T2) | Detail ⋯ Delete (T1) | Owner nod on the list; P5 confirmation of DOC-20 revocation timing (D-10, `lib/vault-store-core.ts:706-713`) | **Resolved.** RM-20 lists the ten confirm removals (owner question Q-13). CT-11: impact list visible before deleting in D-CONTACT "Used in". DOC-20: **verified** that share revocation is part of the delete's scheduled cleanup (`cleanupFor`, `vault-store-core.ts:600-612`, run after 10 s or at once on lock), so Undo inside the window restores the links; T1 is correct |
| G-11 | BANK-13, DEB-09, SH-06, SH-14 | Placement not specified: **Make primary** in D-BANK (template ⋯ lists Pin, Share, Download, Delete only); **Copy summary** in D-CARD; the document share sheet's **"Active links"** (copy, revoke) isn't part of O-SHARE, so revoking from a document now goes D-DOC › Sharing › Manage → D-SHARE | D-BANK ⋯; D-CARD primary actions; D-DOC Sharing | Specify positions in `screens.md` §3 | **Resolved.** Make primary in D-BANK ⋯; Copy summary at the end of D-CARD's primary block; D-DOC Sharing lists live links with Copy link, each opening D-SHARE (Revoke stays only there) (`screens.md` §3) |
| G-12 | SHELL-12 | Old empty-query search offered **Go to** for every nav item. New command list names "Go to <settings section>" only; going to a Vault view (e.g. "Vehicles") by name isn't specified | S-SEARCH commands | Add "Go to <Vault view / Money / My details>" commands | **Resolved.** "Go to <Vault view / Money / Bills & dues / My details / settings section>" commands and Go-to shortcuts in the zero state (`navigation.md` §2.2) |
| G-13 | SH-01 | Sidebar badge of live shares disappears with the per-collection sidebar. Vault chip counts exist, but it's not stated whether the Shared links chip counts live links or all | S-VAULT chip "Shared links" | Specify the chip count (live links recommended, as today's badge) | **Resolved.** The Shared links chip counts live links (`screens.md` S-VAULT[shared]) |
| G-14 | DOC-15 | Face and number field merged into one reveal (fixes B-P20). Functionally an improvement, but it's a merge not listed in RM | D-DOC Number | Informational; add to RM "relabelled/merged" note | **Resolved.** Listed in rationale §5 "relabelled or merged"; DOC-15 → Improved |
| G-15 | SHELL-28 | New haptic set (copy, save, mark paid/done, balance saved, share link created) drops today's haptics on Quick-add open and Money moved | S-SHELL feedback | Confirm intended, or add them back | **Resolved.** Money moved keeps a haptic (it is a save); Quick-add-open haptic dropped and listed as RM-21 |
| G-16 | HOME-09 | Recent activity listed items **added/updated/opened**; Quick access "recently used" uses `accessedAt`/`lastUsedAt`. Items edited on another device or added without opening won't surface (save opens the detail, which marks access, so new items on this device do) | S-HOME Quick access | Informational; accepted trade-off unless the owner wants "recently changed" | **Disclosed.** RM-6 now states that the "recently added/updated" view is lost; partial substitute: Recently updated sort in Documents and Notes |
| G-17 | NOTE-08, NOTE-11 | Note row shows checklist progress "3 of 7" instead of a 2-item preview, yet also says "checklist toggle (when shown)". Unclear whether items can still be ticked from the list | S-VAULT[notes] row | State whether the row shows tickable items (today: yes, 2 items) | **Resolved.** Note rows show the first 2 unticked checklist items as checkboxes (tickable from the list, as today) + progress |
| G-18 | PR-04, PR-05 | Moved to My details unchanged, so two known UX problems stay open: no "None" for profile email (A-U21) and address/gender/blood group not editable (A-U20). Not defects (B-list), but S-ME is the natural place to resolve them | S-ME | Architect to decide; editing new profile fields may need contract support (check `updateProfile` fields before promising) | **Resolved within the contract.** Profile has no address/gender/blood-group fields (`lib/types.ts:20-31`), so S-ME rows for them open their source document for editing; "None" for email stays out until P5 verifies `updateProfile` accepts an empty email |
| G-19 | CRD-04 | Credit card number moves from "always masked" to the S2 rule (follows privacy mode, like debit). R-PRIV §2 requires one rule, but with privacy **off** the full credit number becomes visible without a tap, which it never was | D-CARD Number | Owner visibility (R-PRIV harmonisation) | **Decided G2 #5:** follows privacy mode |
| G-20 | all | `flows.md` was not present when this map was built; it appeared (written in parallel) as this work finished and was **not** cross-checked. Rulings D-8 to D-10 were added to `rationale.md` meanwhile; D-9 and D-10 are reflected (SHELL-50, SHELL-26, G-10) | — | Cross-check tap paths in `flows.md` against §2 | **Resolved.** Cross-checked during revision 02b: `flows.md` tap counts updated, §4 rows aligned with this map |
| G-21 | PR-01–06, ST-02 | `/settings/profile` → `/me` is a client-side hand-off; offline/PWA behaviour unverified (D-4) | S-ME | P5 verification (already D-4) | **Unchanged:** P5 verification (D-4) |
| G-22 | NOTE-01 | The Bills & dates tab's due-count badge goes with the tabs. The Home tab badge counts only overdue money (bills, card dues); overdue dates/birthdays get no badge, only an Attention row | S-HOME Attention groups 1, 4 | Informational; confirm the badge rule | **Confirmed.** The Home badge counts overdue bills and card dues (from Money › Bills & dues); overdue dates/birthdays get a Needs-you row only (`navigation.md` §1) |
| G-23 | MON-04 | Money "+" per-section buttons (preset kind, hidden on Cash once cash exists) aren't mentioned; S-MONEY lists one "Add" with kinds. Also unstated whether adding a bank account or credit card from Money still uses the minimal variant (C-U10) or the full F-BANK / F-CARD-CREDIT | S-MONEY header Add → F-HOLDING / F-BANK / F-CARD-CREDIT | Specify section-level add and the form used | **Resolved.** Section Adds kept with preset kinds (Cash hidden once cash exists); bank/card adds from Money keep the existing minimal form, then the detail links to the full form (C-U10 unchanged) |
| G-24 | PW-08 | Desktop row details "masked password dots" and lg "last used" column are not in the new row anatomy | S-VAULT[logins] row | Confirm drop (dots carry no information) or keep "last used" as subtitle | **Resolved.** Masked dots dropped (no information); "last used" shown as subtitle when sorted by Last used |

---

## 4. Completeness verification

Method: a Python script (run in the session scratchpad, not committed) extracted every ID matching
`^| (SHELL|HOME|LK|ST|PW|CT|PR|SH|DOC|FILE|NOTE|REM|VEH|REL|MON|BANK|DEB|CRD|SCAN)-NN |` from the table rows of `function-catalogue.md` and of this file,
then compared the two sets and counted duplicates.

Result (re-run after revision 02b, 2026-12-04):

```
catalogue rows: 436 (unique 436)
preservation-map rows: 436 (unique 436)
in catalogue, missing from map: none
in map, not in catalogue: none
duplicate rows in map: none
catalogue IDs mentioned in screens.md (ranges expanded): 436 / 436
RM items in rationale.md: 21; IDs referenced: 44; IDs whose map status is not RM (or Don't promise under RM-13): none
```

**Verdict: complete.** 436 catalogue IDs, 436 map rows, no gaps, no extras, no duplicates; every ID is hosted in `screens.md`. Every RM item (RM-1…RM-21) maps to its catalogue IDs with the matching status.

**Verified vs assumed.** Verified: ID completeness, RM coverage, and each row against the screen's Hosts line and body in `screens.md` (a second script expanded every Hosts range, including wrapped lines; only LK-30 is unhosted, see G-1). Assumed: that `screens.md` text is the intended design where it is more specific than `navigation.md` (except G-3); no code was read for this map, so behaviour claims about today's app come from the catalogue.
