# Screens and overlays

Phase: P2 Define · WP4 · Author: Senior UX Architect · Date: 2026-12-04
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
- **No results:** "Nothing matches “q”" + Clear filters + "Search everywhere".
- **Error:** inline message + Try again. The rest of the screen stays usable.
- **Offline:** works (the store is local). Server-dependent actions are disabled with the reason "Needs a connection".
- **Locked:** the gate replaces the shell. Reveals reset.

**Phone vs desktop:** phone = single pane, full-screen detail and forms, bottom sheets for scoped tasks. Desktop = list-detail split, forms in the
detail pane, dialogs or popovers for scoped tasks. Only screen-specific differences are listed.

---

## 1. Shell and system

### S-SHELL — App frame
- **Purpose:** carry navigation, global status and feedback around every unlocked screen.
- **Content priority:** (phone) top bar: title · privacy toggle · sync icon · avatar; content; FAB (Home/Vault); bottom tab bar. (desktop) sidebar: search · New ·
  Home · Vault · Money · footer Settings, Lock, avatar; content header with privacy toggle and sync text.
- **Actions:** switch destination; privacy toggle; open account menu; open search; capture.
- **R-PRIV:** privacy state always visible. Toggling announces "Privacy on: numbers and amounts hidden. Passwords always stay hidden." through a live region.
- **States:** see `navigation.md` §8.
- **Hosts:** SHELL-01 (title, RomOS branding), SHELL-02 and SHELL-03 (**replaced** by the 4-item tab bar; nav sheet removed), SHELL-04–07 (sidebar, rail, ⌘B, brand link), SHELL-17,
  SHELL-19, SHELL-20, SHELL-22–36, SHELL-42–47, SHELL-49–54, LK-25, LK-26, LK-28, LK-29.

### O-ACCOUNT-MENU — Avatar menu
- **Content:** name · My details · Settings · Lock vault · Sign out.
- **Behaviour:** Sign out asks a **neutral** confirm only when there are unsynced changes ("3 changes haven't synced. Sign out anyway?"). Offline: disabled, with the reason.
- **Hosts:** SHELL-21, ST-01, LK-23 (entry), LK-27 (entry).

### S-SEARCH (phone, `/search`) and O-SEARCH (desktop palette)
- **Purpose:** E1 / J10. Find anything and act on it without opening it.
- **Jobs:** E1, E3, J3, J10.
- **Content priority:** input → (empty) Pinned, Recently used, suggested commands → (query) results grouped by type, with inline copy → type chips → commands.
- **Primary actions:** inline copy on results; open a result. **Secondary:** type chip; "Add “q” as a note"; run a command.
- **R-PRIV:** S2 shown masked; S3 not indexed; S1 never indexed; S4 matches → "Matches <field>".
- **States:** empty query = zero state; no results (see `navigation.md` §2.2); loading = skeleton rows; locked = n/a (gate).
- **Phone vs desktop:** phone is a full screen with the keyboard up and Back clearing the query. Desktop is a palette (top-centre, ≈640 px) with a "See all results" route `/search?q=` that renders as a two-pane page.
- **Hosts:** SHELL-10–16 (SHELL-14 coverage **extended**), SHELL-51 (copy feeds recents), PW-03 and NOTE-04 (`/` generalised).

### O-CAPTURE — Quick capture and type picker
- **Purpose:** J14 (instant note, checklist or link) and J8 entry for every type.
- **Content:** text field (note or link) · Save · type row (Note, Checklist, Link, Login, Card, Document, Bill, Date, More types…).
- **Behaviour:** see `navigation.md` §3. A dirty draft on close → "Discard draft?" (neutral).
- **Phone vs desktop:** bottom sheet vs popover anchored to "New".
- **Hosts:** SHELL-08 (context-aware add), SHELL-09 (quick add menu; "Bill" keeps `?new=bill` semantics), NOTE-03 (quick capture: Enter saves, URL → link, inherits active filter), NOTE-21 (entry), B-P16 fix.

### Gate and auth screens
| ID | Purpose | Content priority / actions | States | Hosts |
|---|---|---|---|---|
| **S-GATE-LOADING** | Opening the vault | Skeleton + "Opening your vault…" | — | LK-01, LK-13 |
| **S-LOCK** | Unlock | Master password (**no autofocus on phone**; autofocus on desktop) · Unlock · "Forgot master password?" · "Finished here? Sign out" | Wrong password (inline, field cleared), rate-limit countdown **with the reason** ("Too many attempts. Try again in 24 s"), lock notices, offline chip | LK-02–08, LK-15, LK-16, LK-23 (entry) |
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
- **Purpose:** the shortest path to what I use most (E2) and what needs me (J4). Plus a money glance.
- **Jobs:** E2, E3 (pinned/recent copy), J4, J5, J6, E1 entry, E4 entry.
- **Content priority:** (1) search field (phone) · (2) Quick access: pinned + recently used, ≤8, inline copy · (3) Attention: non-empty groups in fixed order
  (`information-architecture.md` §7.2) · (4) Money line: "Net after card dues" (S3) + Update balances.
- **Primary actions:** inline copy; Mark paid on attention rows; Update balances. **Secondary:** open item; "Show all"; Fix (security); capture FAB.
- **R-PRIV:** S1 (copy only), S2 (masked numbers on quick-access rows), S3 (money line, bill amounts).
- **States:** empty vault → welcome block with capture types and a link to "Add sample data" (Settings › Data); no attention → "Nothing needs you"; nothing pinned or used yet →
  Quick access shows "Pin logins, documents and notes to see them here" + 3 shortcuts (Logins, Cards, Documents); loading → three skeleton blocks.
- **Phone vs desktop:** phone is one column in the order above. Desktop has two columns: left Quick access (rows), right Attention + Money line. Search is in the sidebar.
- **Hosts:** HOME-01 (merged into attention groups 1–2), HOME-02 (security group caption), HOME-03 (**replaced**: masked money line, no %), HOME-04, HOME-05 (card bills
  in attention rows), HOME-06 (**removed**: per-page eye → global privacy), HOME-07 (attention group 6), HOME-08 (attention groups 2, 4), HOME-09 (**merged** into Quick access
  "recently used"), HOME-10 (**removed**: category launcher → Vault chips), HOME-11 (empty state), HOME-12 (layout replaced), B4 fix (expiring group).

### S-VAULT — Vault library `/vault` and type views
- **Purpose:** browse, filter and act on every stored object with one list model.
- **Jobs:** E3, E5, J2, J3, J8, J13, J15.
- **Content priority:** title + count · filter field ("Filter <type>") · type chips · view toolbar (type-specific filters and sort, §2.x below) · list (type-specific
  rows, expanded, sectioned) · "Search everywhere for “q”".
- **Primary actions:** inline copy (per row anatomy); open row; capture FAB (context-aware). **Secondary:** sort, filters, view-specific tools.
- **R-PRIV:** per type (see each view).
- **States:** standard. Each type view has its own empty copy (below). "All" with an empty vault = Home's welcome block.
- **Phone vs desktop:** phone: list → full-screen detail. Desktop: list (≈40%) + detail pane. With nothing selected, the pane shows the type's summary
  (e.g. password health counts) rather than a blank.
- **Hosts (All view):** HOME-10 replacement, DEB-01 (**replaced** by the Cards view kind chips), NOTE-01 (**replaced** by chips).

#### S-VAULT[logins] — `/passwords`
- Header summary: "N saved · W weak · R reused · O old" (each a link to `filter=attention`). Toolbar: filter field (`/` focuses it), chips All · Needs attention · categories,
  sort Name / Last used. **Pinned section first** (expanded), then all logins A–Z or by last used.
- **Same-site groups are expanded** (the shared host is shown as a section label, not an accordion). Fixes A-U3.
- Row: monogram · name · username · host · health marker · **Copy username · Copy password** (both always visible, 44 px).
- Empty: "No passwords yet. Save a login so you can copy it in one tap." + Add login + Generator. Needs-attention clear state kept.
- R-PRIV: S1 (copy only, never shown in the list).
- **Hosts:** PW-01–08, PW-09 and PW-10 (row), PW-11, PW-16–19, PW-37 (entry), PW-39.

#### S-VAULT[cards] — `/cards` (aliases `/credit-cards`, `/debit-cards`)
- Toolbar: kind chips **All · Credit · Debit** (with counts), filter field. Summary line (credit): "Owed across N cards ₹••••" + "Next due 25 Dec" → Money.
- Sections: Credit cards, Debit cards (with "All", both expanded).
- Row (two lines): bank · nickname · `•••• 4821` · status (Due in 5 days / Expired / Expires soon) / **action strip: Number · Expiry 12/28 · CVV** (each copies without reveal).
- Empty: "No cards yet. Scan a card to save its number and expiry." + Add credit card / Add debit card.
- R-PRIV: S2 number (masked), S1 CVV (copy only), S3 owed (masked).
- **Hosts:** CRD-18 (notification landing), DEB-01 (replaced), DEB-02, DEB-03 (**carousel replaced** by list; card face kept in the detail header), DEB-14, CRD-01, CRD-02 (carousel replaced), CRD-19, CRD-20, B13 fix.

#### S-VAULT[documents] — `/documents`
- Toolbar: filter field (with `#tag` syntax kept), chips All · Favorites · Due soon · Expired · Missing info · Vehicle papers · per type (only types with items),
  sort Most urgent / Recently updated / Name / Expiry, tag select, **Select** (selection mode).
- Sections: Needs attention, Identity, Education, Health & insurance, Other, **Vehicle papers**. **All expanded** (fixes B-P13). Sets render as a stacked row
  that expands in place, with "Add to set".
- Row: thumbnail · title · holder/type · status (Expires in 12 days / Missing number / 2 files) · **Reveal number · Copy number** · favourite marker. Reveal stays on the row because reading a number aloud at a counter (J3) is as common as pasting it.
- Selection mode: bar with "N selected" · All · Clear · **Share** · **Delete** (T1 undo if ≤ 5 items, T2 confirm above 5). Android Back exits selection.
- Empty: "No documents yet. Photograph an ID, policy or certificate to keep it with its number." + Add document.
- R-PRIV: S2 number; S4 values (not on rows).
- **Hosts:** DOC-01–04, DOC-05, DOC-06, DOC-07 (row reveal kept, now auto re-masking), DOC-08–11, DOC-21 (entry), DOC-35, DOC-37, SH-16 (bulk entry), VEH-10 view (vehicle papers group, B-P6).

#### S-VAULT[bank] — `/bank-accounts`
- Row (two lines): bank · nickname · type · Primary badge · balance (S3) · `•••• 1234` / **action strip: Account no. · IFSC · All details** (copies the formatted block).
- Toolbar: filter field. No carousel.
- Empty: "No bank accounts yet. Save one to copy its number and IFSC when someone needs to pay you." + Add bank account.
- R-PRIV: S2, S3.
- **Hosts:** BANK-01 (header; the "Show balances" button is **removed** → global privacy), BANK-02 (**carousel replaced**), BANK-03 (fixes B13), BANK-05 (row action), BANK-15 (entry), BANK-19.

#### S-VAULT[notes] — `/notes`
- Toolbar: filter field (`/`), views All / Pinned / Favorites, Filter sheet (type, sort, archived, category, tags) with removable chips.
- **Inline quick capture at the top of the list** (same component as O-CAPTURE's text field).
- Sections: Pinned, Other. Row: title · preview (**hidden while privacy is on**: "Preview hidden") · checklist progress "3 of 7" · tags · time. Inline: pin, favourite, checklist toggle (when shown).
- Empty states: none yet / pinned / favourites / archived / all archived (all kept).
- R-PRIV: S4 note content (G1 #5).
- **Hosts:** NOTE-02, NOTE-03 (inline), NOTE-04–13, NOTE-14, NOTE-25 (landing).

#### S-VAULT[contacts] — `/emails-mobile`
- Toolbar: kind chips All · Email · Mobile; filter field. Sections Emails, Mobile numbers, with the primary first.
- Row: kind · value (shown) · label · Primary · "Used in N" · **Copy**.
- Empty: per kind. "Add mobile number" opens `new=phone` (fixes A-U5).
- **Hosts:** CT-01–05, CT-09 (entry), CT-12, CT-13.

#### S-VAULT[dates] — `/notes/dates`
- Summary: "N overdue · N today · N upcoming". Toolbar: filter field, chips All · Due soon · Overdue · Bills · **Card bills** · Birthdays · Completed.
- Sections: Overdue, Today, Upcoming, Completed (Completed collapsed by default: occasional, not retrieval). **Card bills** rows are interleaved by date and carry a "Card" marker.
- Row: **Mark paid / Mark done** (circular control, 44 px) · title · when · amount (S3) · repeats · attachments count.
- Notification notice: Android only, when permission isn't granted. **Web/PWA: one line in the header, "Notifications for dates work in the Android app"** (fixes B3).
- R-PRIV: S3.
- **Hosts:** REM-01–07, REM-08 and REM-09 (row), REM-19, REM-20 (notification landing), REM-21, CRD-08 (presented), CRD-09.

#### S-VAULT[vehicles] — `/vehicle`
- Row: vehicle type · name · registration no. · most urgent renewal ("Insurance expires in 20 days" / "Papers up to date" / "Some dates not added") · **Copy reg. no.**
- Toolbar: none beyond the filter field (few items). Header link "Driving licence" when a DL document exists → D-DOC (read-only from here: **Download only**, as today).
- Empty: "No vehicles yet. Keep RC, insurance and PUC together and see renewals on Home." (**no reminder promise**, fixes VEH-23/B2).
- **Hosts:** VEH-01, VEH-02, VEH-03 (entry), VEH-04 (**carousel replaced**), VEH-22, VEH-23 (copy fixed), VEH-24, DOC-34.

#### S-VAULT[shared] — `/shared`
- Header: "N active · U ending soon · V views". Tabs Active / History (`tab=` in URL; arrow keys kept). Filter field.
- Primary action: **Share documents** → document picker (multi-select documents) → O-SHARE. Fixes SH-02 (no dead end to Documents).
- Row: document icon · title / "N documents" · recipient · status badge · **Copy link** (active only).
- Server-check banner + Retry. Offline: banner "Link status can't be checked offline"; creating and revoking disabled.
- **Hosts:** SH-01, SH-02 (**replaced** by the in-place picker), SH-03–10, SH-15.

### S-ME — My details `/me`
- **Purpose:** J3 personal information: copy my address, DOB, PAN, Aadhaar, passport no., emails and phones in one place. Edit the profile.
- **Content priority:** identity (name, DOB) · contact (primary email, mobile, alternate) · address (city, country, document address) · ID numbers (Aadhaar, PAN,
  passport, DL, voter ID, each with its source document) · other facts (blood group, father's name, nationality…) with source and confirmed/expired labels · account
  (member since, account ID).
- **Actions:** Copy on every fact; open the source document; **Edit** name, DOB, city, country, primary email/mobile/alternate (inline rows, as today).
- **R-PRIV:** S4 (DOB, address), S2 (ID numbers): masked, copy without reveal, per-value reveal.
- **States:** few facts → "Add your name and an ID document to fill this page" + links. Loading skeleton.
- **Phone vs desktop:** single column vs two columns (facts | account and edit).
- **Hosts:** PR-01–06 (profile), PR-08 (facts, display), PR-09 (fallback, system), DOC-36 (owner-matched documents feed facts), CT-07 / B8 (primary email/mobile change goes through the contact's make-primary path, so profile and
  contact stay consistent).

### S-MONEY — Money `/money`
- **Purpose:** J6 how much I have; E4 update balances; J5 card dues and bills; investments.
- **Content priority:** (1) headline "Net after card dues" (S3) + breakdown · (2) **Update all** (primary) · (3) Bank accounts: rows with **inline balance** and "Updated 3 d ago" ·
  (4) Credit cards: owed inline, limit, utilisation (S3) · (5) Bills & dues: card bills + bill reminders, next 30 days, **Mark paid** inline · (6) Wallets & cash ·
  (7) Investments (current value, invested) · (8) SMS status row (Android).
- **Secondary actions:** Move money; Add (bank account, credit card, wallet, cash, mutual fund, stock); open a row → detail (in Money context).
- **R-PRIV:** S3 throughout. Inline balance fields follow R-PRIV §3.7 (masked until the user taps the amount **and** privacy is off, or reveals it; editing a hidden amount = typing a replacement into an empty field showing "Enter new balance").
- **States:** no money items → "Add a bank account or wallet to see your money in one place" + Add; per-section empty one-liners; SMS states (Android).
- **Phone vs desktop:** phone is one column. Desktop is the list (sections) + detail pane for the selected account, card or holding.
- **Hosts:** MON-01 (one label: C-U16), MON-02 (**removed**: per-page eye), MON-03, MON-04 (Add), MON-05, MON-06 (inline edit, B9 fixed with a working Save button), MON-07, MON-08 (masked),
  MON-15 (system), MON-16, MON-17, MON-18, MON-19, BANK-04, CRD-03 (owed), CRD-10 (inline mark paid), HOME-04 equivalent.

### S-MONEY-UPDATE — Update all `/money/update`
- **Purpose:** E4. Reconcile every balance in one pass (YNAB "still right / new value").
- **Content:** header "Update balances" + Done · one row per bank account, credit card (owed), wallet, cash, investment: name · last value (S3) · "Updated <rel>" ·
  **Still right** (stamps nothing, moves focus) · **New value** field · ✓ saved state · undo. Sticky footer: total "Net after card dues" (S3) · **Done**.
- **Behaviour:** Enter saves and moves to the next row. Saving on blur, hide and unmount is kept. Each saved row shows "Saved · Undo". No toast per row; one summary toast on Done ("4 balances updated").
  "Still right" performs **no write** (the contract has no "confirmed at" field, FI-4) and only advances focus. That is stated in the UI ("Unchanged").
- **R-PRIV:** S3. With privacy on, the old value shows `₹ ••••` and the field is empty with the placeholder "Enter new balance". Focus never reveals (R-PRIV §3.7).
- **States:** nothing to update → link to Add. Offline works.
- **Hosts:** MON-11 (title fixed: C-U22), MON-12, MON-13, MON-20 (own skeleton, B12), MON-04 (footer Add), MON-14 (entry).

### O-MOVE-MONEY — Move money
- From / To / Amount + errors (as MON-14). Credit cards are excluded, and a hint says "To record a card payment, use Mark paid on the card".
- **Hosts:** MON-14.

---

## 3. Object details (one template, `interaction-rules.md` §4)

Every D-screen has: header (type, title, subtitle, status) · primary copy fields · secondary sections · files · related items (REL-01, REL-03, REL-04, REL-06) · dates ·
management (Edit; ⋯ Pin/Favourite, Share, Download, Delete last). Opening one calls `markAccessed` (SHELL-51). Implicit relations (REL-05) are shown in the related section, and delete cascades (REL-07) are named in the undo toast.
**Shared detail states:** loading (skeleton of the template); unknown `id` (toast + list); the item deleted elsewhere while open ("This item was deleted on another device", back to list);
offline (share/revoke disabled).

| ID | Primary copy fields (always visible, in order) | Secondary sections (collapsed only when occasional) | R-PRIV | Hosts |
|---|---|---|---|---|
| **D-LOGIN** | Username (copy) · Password (copy, reveal, strength) · Website (copy, **Open**) | Health warnings (expanded when present) · Recovery contact (copy, open contact) · Custom fields (copy; values **masked as S4**, S1 when the label looks like PIN/CVV) · Notes (masked S4 while privacy is on) · Details (category, last used, changed, added) | S1, S4 | PW-09–15, PW-20–27, REL-01 |
| **D-CARD** (credit) | Number (copy, reveal) · **Expiry (copy)**, fixing CRD-05 / C-U11 · CVV (copy, reveal) · Name on card (copy) · **Bill status block** first when a bill is open: amount (S3), due date, **Mark paid**, Add/Edit bill | Owed / limit / available / utilisation (inline edit) · Billing (statement day, due day, minimum, autopay → account) · Bill history · Balance history · Benefits · Card type and holder · Custom fields · Notes | S1, S2, S3, S4 | CRD-03–08, CRD-10–15, CRD-21 (shown as "Available (from SMS)"), DEB-06, DEB-09, DEB-10, REL-01 |
| **D-CARD** (debit) | Number · Expiry · CVV · Name on card (each copy) · Linked account (open) | Card type · Daily limits · Custom fields | S1, S2 | DEB-04–12, REL-01 |
| **D-BANK** | Account number (copy, reveal) · IFSC (copy) · Holder (copy) · **Joint holder (copy, shown only when stored**, G1 #10, B16) · UPI ID (copy, S2) · **Copy all details** · **Share details** | Balance (inline edit) + Balance history · Linked cards (+ Add debit card) · Branch (branch, address, MICR, SWIFT: copy) · Account info (customer ID S2, nominee, opened on, registered mobile/email) · Custom fields | S2, S3 | BANK-04–14, BANK-18, REL-01 |
| **D-DOC** | Number (copy, reveal: **one reveal covers the face and the field**, fixes B-P20) · Expiry status · **Files preview** (inline frame, thumbnails, Open full screen, Download) | Details (holder, type values: S4) · Dates & issuer · Tags · Set · Additional details (custom fields) · **Sharing** (live links count, Manage → `/shared?id=`, Create share link) · Linked documents · Related | S2, S4 | DOC-12–20, DOC-28 (display), FILE-07–14, SH-24, REL-01 |
| **D-VEHICLE** | Registration no. (copy) · Renewals (insurance, PUC, RC, service: each with **Update date**, which opens F-VEHICLE focused on that one date field, fixing B-P8) · **Papers** (RC, Insurance, PUC, Invoice, Service slots: attach / camera / open) | Registration (chassis, engine: S2 masked) · Insurance (policy no. S2 masked, fixing VEH-08) · PUC · Service · Specs · Custom fields · Driving licence (linked) · Linked items | S2 | VEH-05–14, VEH-21, FILE-01, FILE-03, FILE-12, REL-01, REL-02 (Link from Documents) |
| **D-VPAPER** (vehicle paper) | Preview (full screen, download) · Valid till | Edit details · Replace file · Delete (T2) | — | VEH-14–16, FILE-13 |
| **D-NOTE** | Content (hidden while privacy is on, with "Show note"; G1 #5) · **Copy text** · link: **Open link**, **Copy link** · checklist (toggle) | Category/tag chips (filter the list) · Related · Dates | S4 | NOTE-09–12, NOTE-15–20, REL-01 |
| **D-REMINDER** | Status · date/when · amount (S3) · **Mark paid / Mark done** (or Mark not done) | Repeats · Note · Attachments (preview, full screen, download) · Links · **Notify** (Android only. Web/PWA: "Notifications work in the Android app", **no dead switch**: B3) | S3 | REM-08–13, FILE-07, FILE-10, FILE-11 |
| **D-CONTACT** | Value (copy) · Primary status | Used in (related) · Shown on profile → My details · Note · Added on · **Make primary** (secondary action) | — | CT-05–08, CT-11, REL-01 |
| **D-HOLDING** | Amount (S3, inline edit) · Invested (MF/stock) | Balance history (masked per privacy: fixes MON-09) · Edit · Delete (T1) | S3 | MON-06, MON-07, MON-09, MON-10, MON-18 |
| **D-SHARE** | Link (copy) · status · expiry meter | Documents in the link (open; "Edited after sharing") · Access · Activity timeline · **Revoke link** (T2) | S1 share password: never shown | SH-06, SH-07, SH-11–14 |

---

## 4. Forms (create and edit)

Shared rules in `interaction-rules.md` §5. Phone: full-screen page. Desktop: detail pane (or a dialog when launched from Home or Search).
All forms: unsaved-changes guard (neutral), Enter-to-next on phone, first error focused, `maxLength` equal to the validation limit (B10), Save → detail opens.

| ID | Required (minimum) | Then, in order (always rendered; no field exists only in edit mode) | Special | Hosts |
|---|---|---|---|---|
| **F-LOGIN** | Website **or** name · password | Username (contact picker + personal chips) · Name (auto from website) · Category (auto) · Pin · Recovery contact · Notes · Custom fields | Paste, Generate (inline O-GENERATOR), reuse warning, strength | PW-14, PW-28–36, PW-38, PR-07 |
| **F-CARD-CREDIT** | Issuing bank | Scan card (adding) · Number · Expiry · CVV · Nickname · Name on card · Limit · Owed · Statement day · Due day · Minimum due · Autopay + account · Network/tier/contactless · Rewards, fee · Custom fields, notes | Warnings owed > limit; "Add both days to see bill status" | CRD-16, CRD-17, SCAN-01–09, PR-07 |
| **F-CARD-DEBIT** | Linked account · number · expiry | Scan card · Nickname · CVV · Network (auto) · Type · Contactless · Limits · Custom fields | "Add a bank account first" opens F-BANK **through the discard guard** (B14) and returns | DEB-13, SCAN-01–09 |
| **F-BANK** | Bank · account number | Nickname · Type · Holder (profile default) · **Joint holder** (optional) · IFSC (prefix warning) · Balance · Customer ID · Branch, MICR, address, SWIFT · UPI · Nominee · Opened on · Registered mobile/email · Custom fields | First account becomes primary | BANK-15–17, BANK-18 (editable), PR-07 |
| **F-DOC** | Type · (number when the type needs it) | Files (camera, gallery, drag-drop, reorder) · Name (auto) · Number · Expiry + **"Show as expiring … before"** (relabelled DOC-26: it sets the Home/attention window, not a notification) · Holder · type fields · Issuer · Issued on · Set · Tags · Linked documents · Custom fields | **Save and add another**; Add to set; discard of unsaved uploads | DOC-21–33, FILE-01–06, FILE-16, PR-07 |
| **F-VEHICLE** | Type · make · model · registration no. | **All fields rendered for new vehicles too** (fixes **B1**): fuel, chassis, engine, owner, RC valid till, policy no., insurer, plan, IDV, premium, NCB, insurance valid till, PUC no./centre/valid till, nickname, variant, year, colour, RTO, registered on, owner serial, purchased on, dealer, financer, odometer, service dates, workshop · Custom fields. Fields are grouped under headings (Registration, Insurance, PUC, Service, Purchase): **headings, not hidden accordions** | `?focus=<field>` opens with one date focused (B-P8) | VEH-17–20 |
| **F-VPAPER** | Type · file | Name · Valid till ("Shown as expiring 60 days before") | Later date syncs to the vehicle renewal (VEH-15) | VEH-11, VEH-15 |
| **F-NOTE** (editor) | — (title falls back to the first line) | Type Note/Link/**Checklist** · URL · Title · Content / checklist · Category · Tags · Site name · Pin · Favourite | Autosave on edit, conflict banner, discard guards | NOTE-21–24 |
| **F-REMINDER** | Type (Bill/Date/Birthday) · name · date | Amount (bill) · Repeats · Time · Note · Attachments · Links · Notify + alert days (**Android only**; web: explanatory line) | `?new=bill` defaults; quick dates | REM-02, REM-10, REM-14–18 |
| **F-CONTACT** | Kind · value · label | Primary switch · Note | Duplicate warning | CT-08, CT-10 |
| **F-HOLDING** | Kind · name · amount | Invested (MF/stock) · balance history (masked) | Cash only once | MON-04, MON-09 |
| **F-BILL** (card statement) | Amount · bill date · due date | Already paid · quick dates | Warnings kept; **Remove this bill** = T1 (no confirm, 10 s undo) | CRD-12, CRD-13 |
| **F-PROFILE** | Inline rows on S-ME | Name · DOB · email/mobile/alt · city · country | Toast "Profile saved" | PR-02–06 |

---

## 5. Overlays

| ID | Purpose | Content / behaviour | Phone / desktop | Hosts |
|---|---|---|---|---|
| **O-GENERATOR** | Make a password | Output (copy, regenerate), length, character sets, avoid look-alikes, **Use this password** / **Save as new login** | Sheet / popover in the form; dialog standalone | PW-37, PW-38 |
| **O-SCAN** | Read a card | Camera, torch, steps, "Use number only", failures + Enter manually, on-device note. Never reads the CVV | Inline panel inside F-CARD-* (drag disabled while scanning) | SCAN-01–09 |
| **O-FILE-VIEWER** | Read a file | Zoom (buttons + pinch + double-tap), **Previous/Next buttons** (swipe is an extra), ←/→, +/−, Download, Close. Back closes it first | Full screen on all sizes | FILE-07–10, FILE-15 ("Preview isn't available for HEIC photos. Download to view": no conversion promise) |
| **O-SHARE** | Create a share link | Files to include · expiry presets · recipient · allow download · password · view limit → progress → result (Copy link, Share via…, key warning, Create another) | Full-screen page on phone (long form); dialog on desktop | SH-16, SH-17, SH-06 |
| **O-LINK-PICKER** | Link related items | Search, collection chips, multi-select, 50-link counter, "Link N items" | Full-screen page / dialog | REL-02, REL-04 (suggestions shown at the top) |
| **O-MARK-PAID** | Record a card payment | **Statement exists:** no sheet. Inline Mark paid → T1 undo toast (CRD-10). **No statement:** sheet "Record payment": amount (prefilled from owed), paid on (today), **Also set amount owed to ₹0** (checkbox, performs CRD-11's save), Save → performs the existing Add bill + Already paid save (CRD-12). Afterwards the toast offers "Update <autopay account> balance" → opens that account's balance field (manual entry; nothing is computed, F7) | Sheet / popover | CRD-10, CRD-11, CRD-12, B18 (open question) |
| **O-FILTERS** | Phone filter sheet | Type list (all types), view filters, sort | Sheet (phone only) | NOTE-06, DOC-02/03, PW-04/05 |
| **O-CONFIRM** (T2) | Scoped irreversible action | Names the object + one-sentence consequence; destructive button "Verb + object"; Cancel focused by default | Dialog (centred) on all sizes | FILE-14, VEH-16, SH-14, ST-06 (regenerate), ST-11, ST-12, ST-15, ST-26 (overwrite), ST-35, ST-38, DOC-10 (> 5) |
| **O-DISCARD** (neutral) | Unsaved changes | "Discard changes to <item>?" · Keep editing (default) · Discard. **Not** destructive styling | Dialog | SHELL-33, NOTE-24 |
| **O-T3-ERASE** | Erase vault | See `interaction-rules.md` §7.3 | Full-screen page / large dialog | ST-28, B6 |
| **O-T3-DELETE** | Delete account | Same pattern with `DELETE` | Full-screen page / large dialog | ST-17 |
| **O-EXPORT** | Export backup | Password → sync → progress → result | Page / dialog | ST-25 |
| **O-RESTORE** | Restore backup | File → summary → password → conflict choice → **T2 confirm** (when overwriting) → progress → report | Page / dialog | ST-26 |
| **O-CHANGE-MP** | Change master password | As ST-05 | Page / dialog | ST-05 |
| **O-RECOVERY-REGEN** | New recovery key | Password → T2 confirm ("Your old key stops working") → S-RECOVERY-KEY step | Page / dialog | ST-06 |
| **O-STAY-UNLOCKED** (neutral) | Confirm "Never" auto-lock | "Stay unlocked after a restart?" · neutral styling, attached to the **Stay unlocked** switch itself, not to the "Never" select (fixes B7) | Dialog | ST-09 |

---

## 6. Settings

`/settings` index: Security · Privacy · Notifications · Appearance · Data & backup · Offline · About + a "My details" link. At ≥1024 it is a two-pane layout (index | section).
Phone: index → section page with Back. Each section exists once.

| ID | Content (priority order) | Hosts |
|---|---|---|
| **S-SETTINGS** | Index with one-line status per section ("Recovery key set", "Privacy on", "Last backup: unknown") | ST-01, ST-02, ST-03 |
| **S-SET-SECURITY** | Master password status · Change · Recovery key (create/regenerate) · Auto-lock (inactivity, when hidden + delay, stay unlocked) · **Lock now** · Where you're signed in (sessions) · Device history · Recent security activity · This device: Sign out | ST-04–16, ST-18, LK-23, LK-27 |
| **S-SET-PRIVACY** | Privacy mode switch with exact copy: "Hide numbers, amounts and personal details. Passwords and CVVs always stay hidden." · How copying works ("Copied values can stay on your clipboard; RomOS clears it when it can") | ST-19, SHELL-17 |
| **S-SET-NOTIFY** | Card payment reminders (switch, days, time) · Notification permission row · Line: "Bills and dates use the Notify switch on each item (Android app)" · **No document or vehicle reminders** (not promised) | ST-20–22, HOME-07 |
| **S-SET-APPEARANCE** | Theme Light / Dark / System | ST-23, SHELL-18 |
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
gate/system screens: 12 · detail variants: 12 · forms: 13 · overlays: 20. Primary navigation destinations: **4**.
