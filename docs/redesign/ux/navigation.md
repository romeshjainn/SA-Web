# Navigation model

Phase: P2 Define · WP4 · Author: Senior UX Architect · Date: 2026-12-04
Screen IDs refer to `screens.md`. Routes refer to `information-architecture.md` §5.

## 1. Primary navigation by breakpoint

| | Phone (<768, designed at 375) | Tablet (768–1023) | Desktop (≥1024, designed at 1280) |
|---|---|---|---|
| Container | **Bottom tab bar**, 4 items, always visible except inside full-screen forms, the file viewer and the gate | **Navigation rail** (left, icons + labels), 4 items + search + New | **Sidebar** (collapsible to a rail, ⌘B / Ctrl+B; state persisted as today, SHELL-05/06) |
| Items | Home · Vault · Money · Search | Home · Vault · Money, with search as a field at the rail top | Search field (⌘K) · **New** button · Home · Vault · Money · footer: Settings · Lock · avatar |
| Capture | "+" FAB on **Home and Vault** (bottom-right, above the tab bar) | "New" button on the rail | "New" button in the sidebar + palette commands |
| Top bar | Screen title · privacy toggle · sync status · avatar | Title · privacy · sync · avatar | Content header: title · privacy · sync status (text) |
| Item detail | Full-screen page (`?id=` pushes), Back returns to the list | List-detail split in landscape; single pane in portrait | List-detail split (list ≈ 40%, detail ≈ 60%) |

**Rules**
- No "More" tab, no hamburger, no navigation drawer. Everything that used to be under More now sits in the Vault (type filters), in Money, or behind the avatar.
- **Tabs restore their own last URL.** Tapping Vault returns to the last Vault view and filter you used, and tapping the active tab again returns to its root and scrolls to the top
  (`/vault`, `/money`, `/`, `/search` with an empty query). That is what keeps "Vault → Logins → copy" at 2 taps once Logins is the last view.
- Tab bar items never perform actions (Apple HIG). The FAB is the only capture action.
- Tab badges are reserved for **overdue money** on the Home tab (count of overdue bills and card dues). Nothing else gets a badge.
- Safe areas: the tab bar, FAB, toasts and sheets clear `env(safe-area-inset-*)` and the Android gesture bar. Toasts sit above the FAB area and never cover it.

### Vault type filters (inside S-VAULT, not navigation)
Order follows the owner's frequency profile: **All · Logins · Cards · Documents · Bank accounts · Notes · Emails & phones · Bills & dates · Vehicles · Shared links**.
- Phone: a horizontally scrollable chip row **with a visible "All types" button at its end that opens a filter sheet listing every type** (so scrolling is never the only way to reach a chip).
- Tablet/desktop: chips wrap onto two lines when needed. No vertical facet column (keeps it from reading as a 13-item sidebar).
- Each chip shows its count. A chip with zero items still shows, with its own designed empty state (Apple: don't hide empty sections).
- "All" lists every type as **labelled sections**, in the same order, with expanded rows (no collapsed groups). It starts with a **My details** row.

## 2. Global search

### 2.1 Entry points
| Platform | Entry |
|---|---|
| Phone | Search tab (opens `/search` with the keyboard up: the one allowed mobile autofocus, because the user explicitly asked for it); search field at the top of Home (same destination) |
| Tablet / desktop | Search field at the top of the rail/sidebar; **⌘K / Ctrl+K** from anywhere; **`/`** from anywhere except while typing in a field or when a dialog is open (extends PW-03 and NOTE-04 to the whole app) |
| In-view filtering | Each Vault view has a **filter field** labelled "Filter <type>" (e.g. "Filter logins"). It narrows the current list only, and its placeholder makes that clear. Below the list it offers "Search everywhere for “q”" → `/search?q=` (one search location, NN/g) |

### 2.2 Behaviour
- **Scope: everything** by default. Type chips appear **with the results** (filter after). Choosing one sets `type=` in the URL.
- **Matching** (keeps today's engine rules): every token must match, accent-insensitive, numbers matched with spaces and dashes ignored, **full numbers matched** (not only the last four)
  while the result still displays the masked form.
- **Results** are grouped by type in Vault order, at most 5 per group with "Show all N <type>". On desktop the palette has "See all results" → `/search?q=`.
- **Each result row = the object's row anatomy, including its inline copy actions** (`interaction-rules.md` §3). Copy from a result calls `markAccessed`, so it feeds
  "recently used".
- **Commands** are mixed in after the objects: "Update balances", "Move money", "Add <type>", "Lock vault", "Turn privacy on/off", "Export backup",
  "Theme: dark/light/system", "Go to <settings section>". **Destructive commands are never offered** (no erase, delete account, revoke or sign out everywhere).
- **Privacy-safe snippets:** while privacy is on, a match in an S2–S4 field shows only "Matches <field label>". Amounts are **not indexed**, because searching by amount
  would leak S3. S1 values (password, CVV, recovery key) are **never indexed**.
- **Empty query (zero state):** Pinned (up to 4), then Recently used (up to 8, from `accessedAt`), then command suggestions (Add…, Update balances).
  **No query history** is stored or shown, so there is nothing to clear (HIG search privacy).
- **No results:** "Nothing matches “q”" + "Check spelling, or try a name, bank, tag, last 4 digits or a word from a note" + "Add “q” as a note"
  (prefills O-CAPTURE) + "Clear".
- **Locked or ready states:** search is unavailable while the vault is locked (gate). While the store is loading: skeleton rows, and input is accepted and run when ready.

### 2.3 Indexed fields (UI-composition rule: `components/layout/vault-search.ts` may be extended; it reads state only)
| Type | Indexed | Snippet rule (privacy on) |
|---|---|---|
| Login | name, URL/host, username, category, custom-field **labels**, notes | notes and custom values → "Matches notes" / "Matches <label>"; password never indexed |
| Card (credit/debit) | nickname, bank, network, tier, holder, **full number**, last 4 | number shown `•••• 4821` |
| Bank account | bank, nickname, type, holder, **joint holder**, **full account number**, IFSC, UPI, customer ID, branch | S2 masked |
| Document | title, type label, custom type, holder, issuer, **full number**, tags, set, type values, custom fields, **file names** | number masked; values → "Matches <label>" |
| Vehicle | make, model, variant, nickname, registration no., chassis, engine, policy no., insurer, **paper titles and file names** | chassis, engine and policy → masked |
| Note | title, body, URL, site, tags, category, checklist text | body and checklist → "Matches note text" (G1 #5) |
| Contact | value, label, note | shown (not sensitive) |
| Reminder (**new**) | title, note, type (bill/date/birthday), URLs, **attachment names** | amount never indexed |
| Holding (**new**) | name, kind ("wallet", "cash", "mutual fund", "stock") | amount never indexed |
| Share | recipient label, document titles | — |
| My details (**new**) | fact labels and aliases ("address", "DOB", "PAN", "blood group"…) | value masked per S4/S2 |
| Commands and settings | labels and synonyms | — |
Related-item titles stay indexed as today. Card statements are reached through their card.

### 2.4 Keyboard model (desktop and tablet with keyboard; follows the ARIA APG combobox)
| Key | In the search input / palette |
|---|---|
| ⌘K / Ctrl+K | Open or close the palette (toggle) |
| `/` | Focus search (outside text fields and dialogs) |
| ↓ / ↑ | Move the active result (`aria-activedescendant`; focus stays in the input) |
| → / ← | Move among the active result's inline actions (Copy username → Copy password → Open) |
| Enter | Open the active result (or run the focused inline action) |
| ⌘C / Ctrl+C with no text selected in the input | Copy the active result's **primary value** (password for a login, number for cards, documents and accounts, value for a contact) |
| Esc | Clear the query, or close the palette if it's already empty |
| ⌘Enter / Ctrl+Enter | Open in the full results page (`/search?q=`) |
The palette footer shows these hints. Shortcuts never replace visible buttons.

## 3. Quick add / capture (O-CAPTURE)
- **Entry:** FAB (phone, on Home and Vault), "New" (tablet/desktop), palette "Add…", empty states, `?new=` URLs.
- **Default sheet:** one multi-line text field ("Write a note or paste a link") with **Save**, plus a row of type buttons:
  **Note · Checklist · Link · Login · Card · Document · Bill · Date · More types…** (More types = Bank account, Vehicle, Email or phone, Wallet or investment, Birthday).
  Typing then Save creates a note (a URL becomes a link note, as NOTE-03 does today). **Checklist** turns the field into checklist lines (fixes B-P16).
  Any other type button opens that type's full form (F-*) with the typed text carried into its name field.
- **Context-aware:** on a filtered Vault view, the FAB opens that type's form directly (e.g. on Logins → F-LOGIN), and the form header has "Change type".
  The Bank accounts view's debit-card shortcut passes `account=`.
- **After save:** the new item's **detail opens** (fixes A-U14), except for quick notes, which stay in the sheet flow with the toast "Note added · Open".
- Phone: the capture sheet is a bottom sheet (one at a time). Type forms are full-screen pages. Desktop: a popover anchored to "New", and type forms open in the
  detail pane, or as a dialog from Home.

## 4. Item detail model
- **One template for every type** (`interaction-rules.md` §4): header → primary copy fields → secondary sections → files → related items → dates →
  management. The same order applies everywhere.
- **Phone:** full-screen page. The top bar has Back · title · **Edit** · ⋯ (pin, share, download, delete). Edit replaces the detail with a full-screen form
  (`&edit=1`, pushed). Saving returns to the detail. Back with unsaved changes → neutral "Discard changes?".
- **Desktop/tablet landscape:** split view. The detail pane has the same header. Edit turns the pane into the form (no dialog over a pane).
  Opening another row while dirty → "Discard changes?".
- **Never sheet-on-sheet.** Small scoped tasks (mark paid, share link, link picker, filters) are one sheet or dialog above the detail. Anything longer is a page.
- **Same detail in two contexts:** a bank account or credit card opened from Money shows the same detail, inside Money (`/money?id=`). Opened from the Vault or a link,
  it uses its canonical route.

## 5. Settings, account, lock, privacy
| Control | Phone | Desktop |
|---|---|---|
| **Privacy toggle** (R-PRIV §3.9) | Top bar on every screen: eye icon + short state label ("Hidden" / "Shown") | Content header, same control with label |
| Avatar / account menu (O-ACCOUNT-MENU) | Top bar right: My details · Settings · **Lock vault** · Sign out | Sidebar footer |
| Lock vault | Account menu (2 taps) + palette "Lock vault" | **Sidebar footer button** (1 click) + palette |
| Settings | Account menu → Settings | Sidebar footer |
| Theme | Settings › Appearance + palette command (removed from the top bar: C-U30) | same |
| Sync status | Top-bar icon. Tapping it shows status and actions (retry, sign in again) | Content header with text label |
| Install app | Settings › Offline (+ login screen) | same |

Settings appear in exactly one place each. Delete account is only in Settings › Data & backup › Danger zone, next to Erase vault (R-DEST "one place").

## 6. Android back order (innermost first; one press = one step)
1. Soft keyboard (system)
2. Open menu, popover, select or tooltip
3. **Confirm dialog** → closes it **without acting** (R-DEST)
4. Full-screen file viewer
5. Bottom sheet (capture, mark paid, share, filters, link picker). A dirty capture sheet → "Discard draft?"
6. Selection mode (Documents) → exits selection
7. Edit form → back to detail, with the discard guard if dirty
8. Detail → list (the list's scroll position and filter are restored)
9. Non-root state of a tab: Search with a query → clears the query; Vault on a type filter → **does not** step through filters (they replace history), so it goes straight to the previous screen
10. Tab root other than Home → **Home**
11. Home → "Press back again to exit", then exit within 2 s (SHELL-30 kept)
Gate screens: recovery → password screen → exit (LK-16 kept).

## 7. Deep links
See `information-architecture.md` §5.3. Shell rules:
- A deep link into a detail opens the list **and** the detail. On phone, Back from it goes to the list (a synthetic parent entry is inserted), not out of the app.
- A deep link that arrives while locked is held through unlock, then restored.
- Unknown `id` → list + toast, `id` removed (never another item selected).

## 8. Shell-level states
| State | Phone | Desktop | Behaviour |
|---|---|---|---|
| **Locked** | Gate screen (S-LOCK) replaces the shell; no tab bar | Same, centred | Re-masking happens on lock (R-PRIV §3.4). Pending deep link held |
| **Store loading** | Destination skeleton chosen by **exact route** (fixes B12): list rows, Money sections, Home groups | Same in each pane | Tab bar active. Search accepts input |
| **Offline** | Sync icon shows "Offline · N pending". A one-line banner appears **only** on screens whose actions need a connection (Shared links, share sheet, Settings › Security sessions, sign out) | Same | Everything else works offline (store is local). Server-only buttons are disabled with a reason ("Needs a connection") |
| **Sync failed** | Sync icon shows the failed state. Tapping it → retry | Same | Live region announces it |
| **Session ended** (revoked / expired) | Full-screen S-SESSION-ENDED replaces the content (two messages kept, SHELL-38) | Same | "Sign in again" |
| **Vault load failed** | S-LOAD-FAILED ("You're offline" / "Couldn't load your vault" + Try again) | Same | — |
| **Empty vault** | Home shows a welcome block with capture types (+ "Add sample data" link to Settings › Data) | Same | Vault chips show empty states |
| **App update available** | Persistent toast (PWA reload / Android restart) | Same | Unchanged (SHELL-45/46) |
| **Undecryptable / conflict / write-failed** | Toasts as today (SHELL-22–24) | Same | — |
| **Route error / not found** | S-ERROR / S-NOT-FOUND with "Go to Home" (renamed from "Go to dashboard") | Same | — |
