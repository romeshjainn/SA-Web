# Screens and overlays

Phase: P2 Define · WP4 · Author: Senior UX Architect · Date: 2026-12-04 · **Revised 2026-12-04 (brief 02b; G2 propagation, brief 04 S2)**; bracketed tags cite the finding (`rationale.md` § Revision log)
Every screen and overlay in the recommended architecture has an ID. The "Hosts" line lists the catalogue IDs (`function-catalogue.md`) the screen
is responsible for, so the preservation map can be built from it. Where a function is merged or removed, the line says so, and `rationale.md` §5 lists it for
owner approval.

## Conventions

**ID prefixes:** `S-` screen (has a route), `D-` object detail (template variant, opened with `?id=`), `F-` form (create/edit), `O-` overlay
(sheet, dialog, popover or palette; no route of its own).

**Sensitive classes (R-PRIV):** S1 secrets · S2 identifiers · S3 money · S4 personal records. "Mask" means the value follows the global privacy mode.
S1 always starts masked.

**Standard states** (every list screen has these unless the screen says otherwise):
- **Loading:** a skeleton of that screen's real row anatomy (never a generic spinner). It is picked by exact route (B12).
- **Empty:** one sentence saying what this type is for + the type's add action. No illustration-only states.
- **No results:** in Vault views, global matches appear inline first ("Elsewhere in your vault"), then "Nothing matches “q” here" + Clear filters + "Search everywhere" [R6].
- **Error:** inline message + Try again. The rest of the screen stays usable.
- **Offline:** works (the store is local). Server-dependent actions stay focusable (`aria-disabled`) with the visible reason "Needs a connection" [ST-01].
- **Locked:** the gate replaces the shell. Reveals reset. Unsaved form data is discarded and reported after unlock (G2 #2); pending undos become final [FP-2, UN-04]. Behaviour and wording: `privacy-security.md` §6–§7.
- **Titles:** every state has a unique page title and `h1` (`interaction-rules.md` §12) [KB-08]. Focus per `interaction-rules.md` §13.

**Phone vs desktop:** phone = single pane, full-screen detail and forms, bottom sheets for scoped tasks. Desktop = list-detail split, forms in the
detail pane, dialogs or popovers for scoped tasks. Only screen-specific differences are listed.

---

## 1. Shell and system

### S-SHELL — App frame
- **Purpose:** carry navigation, global status and feedback around every unlocked screen.
- **Content priority:** (phone) top bar: title · "Add" (Vault type views; name "Add <type>") · **Privacy switch** · sync icon · avatar; content; Home's left-aligned "Add"
  button; bottom tab bar. (desktop) sidebar: search · New · Home · Vault · Money · footer Settings, Lock, avatar; content header with privacy switch and sync text.
- **Actions:** switch destination; privacy switch; open account menu; open search; capture.
- **R-PRIV:** privacy state always visible as a switch "Privacy mode" with "Privacy on/off" text [SR-05]; it applies to **this device only** (G2 #3, `privacy-security.md` §2). Toggling announces the exact effect through a live region (`interaction-rules.md` §6).
- **States:** see `navigation.md` §8.
- **Hosts:** SHELL-01 (title, RomOS branding), SHELL-02 and SHELL-03 (**replaced** by the 4-item tab bar; nav sheet removed), SHELL-04–07 (sidebar, rail, ⌘B, brand link), SHELL-17,
  SHELL-19, SHELL-20, SHELL-22–36, SHELL-42–47, SHELL-49–54, LK-25, LK-26, LK-28, LK-29.

### O-ACCOUNT-MENU — Avatar menu
- **Content:** name · **Lock vault** (first) · My details · Settings · Sign out. With a U-timed delete still undoable, Lock and Sign out show "1 recent delete becomes final" [UN-04].
- **Behaviour:** Sign out asks a **neutral** confirm only when there are unsynced changes ("3 changes haven't synced. Sign out anyway?"). Offline: focusable, with the visible reason "Needs a connection".
- **Hosts:** SHELL-21, ST-01, LK-23 (entry), LK-27 (entry).

### S-SEARCH (phone, `/search`) and O-SEARCH (desktop palette)
- **Purpose:** E1 / J10. Find anything and act on it without opening it.
- **Jobs:** E1, E3, J3, J10.
- **Content priority:** input → (empty) Go to shortcuts, Recently used (5, frozen), suggested commands → (query) type chips → results grouped by type, with inline copy → **Commands** (last group, never the default row) [SE-02].
- **Primary actions:** inline copy on results; open a result; Open site on logins [FP-1]. **Secondary:** type chip; "Add “q” as a note"; run a command (incl. Generate password, Undo last change, Go to …) [G-4, G-12, UN-03].
- **R-PRIV:** S2 shown masked; S3 not indexed; S1 never indexed; S4 matches → "Matches <field>".
- **States:** empty query = zero state; no results (see `navigation.md` §2.2); loading = skeleton rows; locked = n/a (gate).
- **Phone vs desktop:** phone is a plain results page (`search` landmark, ordinary headed list, debounced count; Back closes the keyboard, then leaves) [SE-01]. Desktop is a
  **modal dialog with a grid combobox** (top-centre, ≈640 px; key model in `navigation.md` §2.4; stays open after inline actions) with a "See all results" route `/search?q=` that renders as a two-pane page [KB-04, FP-23].
- **Hosts:** SHELL-10–16 (SHELL-14 coverage **extended**), SHELL-51 (copy feeds recents), PW-03 and NOTE-04 (`/` generalised).

### O-CAPTURE — Quick capture and type picker
- **Purpose:** J14 (instant note, checklist or link) and J8 entry for every type.
- **Content:** text field (note or link) · Save · type row (Note, Checklist, Link, Login, Card, Document, Bill, Date, More types…).
- **Behaviour:** see `navigation.md` §3. A dirty draft on close → "Discard draft?" (neutral). Opened from Home's "Add", "New", the palette, or Vault All's "Add"; a Vault type view's "Add" skips the picker and opens that type's form [R4].
- **Phone vs desktop:** bottom sheet vs popover anchored to "New".
- **Hosts:** SHELL-08 (context-aware add), SHELL-09 (quick add menu; "Bill" keeps `?new=bill` semantics), NOTE-03 (quick capture: Enter saves, URL → link, inherits active filter), NOTE-21 (entry), B-P16 fix.

### Gate and auth screens
| ID | Purpose | Content priority / actions | States | Hosts |
|---|---|---|---|---|
| **S-GATE-LOADING** | Opening the vault | Skeleton + "Opening your vault…" | — | LK-01, LK-13 |
| **S-LOCK** | Unlock | Master password (**autofocus on every size**, G2 #1; RM-17 withdrawn) · page `h1` "RomOS is locked" · Unlock · "Forgot master password?" · "Finished here? Sign out" | Wrong password (inline, field cleared), rate-limit countdown **with the reason** ("Too many attempts. Try again in 24 s"), lock notices, offline chip | LK-02–08, LK-15, LK-16, LK-23 (entry) |
| **S-RECOVERY** | Reset with recovery key | Key · new password · confirm · Reset and unlock | No-key state; countdown | LK-09 |
| **S-SETUP** | First run | Password · confirm · strength · Create vault | — | LK-10 |
| **S-RECOVERY-KEY** | Save the key (S1) | Key in groups · Copy · Download · "I've saved it" → confirm group N | Can't be skipped; held across auto-lock | LK-11, LK-12 |
| **S-UNAVAILABLE** | Vault can't open | Reason · Try again · Sign out / Sign in | offline / network / corrupt / signed out | LK-14 |
| **S-LOGIN** `/login` | Sign in | Master password · Sign in · install app · notices from `?signedOut`, `?reset`, `?session` | First-sign-in setup (S-LOGIN-SETUP) | LK-17–22, LK-24, SHELL-48 (entry) |
| **S-LOGIN-SETUP** | Choose the sign-in password | Password · confirm · Back to sign in | — | LK-20 |
*LK-30 (no biometric unlock) is a recorded absence. Nothing is designed for it (FI-6).*

### System state screens
| ID | Purpose | Content / action | Hosts |
|---|---|---|---|
| **S-SESSION-ENDED** | Session revoked or expired | Two distinct messages (data removed / changes kept) · Sign in again | SHELL-38 |
| **S-LOAD-FAILED** | Vault couldn't load | "You're offline" or "Couldn't load your vault" · Try again | SHELL-37 |
| **S-ERROR** | Route error | "This section couldn't load. Your encrypted data is unaffected." · Try again · Go to Home | SHELL-39 |
| **S-NOT-FOUND** | Unknown route | "Page not found" · Go to Home | SHELL-40 |
| **S-GLOBAL-ERROR** | Root failure | Try again · Reload | SHELL-41 |

---

## 2. Destinations

### S-HOME — Home `/`
- **Purpose:** the shortest path to what I use most (E2) and what needs me (J4). Plus a money glance and capture.
- **Jobs:** E2, E3 (pinned/recent copy), J4, J5, J6, J14, E4 entry.
- **Content priority:** (1) Quick access: **Pinned · Primary bank account · Recently used** (two labelled sub-groups, ≤8, inline copy, order frozen while visible) · (2) Needs you:
  non-empty groups in fixed order (`information-architecture.md` §7.2) · (3) Money line: "Net after card dues" (S3, Show amount) + "Last changed 3 days ago" + Update balances ·
  (4) "Add" capture button (phone: left-aligned above the tab bar). **No search field** (the Search tab owns E1) [R6, R8, A18].
- **Primary actions:** inline copy; Mark paid on bill rows (trailing, labelled); Update balances; Add. **Secondary:** open item; "Show all" (bills → Money); Fix (security); Edit pins (O-EDIT-PINS).
- **R-PRIV:** S1 (copy only), S2 (masked numbers on quick-access rows), S3 (money line, bill amounts; single-value Show amount while privacy is on) [FP-4].
- **States:** empty vault → welcome block with capture types and a link to "Add sample data" (Settings › Data), shown while there are no passwords, cards or documents [FP-29];
  nothing needs you → "Nothing needs you"; nothing pinned or used yet → Quick access shows "Pin passwords, documents and notes to see them here" + 3 shortcuts (Passwords, Cards,
  Documents); loading → three skeleton blocks.
- **Phone vs desktop:** phone is one column in the order above. Desktop has two columns: left Quick access (rows), right Needs you + Money line. Search and New are in the sidebar.
- **Hosts:** HOME-01 (merged into Needs-you groups 1–2), HOME-02 (security group caption), HOME-03 (**replaced**: masked money line, no %), HOME-04, HOME-05 (card bills
  in Needs-you rows; full list in Money › Bills & dues; RM-6), HOME-06 (**removed**: per-page eye → global privacy), HOME-07 (group 6), HOME-08 (groups 2, 4), HOME-09 (**merged** into Quick access
  "recently used"; activity feed dropped, RM-6), HOME-10 (**removed**: category launcher → Vault chips), HOME-11 (empty state), HOME-12 (layout replaced), B4 fix (expiring group).

### S-VAULT — Vault library `/vault` and type views (one specification) [R2]
- **Purpose:** browse, filter and copy every stored object with one list model. *Details are copied here; amounts live in Money* (amount rule, IA §8).
- **Jobs:** E3, E5, J2, J3, J8, J13, J15.
- **The one specification (every type view):**
  1. **Top bar:** title = type name ("Passwords") · **Add** (name "Add <type>") · privacy switch · sync · avatar.
  2. **Filter field** "Filter <type>" (`/` focuses it) with global fall-through: ≤ 3 local matches or none → "Elsewhere in your vault (N)" inline at the top [R6].
  3. **One chip row:** fixed "All types" · scrollable type chips (links) · fixed "Filters · N" (O-FILTERS: the view's filters, kind and sort).
  4. **List:** sectioned, expanded, pinned first where the type supports pins; the type's one-line **summary sits in the first section header** (not an extra row).
  At 375 px rows 1–3 are the only chrome above the first item [a11y #6, FP-18]. Desktop: the same, with active filters shown as removable chips beside "Filters · N", and the
  type's summary repeated in the empty detail pane.
- **Allowed per-type extensions (closed list; anything else needs an architecture change):**
  | View | Extension |
  |---|---|
  | Passwords | Health summary in the first section header ("3 weak · 1 reused · 2 old", each a link to the "Weak or reused" filter); same-site section labels |
  | Cards | Kind radio group All · Credit · Debit (inside the chip row's place for this view on desktop; inside O-FILTERS on phone, with the active kind in the title "Cards · Credit") |
  | Documents | **Select** (selection mode) in the first section header; `#tag` syntax in the filter field; sets as stacked rows |
  | Notes | Inline quick capture as the first list row |
  | Emails & phones | Kind radio group All · Email · Mobile (as Cards) |
  | Dates | Notification line (web/PWA, B3) in the first section header |
  | Shared links | Tabs Active / History (panels) and the **Share documents** button in the first section header |
  | Vehicles | Header link "Driving licence" in the first section header |
- **"All" overview (`/vault`):** My details row · Pinned · per non-empty type: 3 most recently used + "All N <type>" (sets the chip). No full lists, no amounts [usability risk 1].
- **Primary actions:** inline copy (per row anatomy); open row; Add <type>. **Secondary:** filters, sort, the extension above.
- **R-PRIV:** per type (see each view). **No amounts on any Vault row or header** [R3].
- **States:** standard. Each type view has its own empty copy (below). "All" with an empty vault = Home's welcome block.
- **Phone vs desktop:** phone: list → full-screen detail. Desktop: list (≥375 px) + detail pane. With nothing selected, the pane shows the type's summary and the type's
  occasional tools (e.g. Passwords: health counts + **Generate password**) rather than a blank [G-4].
- **Hosts (All view):** HOME-10 replacement, DEB-01 (**replaced** by the Cards view kind chips), NOTE-01 (**replaced** by chips).

#### S-VAULT[logins] — Passwords, `/passwords`
- Extension: health summary in the first section header. Filters (O-FILTERS): All · Weak or reused · categories; sort Name / Last used. **Pinned section first** (expanded), then all
  passwords A–Z or by last used. **Same-site groups are expanded** (the shared host is a section label, not an accordion). Fixes A-U3.
- Row: monogram · name · username · host · health marker · **Username · Password** (word labels, 44 px) and, when a URL exists, **Open site** on a second line [FP-1, TT-02]. "Last used"
  is the subtitle when sorted by Last used; the old desktop masked-dots column is dropped (it carried no information) [G-24].
- Empty: "No passwords yet. Save a login so you can copy it in one tap." + Add password + Generate password. "Weak or reused" clear state kept.
- R-PRIV: S1 (copy only, never shown in the list).
- **Hosts:** PW-01–08, PW-09 and PW-10 (row), PW-11, PW-16–19, PW-37 (entry: empty state, desktop empty pane, Search command), PW-39.

#### S-VAULT[cards] — `/cards` (aliases `/credit-cards`, `/debit-cards`)
- Extension: kind radio group **All · Credit · Debit** (with counts). **No owed summary** (amount rule) [R3]. Section headers: "Credit cards · Next bill 25 Dec" (date only, links to
  Money › Bills & dues) and **"Debit cards · 1 expires soon · 1 expired"** (DEB-02's expiry stats) [G-6].
- Sections: Credit cards, Debit cards (with "All", both expanded).
- Row (two lines): bank · nickname · `•••• 4821` · status (Bill due in 5 days / Expired / Expires soon) / **action strip: Number · Expiry 12/28 ‖ CVV** (CVV separated; each copies without reveal) [TT-01].
- Add with kind All → the form starts with Credit card / Debit card [FP-17].
- Empty: "No cards yet. Scan a card to save its number and expiry." + Add credit card / Add debit card.
- R-PRIV: S2 number (masked), S1 CVV (copy only).
- **Hosts:** CRD-18 (notification landing), DEB-01 (replaced), DEB-02 (expiry stats in the Debit section header), DEB-03 (**carousel replaced** by list; card face kept in the detail header), DEB-14, CRD-01, CRD-02 (carousel replaced), CRD-19, CRD-20, B13 fix.

#### S-VAULT[documents] — `/documents`
- Extension: **Select** in the first section header; filter field with `#tag` syntax kept. Filters (O-FILTERS): Favorites · Due soon · Expired · Missing info · Vehicle papers · per type
  (only types with items) · tag; sort Most urgent / Recently updated / Name / Expiry.
- Sections: Expiring or missing info, Identity, Education, Health & insurance, Other, **Vehicle papers**. **All expanded** (fixes B-P13). Sets render as a stacked row
  that expands in place, with "Add to set".
- Row: thumbnail · title · holder/type · status (Expires in 12 days / Missing number / 2 files) · **Show number · Copy number** · favourite marker. Show stays on the row because reading
  a number aloud at a counter (J3) is as common as pasting it.
- Selection mode: bar with "N selected" · All · Clear · **Share** · **Delete** (T1 undo if ≤ 5 items, T2 confirm above 5; Q-5). Android Back exits selection.
- Empty: "No documents yet. Photograph an ID, policy or certificate to keep it with its number." + Add document.
- R-PRIV: S2 number; S4 values (not on rows).
- **Hosts:** DOC-01–04, DOC-05, DOC-06, DOC-07 (row reveal kept, now auto re-masking), DOC-08–11, DOC-21 (entry), DOC-35, DOC-37, SH-16 (bulk entry), VEH-10 view (vehicle papers group, B-P6).

#### S-VAULT[bank] — `/bank-accounts`
- Row (two lines): bank · nickname · type · Primary badge · `•••• 1234` / **action strip: Account no. · IFSC · All details** (copies the formatted block: bank, holder, account no.,
  IFSC, branch, and **the UPI ID when stored**, G2 #9; FP-25). The same block is used by D-BANK "Copy all details" and "Share details". **No balance** (amount rule) [R3].
- No extension. No carousel.
- Empty: "No bank accounts yet. Save one to copy its number and IFSC when someone needs to pay you." + Add bank account.
- R-PRIV: S2.
- **Hosts:** BANK-01 (header; the "Show balances" button is **removed** → global privacy; balances shown in Money), BANK-02 (**carousel replaced**), BANK-03 (fixes B13), BANK-05 (row action), BANK-15 (entry), BANK-19.

#### S-VAULT[notes] — `/notes`
- Extension: **inline quick capture as the first list row** (same component as O-CAPTURE's text field). Filters (O-FILTERS): views All / Pinned / Favorites, type, sort, archived,
  category, tags; active filters as removable chips (desktop). "Favorites" is labelled **"Starred"** in the UI so it doesn't collide with "Pin to Home" (field unchanged) [critique 4.8].
- Sections: Pinned, Other. Row: title · preview (**hidden while privacy is on**: "Preview hidden") · checklist rows: **the first 2 unticked items as checkboxes** (tickable from the list,
  as today) + "3 of 7" · tags · time. Inline: Pin, Star [G-17].
- Empty states: none yet / pinned / starred / archived / all archived (all kept).
- R-PRIV: S4 note content (G1 #5). With privacy on, checklist item text is hidden too ("2 items hidden"), and ticking from the list is unavailable until shown.
- **Hosts:** NOTE-02, NOTE-03 (inline), NOTE-04–13, NOTE-14, NOTE-25 (landing).

#### S-VAULT[contacts] — `/emails-mobile`
- Extension: kind radio group All · Email · Mobile. Sections Emails, Mobile numbers, with the primary first.
- Row: kind · value (shown) · label · Primary · "Used in N" · **Copy**.
- Empty: per kind. "Add mobile number" opens `new=phone` (fixes A-U5).
- **Hosts:** CT-01–05, CT-09 (entry), CT-12, CT-13.

#### S-VAULT[dates] — Dates, `/notes/dates` [R1]
- **Dates and birthdays only.** Bill-type reminders and card bills live in Money › Bills & dues; legacy bill URLs render there (IA §5.2).
- First section header: "N overdue · N today · N upcoming" and, on web/PWA, "Notifications for dates work in the Android app" (fixes B3). Filters (O-FILTERS): All · Due soon · Overdue ·
  Birthdays · Completed.
- Sections: Overdue, Today, Upcoming, Completed (collapsed by default).
- Row: title · when · repeats · attachments count · **Mark done** (trailing, labelled) [TT-04].
- Notification notice: Android only, when permission isn't granted.
- R-PRIV: none on rows (no amounts here).
- **Hosts:** REM-01–07 (dates and birthdays; the bill side of each is hosted by S-MONEY), REM-08 and REM-09 (Mark done / not done on dates), REM-19, REM-20 (notification landing; bills render in Money context), REM-21.

#### S-VAULT[vehicles] — `/vehicle`
- First section header: **garage summary** "1 renewal needs attention · 1 has dates not added" / "All papers up to date" (VEH-01) [G-7] + "Driving licence" link when a DL document
  exists → D-DOC (read-only from here: **Download only**, as today).
- Row: vehicle type · name · registration no. · most urgent renewal ("Insurance expires in 20 days" / "Papers up to date" / "Some dates not added") · **Copy reg. no.**
- Empty: "No vehicles yet. Keep RC, insurance and PUC together and see renewals on Home." (**no reminder promise**, fixes VEH-23/B2).
- **Hosts:** VEH-01, VEH-02, VEH-03 (entry), VEH-04 (**carousel replaced**), VEH-22, VEH-23 (copy fixed), VEH-24, DOC-34.

#### S-VAULT[shared] — `/shared`
- Extension: tabs Active / History (`tab=` in URL; arrow keys kept) and **Share documents** in the first section header ("2 active · 1 ending soon · 14 views").
- The **Shared links chip count = live (active) links**, as today's sidebar badge [G-13].
- Primary action: **Share documents** → document picker (multi-select documents) → O-SHARE. Fixes SH-02 (no dead end to Documents).
- Row: document icon · title / "N documents" · recipient · status badge · **Copy link** (active only).
- Server-check banner + Retry. Offline: banner "Link status can't be checked offline"; creating and revoking stay focusable with "Needs a connection".
- **Hosts:** SH-01, SH-02 (**replaced** by the in-place picker), SH-03–10, SH-15.

### S-ME — My details `/me` [R9]
- **Purpose:** J3 personal information in one **read-only view**: copy my address, DOB, PAN, Aadhaar, passport no., emails and phones. **Each row opens its source** for editing.
- **Content priority:** identity (name, DOB) · contact (primary email, mobile, alternate) · address (city, country, document address) · ID numbers (Aadhaar, PAN,
  passport, DL, voter ID, each with its source document) · other facts (blood group, father's name, nationality…) with source and confirmed/expired labels.
  **Account metadata (member since, vault ID) moved to the Settings index.**
- **Actions:** Copy on every fact; **open the source**: profile facts (name, DOB, city, country, primary email/mobile/alternate) → F-PROFILE (`/me?edit=1`); document-derived facts
  (address, gender, blood group, father's name, ID numbers) → the document's detail; contact facts → D-CONTACT.
- **Contract limits (G-18, kept consistent with what exists):** `Profile` has only name, email, phone, alternate phone, DOB, city, country (`lib/types.ts:20-31`), so address, gender
  and blood group **are edited in their source document**, not on My details (A-U20 resolved by routing, not by new fields). The profile email stays required with no "None"
  (A-U21 unchanged): offering "None" would depend on `updateProfile` accepting an empty email, which P5 must verify before it is promised.
- **Mismatch rule (B8 / F-2):** if the profile's primary email or mobile differs from the contact marked primary, the row shows the profile value with "Emails & phones marks
  <other> as primary" and **Make <other> primary** (the contact's existing make-primary path). Alternate phone has no contact-side primary concept; it is chosen in F-PROFILE as today.
- **R-PRIV:** S4 (DOB, address), S2 (ID numbers): masked, copy without reveal, per-value reveal.
- **States:** few facts → "Add your name and an ID document to fill this page" + links. Loading skeleton.
- **Entry points:** Vault chip "My details" (phone and desktop), Vault All's first row, account menu, search ("PAN", "address").
- **Phone vs desktop:** single column vs two columns (identity & contact | ID numbers & other facts).
- **Hosts:** PR-01–06 (profile; edit through F-PROFILE), PR-08 (facts, display), PR-09 (fallback, system), DOC-36 (owner-matched documents feed facts), CT-07 / B8 (primary email/mobile change goes through the contact's make-primary path, so profile and
  contact stay consistent).

### S-MONEY — Money `/money`
- **Purpose:** J6 how much I have; E4 update balances; **J5 every bill and due (the single bill list)**; investments.
- **Content priority:** (1) headline "Net after card dues" (S3, Show amount) + breakdown · (2) **Update all** (primary) · (3) **Bills & dues** `#due`: card bills + bill reminders,
  every status: Overdue · Due in 7 days · Later · Completed (collapsed), **no 30-day cap**, Mark paid (trailing, labelled), section **Add bill** → F-REMINDER (`new=bill`) [R1, G-5] ·
  (4) Bank accounts: rows with amount and **Update** ("Changed 3 d ago") · (5) Credit cards: owed with **Update**, limit, utilisation (S3) · (6) Wallets & cash · (7) Investments
  (current value, invested) · (8) SMS status row (Android).
- **Bill rows:** marker Card / Bill · name · due date · amount (S3) or "No amount yet" · "Autopay from <account>" (and "Check autopay" when the autopay account has no balance
  recorded or is missing) · **"Previous bill not paid"** for a carried-over card bill · Mark paid [G-5, FP-24].
- **Section adds** [G-23]: each section header has its own **Add** with the kind preset (Bank account, Credit card, Wallet, Cash, Mutual fund / Stock, Bill). Cash's Add hides once
  cash exists (as today). Bank account and credit card adds from Money use the **existing minimal Money form** (F-HOLDING's bank/card kinds: name, bank, amount; limit for cards),
  as today (C-U10 stays as is); after save the detail opens with an alert "Add account number and IFSC" / "Add card number and expiry" that opens the full F-BANK / F-CARD-CREDIT.
  The header Add (all kinds) stays.
- **Rows** [TT-05, G-8]: row tap opens the detail (in Money context); the trailing **Update** button opens the inline field in place (✓ Save, Esc cancel); the amount is text, not a
  target. Row ⋯ menus are gone (RM-18).
- **Secondary actions:** Move money; open a row → detail (in Money context).
- **R-PRIV:** S3 throughout. Inline fields follow R-PRIV §3.7 (masked; editing a hidden amount = typing a replacement into an empty field with the visible label "New balance").
  Single values can be shown while privacy is on (headline, each row) [FP-4].
- **States:** no money items → "Add a bank account or wallet to see your money in one place" + Add; per-section empty one-liners; no bills → "No bills due" + Add bill; SMS states (Android).
- **Phone vs desktop:** phone is one column. Desktop is the list (sections) + detail pane for the selected account, card, holding or bill.
- **Hosts:** MON-01 (one label: C-U16), MON-02 (**removed**: per-page eye), MON-03, MON-04 (header Add + section Adds), MON-05, MON-06 (inline edit via Update, B9 fixed with a working Save button),
  MON-07 (**replaced**: row → detail, RM-18), MON-08 (masked), MON-15 (system), MON-16, MON-17, MON-18, MON-19, BANK-04, CRD-03 (owed), CRD-08 (presented in Bills & dues), CRD-09 (bill states),
  CRD-10 (inline mark paid), REM-01–08 (bill-type reminders: counts, add, filters, sections, row, mark paid), REM-17 (bill defaults via section Add bill), HOME-04 equivalent.

### S-MONEY-UPDATE — Update all `/money/update`
- **Purpose:** E4. Reconcile every balance in one pass (YNAB "still right / new value").
- **Content:** header "Update balances" + Done · one row per bank account, credit card (owed), wallet, cash, investment: name · last value (S3, Show amount) · "Changed <rel>" ·
  **New balance** field (visible label) · **No change** button · ✓ saved state · undo. Sticky footer (unsticks on short screens): total "Net after card dues" (S3) · **Done**.
- **Behaviour:** Enter saves and moves to the next row; **Enter on an empty field = No change** [FP-16]. Saving on blur, hide and unmount is kept. Each saved row shows "Saved · Undo".
  No toast per row; one summary toast on Done ("2 changed, 4 checked, 1 skipped").
  **"No change" (was "Still right") is honest** [FP-15, A15]: verified that **no existing save path refreshes `balanceUpdatedOn` without a value change**: `withBankBalance`,
  `withOutstanding` and `withHoldingAmount` return the item unchanged when the amount is the same (`lib/balances.ts:21-36,70-72`), and `balance-input` drops unchanged input
  (`components/money/balance-input.tsx:24`). So No change writes nothing; the row shows **"Checked · no change"** for this session only, and the "Changed 3 d ago" age stays.
  A first-time hint explains it once: "RomOS records when a balance changes, not when you check it." "Confirm balance without change" stays future improvement **FI-4**.
- **R-PRIV:** S3. With privacy on, the old value shows `₹ ••••` (Show amount available) and the field is empty with the label "New balance". Focus never reveals (R-PRIV §3.7).
- **Focus:** after save or No change, focus moves to the next row's field and announces "Saved HDFC Savings. Next: SBI Salary" [FM-07].
- **States:** nothing to update → link to Add. Offline works.
- **Hosts:** MON-11 (title fixed: C-U22), MON-12, MON-13, MON-20 (own skeleton, B12), MON-04 (footer Add), MON-14 (entry).

### O-MOVE-MONEY — Move money
- From / To / Amount + errors (as MON-14). Credit cards are excluded, and a hint says "To record a card payment, use Mark paid on the card".
- **Hosts:** MON-14.

---

## 3. Object details (one template, `interaction-rules.md` §4)

Every D-screen has: header (type, title, subtitle, status) · primary copy fields · secondary sections · files · related items (REL-01, REL-03, REL-04, REL-06) · dates ·
management (Edit; ⋯ Pin/Favourite, type-specific occasional actions, Download all, Delete last). The header names its context ("Money › HDFC Savings"). Frequent non-copy actions
(Share…, Open full screen) sit in the primary block, not in ⋯ [FP-9]. Opening one calls `markAccessed` (SHELL-51). Implicit relations (REL-05) are shown in the related section, and delete cascades (REL-07) are named in the undo toast.
**Shared detail states:** loading (skeleton of the template); unknown `id` (toast + list); the item deleted elsewhere while open (**stay**, show "This item was deleted on another device" +
Back to list, focus the message [ST-05]); offline (share/revoke focusable with "Needs a connection"); missing values → "Add <field>" alert rows [FP-11].

| ID | Primary copy fields (always visible, in order) | Secondary sections (collapsed only when occasional) | R-PRIV | Hosts |
|---|---|---|---|---|
| **D-LOGIN** | Username (copy) · Password (copy, show, strength) · Website (copy, **Open site**) | Health warnings (expanded when present) · Recovery contact (copy, open contact) · Custom fields (copy; values **masked as S4**, S1 when the label looks like PIN/CVV) · Notes (masked S4 while privacy is on) · Details (category, last used, changed, added) | S1, S4 | PW-09–15, PW-20–27, REL-01 |
| **D-CARD** (credit) | **Bill status block** first when a bill is open: amount (S3), due date, "Previous bill not paid" when carried over, **Mark paid**, Add/Edit bill · Number (copy, show; **follows privacy mode like debit numbers**, G2 #5) · **Expiry (copy)**, fixing CRD-05 / C-U11 · CVV (copy, show; separated from Number by the Expiry and Name rows) · Name on card (copy) · **Copy summary** (bank, last four, expiry, name; DEB-09) at the end of the primary block [G-11] | Owed / limit / available / utilisation (inline edit) · Billing (statement day, due day, minimum, autopay → account) · Bill history · Balance history · Benefits · Card type and holder · Custom fields · Notes | S1, S2, S3, S4 | CRD-03–08, CRD-10–15, CRD-21 (shown as "Available (from SMS)"), DEB-06, DEB-09, DEB-10, REL-01 |
| **D-CARD** (debit) | Number · Expiry · CVV · Name on card (each copy) · **Copy summary** (DEB-09) [G-11] · Linked account (open) | Card type · Daily limits · Custom fields | S1, S2 | DEB-04–12, REL-01 |
| **D-BANK** | Account number (copy, show) · IFSC (copy) · Holder (copy) · **Joint holder (copy, shown only when stored**, G1 #10, B16; editable in F-BANK, G2 #6) · **UPI ID (its own Copy, S2; shown when stored**, G2 #9) · **Copy all details** · **Share details** (block defined in S-VAULT[bank]). ⋯ adds **Make primary** (hidden when already primary; toast "HDFC is now your primary account") [G-11] | Balance (amount + Update) + Balance history · Linked cards (+ Add debit card) · Branch (branch, address, MICR, SWIFT: copy) · Account info (customer ID S2, nominee, opened on, registered mobile/email) · Custom fields | S2, S3 | BANK-04–14, BANK-18, REL-01 |
| **D-DOC** | Number (copy, show: **one reveal covers the face and the field**, fixes B-P20) · Expiry status · **Files preview** (inline frame, thumbnails, **Open full screen**, **Download**) · **Share…** (primary for E5) [FP-9] | **Sharing** (expanded when links are live: one row per active link with **Copy link**; tapping the row opens D-SHARE, where Revoke lives, R-DEST "one place") [G-11, FP-14] · Details (holder, type values: S4) · Dates & issuer · Tags · Set · Additional details (custom fields) · Linked documents · Related | S2, S4 | DOC-12–20, DOC-28 (display), FILE-07–14, SH-24, REL-01 |
| **D-VEHICLE** | Registration no. (copy) · Renewals (insurance, PUC, RC, service: each with **Update date**, which opens F-VEHICLE focused on that one date field, fixing B-P8) · **Papers** (RC, Insurance, PUC, Invoice, Service slots: attach / camera / open) | Registration (chassis, engine: S2 masked) · Insurance (policy no. S2 masked, fixing VEH-08) · PUC · Service · Specs · Custom fields · Driving licence (linked) · Linked items | S2 | VEH-05–14, VEH-21, FILE-01, FILE-03, FILE-12, REL-01, REL-02 (Link from Documents) |
| **D-VPAPER** (vehicle paper) | Preview (full screen, download) · Valid till | Edit details · Replace file · Delete (T2) | — | VEH-14–16, FILE-13 |
| **D-NOTE** | Content (hidden while privacy is on, with "Show note"; G1 #5) · **Copy text** (works while hidden) [FP-19] · link: **Open link**, **Copy link** · checklist (toggle) | Category/tag chips (filter the list) · Related · Dates | S4 | NOTE-09–12, NOTE-15–20, REL-01 |
| **D-REMINDER** | Status · date/when · amount (S3, bills) · **Mark paid / Mark done** (or Mark not done). Context: bills in Money ("Money › Bills & dues"), dates in the Vault | Repeats · Note · Attachments (preview, full screen, download) · Links · **Notify** (Android only. Web/PWA: "Notifications work in the Android app", **no dead switch**: B3) | S3 | REM-08–13, FILE-07, FILE-10, FILE-11 |
| **D-CONTACT** | Value (copy) · Primary status · **Make primary** (when not primary) | **Used in** (always expanded when non-empty: this is the impact list shown before a T1 delete, CT-11) [G-10] · Shown on profile → My details · Note · Added on | — | CT-05–08, CT-11, REL-01 |
| **D-HOLDING** | Amount (S3, Update) · Invested (MF/stock) | Balance history (masked per privacy: fixes MON-09) · Edit · Delete (T1) | S3 | MON-06, MON-07, MON-09, MON-10, MON-18 |
| **D-SHARE** | Link (copy) · status · expiry meter | Documents in the link (open; "Edited after sharing") · Access · Activity timeline · **Revoke link** (T2) | S1 share password: never shown | SH-06, SH-07, SH-11–14 |

---

## 4. Forms (create and edit)

Shared rules in `interaction-rules.md` §5. Phone: full-screen page. Desktop: detail pane (or a page in the content area when launched from Home or Search; never a dialog over a dialog).
All forms: unsaved-changes guard (neutral), Enter-to-next on phone, first error focused, `maxLength` equal to the validation limit (B10), Save → detail opens.

| ID | Required (minimum) | Then, in order (always rendered; no field exists only in edit mode) | Special | Hosts |
|---|---|---|---|---|
| **F-LOGIN** | Website **or** name · password | Username (contact picker + personal chips) · Name (auto from website) · Category (auto) · Pin · Recovery contact · Notes · Custom fields | Paste, Generate (inline O-GENERATOR), reuse warning, strength; when an existing password changes: "Change it on the site first. RomOS doesn't keep the old password." [FP-30] | PW-14, PW-28–36, PW-38, PR-07 |
| **F-CARD-CREDIT** | Issuing bank | Scan card (adding) · Number · Expiry · CVV · Nickname · Name on card · Limit · Owed · Statement day · Due day · Minimum due · Autopay + account · Network/tier/contactless · Rewards, fee · Custom fields, notes | Warnings owed > limit; "Add both days to see bill status" | CRD-16, CRD-17, SCAN-01–09, PR-07 |
| **F-CARD-DEBIT** | Linked account · number · expiry | Scan card · Nickname · CVV · Network (auto) · Type · Contactless · Limits · Custom fields | "Add a bank account first" opens F-BANK as the next page; **the debit draft is kept as the parent page**, and saving F-BANK returns with the new account selected; Cancel returns with the draft intact. The discard guard applies only when leaving the debit form itself (B14, one rule: `interaction-rules.md` §1.5) | DEB-13, SCAN-01–09 |
| **F-BANK** | Bank · account number | Nickname · Type · Holder (profile default) · **Joint holder** (optional, never required; owner decision G2 #6, saved through the existing `save` and validator `lib/banks.ts:120,179`) · IFSC (prefix warning) · Balance · Customer ID · Branch, MICR, address, SWIFT · UPI · Nominee · Opened on · Registered mobile/email · Custom fields | First account becomes primary | BANK-15–17, BANK-18 (editable), PR-07 |
| **F-DOC** | Type · (number when the type needs it) | Files (camera, gallery, drag-drop, reorder) · Name (auto) · Number · Expiry + **"Show as expiring … before"** (relabelled DOC-26: it sets the Home/attention window, not a notification) · Holder · type fields · Issuer · Issued on · Set · Tags · Linked documents · Custom fields | **Save and add another**; Add to set; discard of unsaved uploads | DOC-21–33, FILE-01–06, FILE-16, PR-07 |
| **F-VEHICLE** | Type · make · model · registration no. | **All fields rendered for new vehicles too** (fixes **B1**): fuel, chassis, engine, owner, RC valid till, policy no., insurer, plan, IDV, premium, NCB, insurance valid till, PUC no./centre/valid till, nickname, variant, year, colour, RTO, registered on, owner serial, purchased on, dealer, financer, odometer, service dates, workshop · Custom fields. Fields are grouped under headings (Registration, Insurance, PUC, Service, Purchase): **headings, not hidden accordions** | `?focus=<field>` opens with one date focused (B-P8); personal-detail suggestion chips on owner name and on custom fields whose label matches a personal-detail alias [G-2] | VEH-17–20, PR-07 |
| **F-VPAPER** | Type · file | Name · Valid till ("Shown as expiring 60 days before") | Later date syncs to the vehicle renewal (VEH-15) | VEH-11, VEH-15 |
| **F-NOTE** (editor) | — (title falls back to the first line) | Type Note/Link/**Checklist** · URL · Title · Content / checklist · Category · Tags · Site name · Pin · Favourite | Autosave on edit, conflict banner, discard guards | NOTE-21–24 |
| **F-REMINDER** (opened from Money for bills, from Dates for dates) | Type (Bill/Date/Birthday) · name · date | Amount (bill) · Repeats · Time · Note · Attachments · Links · Notify + alert days (**Android only**; web: explanatory line) | `?new=bill` defaults; quick dates | REM-02, REM-10, REM-14–18 |
| **F-CONTACT** | Kind · value · label | Primary switch · Note | Duplicate warning | CT-08, CT-10 |
| **F-HOLDING** (Money form) | Kind · name · amount | Invested (MF/stock) · balance history (masked). Kinds **Bank account** and **Credit card** are the existing minimal variant (bank, name, amount; limit for cards), used by Money's section Adds [G-23] | Cash only once; Money section Add presets the kind | MON-04, MON-09 |
| **F-BILL** (card statement) | Amount · bill date · due date | Already paid · quick dates | Warnings kept; **Remove this bill** = T1 (no confirm, U-open undo: stays until dismissed, `interaction-rules.md` §7.2) | CRD-12, CRD-13 |
| **F-PROFILE** (`/me?edit=1`, a form page opened from a profile row on S-ME) | Name · email (required) | DOB · mobile/alt (from saved contacts) · city · country. The edited row is focused on open (desktop) | Toast "Profile saved". Address, gender, blood group are edited in their source document (contract, G-18) | PR-02–06 |

---

## 5. Overlays

| ID | Purpose | Content / behaviour | Phone / desktop | Hosts |
|---|---|---|---|---|
| **O-GENERATOR** | Make a password | Output (copy, regenerate), length, character sets, avoid look-alikes, **Use this password** / **Save as new login**. Standalone entries: Search/palette command "Generate password", Passwords empty state, desktop empty detail pane [G-4] | Sheet / popover in the form; sheet (phone) / dialog (desktop) standalone | PW-37, PW-38 |
| **O-SCAN** | Read a card | Camera, torch, steps, "Use number only", failures + Enter manually, on-device note. Never reads the CVV | Inline panel inside F-CARD-* (drag disabled while scanning) | SCAN-01–09 |
| **O-FILE-VIEWER** | Read a file | Zoom (buttons + pinch + double-tap), **Previous/Next buttons** (swipe is an extra), ←/→, +/−, Download, Close. Back closes it first | Full screen on all sizes | FILE-07–10, FILE-15 ("Preview isn't available for HEIC photos. Download to view": no conversion promise) |
| **O-SHARE** | Create a share link | Files to include · expiry presets · recipient · allow download · password · view limit → progress → result (Copy link, Share via…, key warning, Create another) | Full-screen page on phone (long form); dialog on desktop | SH-16, SH-17, SH-06 |
| **O-LINK-PICKER** | Link related items | Search, collection chips, multi-select, 50-link counter, "Link N items" | Full-screen page / dialog | REL-02, REL-04 (suggestions shown at the top) |
| **O-MARK-PAID** | Record a card payment | **Statement exists:** no sheet. Inline Mark paid → T1 undo toast (CRD-10). **No statement:** sheet "Record payment": amount (prefilled from owed), paid on (today), **Also set amount owed to ₹0** (checkbox, performs CRD-11's save; **ticked by default when the amount paid ≥ owed**, unticked otherwise: owner decision G2 #4), Save → performs the existing Add bill + Already paid save (CRD-12). Afterwards the toast offers "Update <autopay account> balance" → navigates to S-MONEY with that account's Update field open and **empty** ("New balance"); Back returns where the user was (manual entry; nothing is computed, F7, Q-2) [FP-10] | Sheet / popover | CRD-10, CRD-11, CRD-12, B18 (decided, G2 #4) |
| **O-FILTERS** | "All types" list and "Filters · N" | Two entry points: **All types** (every type with its count, zero-count types included, with their empty state reachable) and **Filters · N** (the view's filters as radio/toggle groups, kind, sort, Clear all) [CH-02, FP-18] | Sheet (phone); popover (desktop, Filters only) | NOTE-06, DOC-02/03, PW-04/05 |
| **O-CONFIRM** (T2) | Scoped irreversible action | Names the object + one-sentence consequence; destructive button "Verb + object"; Cancel focused by default | Dialog (centred) on all sizes | FILE-14, VEH-16, SH-14, ST-06 (regenerate), ST-11, ST-12, ST-15, ST-26 (overwrite), ST-35, ST-38, DOC-10 (> 5) |
| **O-DISCARD** (neutral) | Unsaved changes | "Discard changes to <item>?" · Keep editing (default) · Discard. **Not** destructive styling | Dialog | SHELL-33, NOTE-24 |
| **O-T3-ERASE** | Erase vault | See `interaction-rules.md` §7.3. ID kept although it is now a **page on every size** [FP-12, DS-04] | Full-screen page / page in the Settings pane | ST-28, B6 |
| **O-T3-DELETE** | Delete account | Same pattern with `DELETE`; device count when the sessions list is available (D-7) | Full-screen page / page in the Settings pane | ST-17 |
| **O-EXPORT** | Export backup | Password → sync → progress → result. The only dialog allowed over a T3 page. Back/Esc blocked while exporting, with an announcement | Page / dialog | ST-25 |
| **O-RESTORE** | Restore backup | File → summary → password → conflict choice → **T2 confirm** (when overwriting) → progress → report | Page / dialog | ST-26 |
| **O-CHANGE-MP** | Change master password | As ST-05 | Page / dialog | ST-05 |
| **O-RECOVERY-REGEN** | New recovery key | Password → T2 confirm ("Your old key stops working") → S-RECOVERY-KEY step | Page / dialog | ST-06 |
| **O-EDIT-PINS** (new) | Manage Home pins | Current pins (passwords, documents, notes) with **Unpin**, plus "Pin more from Passwords / Documents / Notes" links. Unpin is T1 (U-open undo) [FP-31] | Sheet / popover | — (presentation of the existing pin actions PW-13, DOC-12, NOTE-09) |
| **O-STAY-UNLOCKED** (neutral) | Confirm "Never" auto-lock | "Stay unlocked after a restart?" · neutral styling, attached to the **Stay unlocked** switch itself, not to the "Never" select (fixes B7) | Dialog | ST-09 |

---

## 6. Settings

`/settings` index: Security · Privacy · Notifications · Appearance · Data & backup · Offline · About + a "My details" link. At ≥1024 it is a two-pane layout (index | section).
Phone: index → section page with Back. Each section exists once.

| ID | Content (priority order) | Hosts |
|---|---|---|
| **S-SETTINGS** | **Account block** (name, sign-in email, member since, vault ID: moved from My details) [R9] · index with one-line status per section ("Recovery key set", "Privacy on"). The permanent "Last backup: unknown" line is dropped (no backup date exists, FI-5) [FP-21] | ST-01, ST-02, ST-03 |
| **S-SET-SECURITY** | Master password status · Change · Recovery key (create/regenerate) + an **"Export a backup"** link (link only; Export lives in Data & backup) [FP-21] · Auto-lock (inactivity, when hidden + delay, stay unlocked; line **"Unsaved changes are discarded when RomOS locks."** (G2 #2); "Immediately" says what it does: "Switching apps, even to paste a password or take a photo, locks RomOS") [FP-3] · **Lock now** · Where you're signed in (sessions) · Device history · Recent security activity · This device: Sign out | ST-04–16, ST-18, LK-23, LK-27 |
| **S-SET-PRIVACY** | Privacy mode switch with exact copy: "Hide numbers, amounts and personal details. Passwords and CVVs always stay hidden." and its scope **"On this device only. Other devices keep their own setting."** (G2 #3; `privacy-security.md` §2.5) · **Hide shown values after** 30 s / 2 min / when I leave the screen (this device only, D-8; Q-7) [SR-04] · How copying works (wording: `privacy-security.md` §5.2) | ST-19, SHELL-17 |
| **S-SET-NOTIFY** | Card payment reminders (switch, days, time) · Notification permission row · Line: "Bills and dates use the Notify switch on each item (Android app)" · **No document or vehicle reminders** (not promised) | ST-20–22, HOME-07 |
| **S-SET-APPEARANCE** | Theme Light / Dark / System · **Single-key shortcuts** on/off (this device only, D-8) [KB-01] | ST-23, SHELL-18 |
| **S-SET-DATA** | Storage usage · Export backup · Restore backup · Add sample data · **Danger zone** (separated, last): Erase vault data · Delete account | ST-24–28, ST-17 (single location) |
| **S-SET-OFFLINE** | Install app · Offline readiness · Use offline switch · Sync now + pending + discard unsynced (T2) · Offline files (download/verify/stop) · Storage on this device + Keep data · Danger zone: Clear local data (T2) | ST-29–38, ST-41, SHELL-48, FILE-17 |
| **S-SET-ABOUT** | Version and update status (Check/Reload/Restart) · Technical details | ST-39, ST-40 |

---

## 7. Public share viewer (recipient, unchanged scope)
### S-SHARE-VIEWER — `/s/[token]`
- **Purpose:** recipient views shared documents. Out of the owner's navigation. Branding RomOS.
- **Content:** header (title, shared/expiry, download badge, snapshot note) → document cards (number masked, reveal + copy) → files (preview, full screen, thumbnails, download).
- **States:** loading skeleton; password form; nine problem panels (incomplete, not found, expired, revoked, view limit, too many attempts, can't unlock, error, couldn't connect).
- **Hosts:** SH-18–23.

---

## 8. Screen inventory (count)
Screens with routes: 26 (S-HOME, S-SEARCH, S-VAULT + 10 type views, S-ME, S-MONEY, S-MONEY-UPDATE, S-SETTINGS + 7 sections, S-LOGIN, S-SHARE-VIEWER) ·
gate/system screens: 12 · detail variants: 12 · forms: 13 · overlays: 21 (O-EDIT-PINS added; O-T3-ERASE / O-T3-DELETE keep their IDs but are pages). Primary navigation destinations: **4**.
