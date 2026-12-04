# Navigation model

Phase: P2 Define · WP4 · Author: Senior UX Architect · Date: 2026-12-04 · **Revised 2026-12-04 (brief 02b; G2 propagation and navigation authority, brief 04 S2)**
Screen IDs refer to `screens.md`. Routes refer to `information-architecture.md` §5. Bracketed tags cite the finding a revised rule answers (`rationale.md` § Revision log).

**This file is the single navigation authority**: destinations and how each is reached (§1, §1.1), search access (§2.1), capture entry (§3), detail model (§4), settings and
account entry (§5), Back and history on every platform (§6), deep links (§7) and shell states (§8). Other files point here instead of restating these rules. Breakpoint
behaviour of non-navigation regions is in `responsive-behavior.md`; the detailed search spec is `screens/search.md`.

## 1. Primary navigation by breakpoint

| | Phone (<768, designed at 375, works at 320; other regions per breakpoint: `responsive-behavior.md`) | Tablet (768–1023) | Desktop (≥1024, designed at 1280) |
|---|---|---|---|
| Container | **Bottom tab bar**, 4 items, always visible except inside full-screen forms, the file viewer and the gate | **Navigation rail** (left, icons + labels), 4 items + search + New | **Sidebar** (collapsible to a rail, ⌘B / Ctrl+B outside text fields; state persisted as today, SHELL-05/06). Auto-collapses to the rail at 1024–1279 while a detail is open [LD-01] |
| Items | Home · Vault · Money · Search | Home · Vault · Money, with search as a field at the rail top | Search field (⌘K) · **New** button · Home · Vault · Money · footer: Settings · Lock · avatar |
| Capture | **Home:** a labelled "Add" button in the thumb zone, left-aligned above the tab bar (not floating over any list's action column). **Vault views:** a labelled **"Add"** button in the top bar whose name is "Add <type>" ("Add password") [R4, TT-03] | "New" button on the rail | "New" button in the sidebar + palette commands; Vault views also show "Add <type>" in the list header |
| Top bar | Screen title · Add (Vault views) · **Privacy switch** ("Privacy on/off") · sync status · avatar | Title · privacy · sync · avatar | Content header: title · privacy · sync status (text) |
| Item detail | Full-screen page (`?id=` pushes), visible ‹ Back returns to the list | List-detail split in landscape; single pane in portrait | List-detail split (list ≥ 375 px, detail the rest) |

**Rules**
- No "More" tab, no hamburger, no navigation drawer. Everything that used to be under More now sits in the Vault (type views), in Money, or behind the avatar.
- **Tabs restore their own last URL.** Tapping Vault returns to the last Vault view and filter you used; tapping the active tab again returns to its root and scrolls to
  the top (`/vault`, `/money`, `/`, `/search` with an empty query). Tap counts in `flows.md` are given for both "last view = this type" and "last view = another type" [critique 4.9].
- Tab bar items never perform actions (Apple HIG). Capture is a labelled button on Home and the top-bar Add in Vault views.
- **Tab bar semantics** [NV-01]: `nav` "Main" with four links, `aria-current="page"` on the active one. Badges are reserved for **overdue money** on the Home tab (overdue bills
  and card dues, counted from Money › Bills & dues); the count is part of the link name ("Home, 2 overdue bills"). Overdue dates and birthdays get a Needs-you row, no badge (G-22).
- Safe areas: top bar `safe-area-inset-top`; tab bar, toasts and sheets clear `safe-area-inset-bottom` and the Android gesture bar; landscape clears left/right insets [NV-04].
  Toasts sit directly above the tab bar and push the list's bottom padding so they never cover row actions (`interaction-rules.md` §8).

### 1.1 How each destination is reached (all platforms)
"Dashboard" in code and older docs means **Home** (`/`; the Android back code calls it `DASHBOARD_PATH`, `lib/native/back-navigation.ts:3` [verified]). The UI says "Home" everywhere
(S-ERROR's button is "Go to Home").

| Destination | Phone | Tablet / desktop | Also reached from | Back from its root |
|---|---|---|---|---|
| **Home** (dashboard) `/` | Home tab (first). App start and unlock land here unless a URL is being restored | Sidebar/rail "Home"; brand link | Every "Go to Home" (errors, not found, T3 end state) | Android: double press to exit (§6.2 step 11). Never a further screen |
| **Search** `/search` | Search tab (last); keyboard up | Search field at the top of the sidebar/rail; ⌘K / Ctrl+K palette; `/` outside Vault views (§2.1) | "Search everywhere for “q”" from a Vault filter; "See all results" in the palette | Back returns to the screen Search was opened from (§6.1 row "Open Search") |
| **Vault** `/vault` + type views | Vault tab; reopens the last-used view (first visit: All) | Sidebar/rail "Vault" | Home Quick access rows (open the item's detail in its view); search results; "Go to <view>" commands; related-item links; notifications | Non-Home tab root → Home (§6.2 step 10) |
| **Documents** `/documents` | Vault tab → **Documents** chip (Vault remembers it, so usually 1 tap). Vehicle papers are a Documents filter (`filter=vehicle-papers`, G1 #9) | Same, in the sidebar's Vault | "Go to Documents" command; pinned documents on Home; search; document links and shares (D-SHARE → its documents) | Detail → Documents list → Home |
| **Money** `/money` | Money tab | Sidebar/rail "Money" | Home money line and "Update balances"; Needs-you bill rows and "Show all" (`/money#due`); Cards view's "Next bill" header link; "Go to Money" / "Go to Bills & dues" / "Update balances" / "Move money" commands; SMS toast "View"; Mark paid follow-up "Update <account> balance" | Non-Home tab root → Home |
| **Bills & dues** `/money#due` | Section of Money (anchor) | Same | Needs you; legacy `/notes/dates?filter=bills` and bill-reminder ids render here (`information-architecture.md` §5.2) | As Money |
| **My details** `/me` | Vault chip "My details"; account menu | Sidebar avatar menu | Search ("PAN", "address"); Vault All first row | Page → previous screen |
| **Settings** `/settings` | Avatar (top bar) → account menu → Settings; then index → section page | Sidebar footer "Settings"; two-pane index · section | "Go to <settings section>" commands; Sync status "Sign in again"; the `/settings/profile` legacy path hands off to `/me` | Section → index → previous screen (Settings is not a tab, so it pushes) |

### Vault type views (inside S-VAULT, presented as filters, addressed as routes)
Order follows the owner's frequency profile: **All · My details · Passwords · Cards · Documents · Bank accounts · Notes · Emails & phones · Dates · Vehicles · Shared links**.
"Passwords" is the owner's word (route `/passwords`, screen ID `S-VAULT[logins]` unchanged) [IA-01]. "Dates" holds dates and birthdays only; bills live in Money [R1].
- **Phone (one chip row, ≤ 3 chrome rows)** [R2, CH-02, CH-03, FP-18]: a fixed **"All types"** button at the start of the row (outside the scroller; opens O-FILTERS' type list
  with every type and its count), the scrollable type chips, and a fixed **"Filters · N"** button at the end (outside the scroller; opens the view's filters and sort in
  O-FILTERS, N = active filters). There is **no second chip row**. Chips with zero items are **left out of the phone row** but stay in the "All types" list with their count, empty state and Add
  [usability risk 9].
- Tablet/desktop: chips wrap onto two lines when needed, zero-count chips included. Active view filters show as removable chips next to "Filters · N". No vertical facet column.
- Type chips are **links** (`aria-current`), kind chips are a radio group, filters live in O-FILTERS (`interaction-rules.md` §2.2) [CH-01].
- **"All" is a capped overview** [R2; usability risk 1]: My details row · Pinned (all pins) · then one section per non-empty type in the order above, each with its **3 most
  recently used** items and **"All 42 passwords"** (which sets the chip). Wallets, cash and investments are not in the Vault (Money only, Q-8).
- **Default view:** the first visit opens All; afterwards Vault opens on the last-used view.
- **My details** is a chip (a link to `/me`) so the phone has an obvious entry outside the avatar menu [R9].

## 2. Global search

### 2.1 Entry points [R6, IA-02]
| Platform | Entry |
|---|---|
| Phone | **Search tab** only (opens `/search` with the keyboard up when the query is empty, because the user explicitly asked for it; a restored query keeps the keyboard down, `screens/search.md` §11 D-S6). **Home has no search field** (decision on the Home/Search duplication; the alternative is P5 test hypothesis H-1, `rationale.md` §4) |
| Tablet / desktop | Search field at the top of the rail/sidebar; **⌘K / Ctrl+K** from anywhere except while a dialog or sheet is open; **`/`** per the rule in `interaction-rules.md` §9 (in a Vault view it focuses the view's filter; elsewhere it opens search; never inside text fields, composite widgets or dialogs; can be turned off, D-8) [G-3, KB-01] |
| In-view filtering | Each Vault view has a **filter field** labelled "Filter <type>" ("Filter passwords"), with a filter icon distinct from the search icon. It narrows the current list. **When it has ≤ 3 local matches or none, global results appear inline at the top of the list** under "Elsewhere in your vault (N)", with the same row anatomy and inline copy, plus "Search everywhere for “q”" → `/search?q=` [R6] |

### 2.2 Behaviour → `screens/search.md` (authority)
**`screens/search.md` is the single source for search behaviour**: query handling and the URL rule (§3), matching (§4), ranking, the fixed group order with a single
**Top match** (§5, D-S1, replacing the earlier "Vault order only" wording and today's best-score group order), index coverage field by field (§6), result rows and the
no-amounts rule (§7, D-S5), result actions and commands (§8), zero, empty-vault, no-results, loading and locked states (§9). Navigation-level invariants kept here:
- **Scope: everything** by default; type chips filter after results appear.
- **Commands** are always the last group, never the default active row; **no destructive command** is ever offered (no erase, delete account, revoke, sign out everywhere).
- **No query history** is stored or shown. **Number-like queries are not written to the URL** (`screens/search.md` §3.5; owner question **Q-S1** pending); other queries
  use `q` with `replace`, so they survive lock and reload.
- Search is unavailable while locked (gate).

### 2.3 Indexed fields → `screens/search.md` §6 (single source)
The field-by-field coverage table (stored today, indexed today, indexable in the redesign, needs future logic, shown in results) lives in `screens/search.md` §6.
(The earlier summary table here listed "holder" for debit cards, but `DebitCard` has no holder field, `lib/types.ts:267-281`; removed rather than corrected, to keep one source.)

### 2.4 Desktop palette (O-SEARCH) → `screens/search.md` §10
A **modal dialog with a grid combobox** (Editing / Navigating modes; Enter on an item cell opens it, on an action cell runs it and the palette stays open; Esc clears,
then closes; ⌘Enter opens `/search`). Key navigation-level rules: **⌘K / Ctrl+K** opens and closes it (ignored while another dialog or sheet is open);
**⌘⇧C / Ctrl+Shift+C** copies the active row's **non-secret** primary value (username for a login, **never the password**); ⌘C / Ctrl+C keep their normal meaning [KB-05];
"Open" means the item, "Open site" the site [FP-1]; closing returns focus to the element focused before opening; from a dirty form, opening a result goes through O-DISCARD.
Full key table, roles and announcements: `screens/search.md` §10.

### 2.5 Phone search page (S-SEARCH) → `screens/search.md` §11
A plain page with a `search` landmark, not a combobox [SE-01]. **Back:** the first press closes the keyboard, the next leaves Search for the screen it was opened from
(Search is pushed, §6.1); the query is kept for the next visit (subject to the URL rule above). Opening a result pushes the detail; Back returns to the results with
query, chip and scroll restored.

## 3. Quick add / capture (O-CAPTURE)
- **Entry:** Home's "Add" button (phone), "New" (tablet/desktop), palette "Add…", empty states, `?new=` URLs. In a Vault type view, the top-bar **"Add"** opens that type's
  form directly ("Add password" → F-LOGIN); in Vault All it opens O-CAPTURE's type picker [R4].
- **Default sheet:** one multi-line text field ("Write a note or paste a link") with **Save**, plus a row of type buttons:
  **Note · Checklist · Link · Login · Card · Document · Bill · Date · More types…** (More types = Bank account, Vehicle, Email or phone, Wallet or investment, Birthday).
  Typing then Save creates a note (a URL becomes a link note, as NOTE-03 does today). **Checklist** turns the field into checklist lines (fixes B-P16).
  Any other type button opens that type's full form (F-*) with the typed text carried into its name field.
- **Context-aware:** the form header has "Change type". The Bank accounts view's debit-card shortcut passes `account=`. **Cards with kind = All:** the form page starts with a
  two-option choice, Credit card / Debit card; with a kind chip on, that form opens directly [FP-17].
- **After save:** the new item's **detail opens** (fixes A-U14), except for quick notes, which stay in the sheet flow with the toast "Note added · Open".
- Phone: the capture sheet is a bottom sheet (one at a time). Type forms are full-screen pages. Desktop: a popover anchored to "New", and type forms open in the
  detail pane, or as a page when launched from Home.

## 4. Item detail model
- **One template for every type** (`interaction-rules.md` §4): header (with context) → primary copy fields → alerts → secondary sections → files → related items → dates →
  management. The same order applies everywhere.
- **Phone:** full-screen page. The top bar has ‹ Back · title · **Edit** · ⋯. Edit replaces the detail with a full-screen form (`&edit=1`, pushed). Saving returns to the detail.
  Back with unsaved changes → neutral "Discard changes?".
- **Desktop/tablet landscape:** split view. The detail pane has the same header. Edit turns the pane into the form (no dialog over a pane). Opening another row while dirty →
  "Discard changes?". Enter on a row moves focus to the pane; Esc / "Back to list" returns it to the row [KB-07].
- **Never sheet-on-sheet.** Small scoped tasks (mark paid, share link, link picker, filters) are one sheet or dialog above the detail. Anything longer is a page.
- **Same detail in two contexts:** a bank account, credit card or **bill reminder** opened from Money shows the same detail inside Money (`/money?id=`, header "Money › …").
  Opened from the Vault, a link or a notification, it uses its canonical route (bill reminders keep `/notes/dates?id=`, rendered in Money context; IA §5.3).
- **Deleted elsewhere while open:** stay, replace the content with the message + Back to list (`interaction-rules.md` §4) [ST-05].

## 5. Settings, account, lock, privacy
| Control | Phone | Desktop |
|---|---|---|
| **Privacy switch** (R-PRIV §3.9) [SR-05] | Top bar on every screen: switch "Privacy mode", visible state "Privacy on" / "Privacy off". **Applies to this device only** (G2 #3; `privacy-security.md` §2) | Content header, same control |
| Avatar / account menu (O-ACCOUNT-MENU) | Top bar right: **Lock vault** (first) · My details · Settings · Sign out | Sidebar footer |
| Lock vault | Account menu (2 taps) + palette/Search command "Lock vault" | **Sidebar footer button** (1 click) + palette |
| My details | **"My details" chip in the Vault** + account menu + search ("PAN", "address") [R9] | Same + sidebar avatar |
| Settings | Account menu → Settings | Sidebar footer |
| Theme | Settings › Appearance + palette command (removed from the top bar: C-U30) | same |
| Single-key shortcuts | — | Settings › Appearance (device-local, D-8) |
| Sync status | Top-bar icon (moves into the avatar menu at 320 px). Tapping it shows status and actions (retry, sign in again). Going offline / back online is announced [ST-03] | Content header with text label |
| Install app | Settings › Offline (+ login screen) | same |

Settings appear in exactly one place each. Delete account is only in Settings › Data & backup › Danger zone, next to Erase vault (R-DEST "one place").
Account metadata (member since, vault ID) is shown in the Settings index's account block, not in My details [R9].

## 6. History and Back, per platform [NV-02, NV-03, FP-13]

**Owner decision G2 #8 (binding):** double-press to exit exists **only on Home**. Back from any sub-screen goes to the previous screen and **never closes the app unexpectedly**.

### 6.0 How Back works today [verified]
| Fact | Evidence |
|---|---|
| The Android back handler is installed only in the **native Android (Capacitor) app**; the installed PWA and mobile browsers use the browser's own history Back | `components/layout/android-back-handler.tsx:15` (`isNativeAndroid()`), mounted in `app/layout.tsx:51` |
| Order: (1) close the top open overlay (`dialog`, `alertdialog`, `menu`, `listbox` with `data-state="open"`, or fullscreen) by sending Escape; (2) else the most recently registered component handler; (3) else, at `/` or `/login`, request exit; (4) else go back in history | `lib/native/back-navigation.ts:9,47-57,79-90` |
| Exit needs a **second press within 2 s**; the first shows the toast "Press back again to exit" | `back-navigation.ts:4,72-77`; `android-back-handler.tsx:25-28` |
| History Back goes to the previous entry **with a different pathname**, skipping same-path entries (so `/passwords?id=x` → Back skips `/passwords`), and stops at `/login` and `/index.html` | `back-navigation.ts:8,36-45` |
| With no earlier entry, Back **replaces with Home** instead of exiting | `back-navigation.ts:59-66`; `android-back-handler.tsx:24` |
| Components can claim Back while a mode is active (Documents selection mode; gate recovery → password) | `useBackHandler`, `back-navigation.ts:24-34`; `components/documents/documents-view.tsx:189-192`; `components/lock/vault-gate.tsx:77-81` |

Consequence for the redesign: because the default skips same-path entries, the detail, edit and sub-form steps below (which change only the query string) must be handled by
**component back handlers** (`useBackHandler`, as selection mode does today) that step back exactly one screen. This needs no change to `lib/native/back-navigation.ts`.

### 6.1 History model (all platforms)
| Navigation | History operation |
|---|---|
| Tab switch to Home, Vault or Money | **`replace`** the current entry with the target tab's restored URL. Back never walks into another tab's history |
| **Open Search** (Search tab on phone, `/search` from "Search everywhere" or "See all results") | **push**, so Back returns to the screen Search was opened from. Switching from Search to another tab replaces the Search entry. (Clarifies the earlier conflict between "tab switch = replace" and "Search Back leaves for the previous screen") |
| Vault type chip, kind chip, filter, sort, search query | `replace` |
| Open detail | **push** on phone and tablet portrait; `replace` in the desktop/landscape split (Back doesn't walk through every row clicked) |
| Open edit form (`edit=1`) | push |
| Sub-form from a form (e.g. F-BANK from F-CARD-DEBIT) | push; returning pops |
| Settings, settings section, My details, Update all | push (they are routed pages, not tabs) |
| Deep link into a detail (phone) | A synthetic list entry is inserted beneath it, so Back goes to the list, not out of the app |
| Sheets, dialogs, palette, file viewer, and full-screen overlay pages without a route (O-SHARE and O-LINK-PICKER on phone, the T3 page: no URL may start a destructive flow, IA §5.1.6) | No history entry (the Android back handler closes them; see §6.3 for the PWA) |
| **Invariant (phone)** | Below any non-Home tab root there is Home. Back from a tab root other than Home always lands on Home, never outside the app. In the Capacitor app this already holds through the Home fallback (§6.0); in the installed PWA it needs a Home entry beneath tab roots [assumed mechanism; `technical/architecture.md` decides, P5 check] |

### 6.2 Android app (Capacitor): back order, innermost first; one press = one step
0. **Busy operation** (O-SHARE encrypting/uploading, O-EXPORT, O-RESTORE, T3 erasing/deleting, unlock in progress): Back does nothing and announces "<Creating link / Exporting / Erasing>… Please wait". Esc on desktop behaves the same [FP-13]
1. Soft keyboard (system)
2. Open menu, popover, select or tooltip
3. **Confirm dialog** → closes it **without acting** (R-DEST)
4. Full-screen file viewer
5. Bottom sheet or full-screen overlay page (capture, mark paid, filters, pins; O-SHARE and O-LINK-PICKER on phone; the T3 page → back to Settings › Data & backup). A dirty capture sheet → "Discard draft?"
6. Selection mode (Documents) → exits selection
7. Edit form → back to detail, with the discard guard if dirty (a sub-form returns to its parent form with the parent's draft kept)
8. Detail → list (the list's scroll position and filter are restored)
9. Pushed page (Settings section → Settings index → previous screen; My details, Update all → previous screen)
10. Search with the keyboard closed → the screen Search was opened from (the query is kept for the next visit; Back does not spend a press clearing it) [SE-01]
11. Tab root other than Home (Vault, Money) → **Home**
12. **Home only:** "Press back again to exit" (announced politely), then exit on a second press within 2 s (SHELL-30 kept; **owner decision G2 #8**) [NV-03]. No other screen ever exits on Back.
Gate screens: recovery → password screen → exit (LK-16 kept). The lock screen is the only screen outside Home where Back can leave the app, as today.

### 6.3 Installed PWA on Android, desktop browser, iOS standalone PWA
- **Installed PWA and mobile browser on Android:** the system Back is the browser's history Back (§6.0). Steps 7–11 hold through §6.1's history model. Leaving the app happens
  only by pressing Back at Home (the browser's own behaviour; there is no double-press there, because the exit toast exists only in the native app). Open overlays (steps 2–5)
  have no history entry, so a Back press with a sheet open would navigate the page underneath: **open question N-1** (default: phone-width overlays add a transient history
  state, with no URL change, so Back closes them first; P5 check).
- **Desktop browser:** Back and Forward follow §6.1's history; the Android steps don't apply. Esc closes overlays (step 2–5 equivalents).
- **iOS standalone PWA** (no system Back): **every non-root screen shows a visible ‹ Back** (detail, edit form, sub-form, settings section, My details, Update all, T3 page,
  share page, Search when pushed). No flow depends on edge-swipe history.

## 7. Deep links
See `information-architecture.md` §5.3. Shell rules:
- A deep link into a detail opens the list **and** the detail. On phone, Back from it goes to the list (§6.1).
- A deep link that arrives while locked is held through unlock, then restored.
- Unknown `id` → list + toast, `id` removed (never another item selected).

## 8. Shell-level states
| State | Phone | Desktop | Behaviour |
|---|---|---|---|
| **Locked** | Gate screen (S-LOCK) replaces the shell; no tab bar | Same, centred | Re-masking happens on lock (R-PRIV §3.4). Pending deep link held. **Unsaved form data is discarded** (G2 #2) and a notice says so after unlock; **pending undos become final** (`privacy-security.md` §6–§7; `interaction-rules.md` §7.2) [FP-2, UN-04]. Focus and announcements per `interaction-rules.md` §13 [ST-02] |
| **Store loading** | Destination skeleton chosen by **exact route** (fixes B12): list rows, Money sections, Home groups | Same in each pane | Tab bar active. Search accepts input. Skeletons `aria-hidden`, container `aria-busy` |
| **Offline** | Sync icon shows "Offline · N pending" and the change is announced. A one-line banner appears **only** on screens whose actions need a connection (Shared links, share page, Settings › Security sessions, sign out) | Same | Everything else works offline (store is local). Server-only actions stay **focusable `aria-disabled`** with visible reason text ("Needs a connection") [ST-01] |
| **Sync failed** | Sync icon shows the failed state. Tapping it → retry | Same | Live region announces it |
| **Session ended** (revoked / expired) | Full-screen S-SESSION-ENDED replaces the content (two messages kept, SHELL-38) | Same | "Sign in again". Pending undos are lost |
| **Vault load failed** | S-LOAD-FAILED ("You're offline" / "Couldn't load your vault" + Try again) | Same | — |
| **Empty vault** | Home shows a welcome block with capture types (+ "Add sample data" link to Settings › Data) while there are no passwords, cards or documents [FP-29] | Same | Vault chips show empty states |
| **App update available** | Persistent toast (PWA reload / Android restart) | Same | Unchanged (SHELL-45/46) |
| **Undecryptable / conflict / write-failed** | Toasts as today (SHELL-22–24); a lost edit also shows the detail-header notice (`interaction-rules.md` §4) | Same | — |
| **Route error / not found** | S-ERROR / S-NOT-FOUND with "Go to Home" (renamed from "Go to dashboard") | Same | — |
