# Low-fidelity wireframes

Phase: P2 Define · WP4 · Author: Senior UX Architect · Date: 2026-12-04 · **Revised 2026-12-04 (brief 02b)**: word labels on row actions, Add out of the copy column,
one chip row + Filters, no amounts in the Vault, bills only in Money, CVV separated, Open site on passwords, Mark paid as a labelled trailing button, privacy switch, T3 validates on press.
**Monochrome, structure only.** No colour, type, brand or spacing decisions. Widths are indicative (phone ≈ 40 columns = 375 px; desktop ≈ 100
columns = 1280 px). All data is fictional. Privacy mode is **on** in every frame unless noted.

Legend: `[Button]` tappable button · `(•)` control · `▸` opens · `⧉` copy · `◉` reveal · `⋯` overflow · `•••• 4821` masked S2 · `₹ ••••` masked S3 ·
`••••••••` S1 · `[⌕ …]` search field · `▔▔` sticky edge (unsticks on short screens) · `‖` divider/gap before CVV · `[Privacy on ●]` the privacy switch.

---

## W1. Phone shell + Home (S-SHELL, S-HOME)

```
┌──────────────────────────────────────┐
│ RomOS          [Privacy on ●]  ⟳ (RJ)│  top bar: privacy switch, sync, avatar
├──────────────────────────────────────┤
│ QUICK ACCESS                Edit pins│  no search field: the Search tab owns E1
│ Pinned                               │
│ ◆ Gmail          ravi@…              │
│        [⧉ Username] [⧉ Password]     │  word labels
│ ▣ PAN card   •••• 234F               │
│        [◉ Show number] [⧉ Number]    │
│ ▭ SBI Savings · Primary •••• 1234    │  primary bank account, by default
│   [⧉ Account no.] [⧉ IFSC] [⧉ All]   │
│ Recently used                        │
│ ▭ HDFC Regalia •••• 4821             │  order frozen while Home is visible
│   [⧉ Number] [⧉ Expiry 12/28] ‖ [⧉ CVV]
│                                      │
│ NEEDS YOU                            │
│ Overdue and due today                │
│ Electricity bill · Bill              │
│   ₹ •••• · Today         [Mark paid] │  trailing, labelled
│ Regalia card bill · Card · Autopay   │
│   ₹ •••• · 2 d late      [Mark paid] │
│   Show all 3 → Money › Bills & dues  │
│ Expiring soon                        │
│  ▸ Car insurance · expires in 12 days│  display only, no "remind me"
│ Security · Score 72                  │
│  ▸ 3 weak passwords          [Fix]   │
│                                      │
│ Net after card dues ₹ •••• [◉ Show]  │  single-value reveal; line → /money
│ Last changed 3 days ago              │
│                    [Update balances] │  → /money/update
│ [+ Add]                              │  capture, left-aligned (never over copy)
├──────────────────────────────────────┤
│  ⌂ Home   ▤ Vault   ₹ Money   ⌕ Search│  tab bar (4)
└──────────────────────────────────────┘
```
Empty "Needs you" → "Nothing needs you" (one line). Empty vault → welcome block: "Add your first…" [Login] [Card] [Document] [Note] + "or add sample data".
While a toast is visible it sits directly above the tab bar and the content gets matching bottom padding.

## W2. Desktop shell + Home (S-SHELL, S-HOME at 1280)

```
┌────────────────────┬───────────────────────────────────────────────────────────────────────────────┐
│ RomOS          [«] │ Home                                            [Privacy on ●]  ⟳ Up to date│
│ [⌕ Search…     ⌘K] ├───────────────────────────────────────────┬───────────────────────────────────┤
│ [+ New]            │ QUICK ACCESS                     Edit pins │ NEEDS YOU                         │
│                    │ ◆ Gmail  ravi@mail.com [⧉Username][⧉Password]│ Overdue and due today             │
│ ⌂ Home        ●    │ ◆ HDFC NetBanking  ravi01 [⧉Username][⧉Password]│ Electricity · ₹•••• Today [Mark paid]│
│ ▤ Vault            │ ▣ PAN card  •••• 234F  [◉ Show][⧉ Number]  │ Regalia · ₹•••• 2 d late [Mark paid]│
│ ₹ Money            │ ▭ HDFC Regalia •••• 4821                   │ Due in 7 days                     │
│                    │   [⧉ Number] [⧉ Expiry 12/28] ‖ [⧉ CVV]    │ Broadband · ₹•••• Fri [Mark paid] │
│                    │ ▭ SBI Savings •••• 1234                    │ Expiring soon                     │
│                    │      [⧉ Acct no.] [⧉ IFSC] [⧉ All details] │  ▸ Car insurance · 12 days        │
│                    │ ✎ Wi-Fi home  Note hidden                  │  ▸ Passport · 7 months (window)   │
│                    │ ✎ Packing list   3 of 7                    │ Security · Score 72               │
│                    │                                            │  ▸ 3 weak · 1 reused      [Fix]   │
│                    │                                            ├───────────────────────────────────┤
│ ────────────────── │                                            │ Net after card dues      ₹ ••••   │
│ ⚙ Settings         │                                            │ Updated 3 days ago                │
│ 🔒 Lock             │                                            │ [Update balances]   Open Money ▸  │
│                    │                                            │ (Last changed 3 days ago)         │
│ (RJ) Ravi          │                                            │                                   │
└────────────────────┴────────────────────────────────────────────┴───────────────────────────────────┘
```
Sidebar collapses to an icon rail (⌘B outside text fields). No category grid, no KPI tiles, no search field in the content (the sidebar has it).

## W3. Tablet (768) rail

```
┌──────┬───────────────────────────────────────────────────────────┐
│  ⌕   │ Passwords                 [+ Add]  [Privacy on ●] ⟳ (RJ)  │
│ [+]  ├──────────────────────────┬────────────────────────────────┤
│  ⌂   │ list (portrait: full     │ detail (landscape only;        │
│ Home │ width; detail pushes)    │ portrait = single pane + Back) │
│  ▤   │                          │                                │
│ Vault│                          │                                │
│  ₹   │                          │                                │
│ Money│                          │                                │
│  ⚙   │                          │                                │
└──────┴──────────────────────────┴────────────────────────────────┘
```

---

## W4. Global search, phone (S-SEARCH: a plain results page, not a combobox)

**W4a — empty (zero state: a role distinct from Home)**
```
┌──────────────────────────────────────┐
│ [⌕ Search everything     ] [Clear ✕] │  keyboard up (user opened it)
├──────────────────────────────────────┤
│ GO TO                                │
│ ▸ Passwords  ▸ Cards  ▸ Documents    │
│ ▸ Bank accounts  ▸ Money  ▸ More…    │
│ RECENTLY USED                        │  5 items, order frozen while visible
│ ▭ HDFC Regalia •••• 4821             │
│   [⧉ Number] [⧉ Expiry 12/28] ‖ [⧉ CVV]
│ ▭ SBI Savings •••• 1234              │
│   [⧉ Account no.] [⧉ IFSC] [⧉ All]   │
│ ▣ Car insurance policy               │
│ COMMANDS                             │
│ ▸ Update balances  ▸ Add a password  │
│ ▸ Generate password                  │
│ (no search history is kept)          │
├──────────────────────────────────────┤
│ ⌂ Home   ▤ Vault   ₹ Money  [⌕ Search]│
└──────────────────────────────────────┘
```

**W4b — typing "hdfc" (results with inline copy; re-rank only after 300 ms idle)**
```
┌──────────────────────────────────────┐
│ [⌕ hdfc                  ] [Clear ✕] │
├──────────────────────────────────────┤
│ (All 7) (Passwords 2) (Cards 2)      │  toggle buttons, appear with results
│ (Bank 1) (Notes 1) (Bills 1)         │
│ PASSWORDS                            │
│ ◆ HDFC NetBanking  ravi01            │
│   [⧉ Username] [⧉ Password]          │
│   [↗ Open site]                      │
│ ◆ HDFC Credit Card portal            │
│   [⧉ Username] [⧉ Password]          │
│   [↗ Open site]                      │
│ CARDS                                │
│ ▭ HDFC Regalia  Credit •••• 4821     │
│   [⧉ Number] [⧉ Expiry 12/28] ‖ [⧉ CVV]
│ ▭ HDFC Millennia Debit •••• 7710     │
│   [⧉ Number] [⧉ Expiry 03/27] ‖[No CVV]  missing value: focusable, says why
│ BANK ACCOUNTS                        │
│ ▭ HDFC Savings  •••• 1234            │
│   [⧉ Account no.] [⧉ IFSC] [⧉ All]   │
│ NOTES                                │
│ ✎ Locker key  · Matches note text    │  privacy-safe snippet
│ BILLS (MONEY)                        │
│ Regalia card bill · ₹ •••• 2 d late  │
│                          [Mark paid] │
│ COMMANDS                             │  always last, never the default row
│ ▸ Add "hdfc" as a note               │
└──────────────────────────────────────┘
```
After tapping [⧉ Password]: toast directly above the tab bar → "Copied password for HDFC NetBanking · Clear your clipboard when you're done" (honest wording, §6);
the list gets bottom padding so the toast covers no row. Status "7 results" is announced once typing pauses.

**W4c — no results**
```
│ [⌕ hdfx                  ] [Clear ✕] │
│ Nothing matches "hdfx".              │
│ Try a name, bank, tag, last 4 digits │
│ or a word from a note.               │
│ [Add "hdfx" as a note] [Clear search]│
```

## W5. Desktop palette (O-SEARCH: modal dialog + grid combobox)

```
                 ┌────────────────────────────────────────────────────────────────────┐
                 │ Search RomOS                                               [Close] │  dialog
                 │ ⌕ regalia▏                                                         │  combobox (Editing)
                 ├────────────────────────────────────────────────────────────────────┤
                 │ CARDS                                                              │  grid rows
                 │▶[▭ HDFC Regalia  Credit •••• 4821] [⧉ Number][⧉ Expiry] ‖ [⧉ CVV] │  ↓ → Navigating; item cell active
                 │ BILLS (MONEY)                                                      │
                 │  [Regalia card bill   ₹ ••••   Overdue 2 days]       [Mark paid]   │
                 │ COMMANDS                                                           │
                 │  [▸ Update balances]                                               │
                 ├────────────────────────────────────────────────────────────────────┤
                 │ ↓ results  →← actions  Enter open/run  ⌘⇧C copy number  Esc back   │
                 │ ⌘↵ all results · Ctrl+K is RomOS's while it has focus              │
                 └────────────────────────────────────────────────────────────────────┘
```
Enter on an action cell runs it and keeps the palette open; Enter on the item cell opens the item and closes the palette. ⌘⇧C never copies a password.

---

## W6. Passwords (Vault › Passwords), phone: list → detail

**W6a — list (S-VAULT[logins]): three chrome rows above the first item**
```
┌──────────────────────────────────────┐
│ Passwords  [+ Add] [Privacy on ●] (RJ)│ 1 top bar ("Add" = "Add password"); sync in avatar at 320
├──────────────────────────────────────┤
│ [⌕ Filter passwords                ] │ 2 filter field
│ [All types]│(All)(Passwords●)(Cards)…│[Filters]│ 3 fixed · scrolls · fixed
│ PINNED · 42 saved · 3 weak · 1 reused│  summary lives in the first section header
│ ◆ Gmail       ravi@mail.com          │
│        [⧉ Username] [⧉ Password]     │
│        [↗ Open site]                 │
│ ◆ HDFC NetBanking  ravi01            │
│        [⧉ Username] [⧉ Password]     │
│        [↗ Open site]                 │
│ ALL PASSWORDS · A                    │
│ ◆ Amazon       ravi@mail.com         │
│        [⧉ Username] [⧉ Password]     │
│ amazon.in (2 logins)                 │  same site = label, not accordion
│ ◆ Amazon (work) r.j@work.in          │
│        [⧉ Username] [⧉ Password]     │
│ ◆ Amazon Pay   98•• …                │
│     [No username] [⧉ Password]       │  missing value keeps its slot
├──────────────────────────────────────┤
│ ⌂ Home  [▤ Vault]  ₹ Money   ⌕ Search│
└──────────────────────────────────────┘
```
Filter "netfl" with no local match → "Elsewhere in your vault (1)" with Netflix's row (inline copy) at the top, then "Search everywhere".

**W6b — detail (D-LOGIN, full-screen page)**
```
┌──────────────────────────────────────┐
│ ‹ Back          Gmail       [Edit] ⋯ │  ⋯ = Pin, Delete (last); context "Vault › Passwords"
├──────────────────────────────────────┤
│ ◆ Gmail                              │
│   mail.google.com · Email            │
│                                      │
│ Username · Personal email            │
│ ravi@mail.com                    [⧉] │
│ Password                             │
│ ••••••••          [◉ Show] [⧉ Copy]  │  S1: masked even with privacy off
│ Strength: strong                     │
│ Website                              │
│ mail.google.com   [⧉ Copy] [↗ Open site]
│                                      │
│ ⚠ Reused in 1 other login (Drive)    │  alert section, expanded
│   [Update saved password]            │
│ ▸ Recovery · ravi.alt@mail.com       │  collapsed, summary in header
│ ▸ Custom fields · 1                  │
│ ▸ Notes · hidden                     │
│ ▸ Related items · 2                  │
│ Added 3 Jan 2024 · Updated 2 Nov     │
└──────────────────────────────────────┘
```

**W6c — desktop split (Enter on a row moves focus to the detail; Esc returns it)**
```
┌────────────────────┬──────────────────────────────────────┬───────────────────────────────────────────┐
│ sidebar            │ Passwords                   [+ Add]  │ Vault › Passwords                         │
│                    │ [⌕ Filter passwords            /]    │ Gmail                         [Edit] [⋯]  │
│                    │ (All)(My details)(Passwords●)(Cards) │ mail.google.com · Email                   │
│                    │ (Documents)(Bank)(Notes)(Emails &    │ Username   ravi@mail.com          [⧉ Copy]│
│                    │ phones)(Dates)(Vehicles)(Shared)     │ Password   ••••••••    [◉ Show]  [⧉ Copy] │
│                    │ [Filters · 0]                        │ Website    mail.google.com [⧉][↗ Open site]│
│                    │ PINNED · 42 saved · 3 weak · 1 reused│ ⚠ Reused in 1 other login [Update]        │
│                    │▶◆ Gmail  ravi@… [⧉Username][⧉Password]│ ▸ Recovery · ▸ Custom fields · ▸ Notes    │
│                    │ ◆ HDFC NetBanking [⧉Username][⧉Password]│ ▸ Related items (2)    [Back to list]   │
│                    │ ALL PASSWORDS …                      │                                           │
└────────────────────┴──────────────────────────────────────┴───────────────────────────────────────────┘
```
At 1024–1279 the sidebar collapses to the rail while a detail is open, keeping the list ≥ 375 px.

---

## W7. Credit card detail with copy actions (D-CARD), phone

```
┌──────────────────────────────────────┐
│ ‹ Back      HDFC Regalia   [Edit] ⋯  │
├──────────────────────────────────────┤
│ ┌──────────────────────────────────┐ │
│ │ HDFC · Regalia · Credit           │ │  card face (low-fi); follows privacy
│ │ •••• •••• •••• 4821      12/28   │ │  and the same reveal as the field
│ └──────────────────────────────────┘ │
│ BILL                                 │  open bill first (alert section)
│ ₹ ••••   Due 25 Dec · Overdue 2 days │
│ Previous bill not paid               │  carried-over marker
│ [Mark paid]            [Edit bill]   │
│                                      │
│ Card number                          │
│ •••• •••• •••• 4821         [◉] [⧉]  │
│ Expiry                               │
│ 12/28                            [⧉] │  copy now exists (C-U11)
│ Name on card                         │
│ RAVI JAIN                        [⧉] │
│ CVV                                  │  separated from Number by two rows
│ •••                [◉ Show] [⧉ Copy] │  S1
│ [⧉ Copy summary]   [Share summary]   │  end of the primary block (DEB-09)
│                                      │
│ Owed  ₹ •••• of ₹ •••• [◉ Show][Update]│  amount + Update in the detail too
│ ▸ Billing · statement 5th, due 25th  │
│ ▸ Bill history · 6                   │
│ ▸ Balance history                    │
│ ▸ Benefits · ▸ Card type · ▸ Notes   │
│ ▸ Related items · 1                  │
└──────────────────────────────────────┘
```
Notification `/credit-cards?id=…` lands here, scrolled to BILL.

---

## W8. Money + bulk balance update

**W8a — Money, phone (S-MONEY): the single home for bills**
```
┌──────────────────────────────────────┐
│ Money          [Privacy on ●]  ⟳ (RJ)│
├──────────────────────────────────────┤
│ Net after card dues                  │
│ ₹ ••••                     [◉ Show]  │  single value, privacy stays on
│ In accounts, wallets, investments ₹••│
│ Owed on cards                   ₹ •• │
│ [Update all]  [Move money]  [+ Add]  │
│                                      │
│ BILLS & DUES               [+ Add bill]  every status, no 30-day cap
│ Overdue                              │
│ Regalia card bill · Card             │
│  ₹ •••• · 2 d late · Autopay HDFC    │
│  Previous bill not paid  [Mark paid] │
│ Due in 7 days                        │
│ Electricity · Bill ₹ •••• Today      │
│                          [Mark paid] │
│ Later                                │
│ Amex card bill · Card · 18 Jan       │
│  No amount yet           [Mark paid] │
│ ▸ Completed · 6                      │  collapsed
│ BANK ACCOUNTS      ₹ ••••   [+ Add]  │
│ HDFC Savings ₹ •••• · 3 d   [Update] │  row → detail; Update = inline field
│ SBI Salary   ₹ •••• · 3 d   [Update] │
│ CREDIT CARDS · owed  ₹ ••••  [+ Add] │
│ HDFC Regalia ₹ •••• of ₹ •••• [Update]
│ WALLETS & CASH              [+ Add]  │  Cash's Add hidden once cash exists
│ Paytm wallet ₹ ••••         [Update] │
│ Cash         ₹ ••••         [Update] │
│ INVESTMENTS                 [+ Add]  │
│ Index fund ₹ •••• invested ₹ ••[Update]
│ SMS · last checked 10:42 · 2 updates │  Android only
├──────────────────────────────────────┤
│ ⌂ Home   ▤ Vault  [₹ Money]  ⌕ Search│
└──────────────────────────────────────┘
```

**W8b — Update all (S-MONEY-UPDATE), privacy on**
```
┌──────────────────────────────────────┐
│ ‹ Money     Update balances   [Done] │
├──────────────────────────────────────┤
│ Type the latest amount, or tap       │
│ "No change". RomOS records when a    │
│ balance changes, not when you check. │
│ BANK ACCOUNTS                        │
│ HDFC Savings  was ₹ •••• [◉] · 3 d   │  single-value reveal
│ New balance                          │  visible label (not a placeholder)
│ [                       ] [No change]│
│ SBI Salary    was ₹ •••• · 3 d       │
│ [ 84,250             ✓ Saved · Undo] │  just saved
│ ICICI         was ₹ •••• · 9 d       │
│ Checked · no change                  │  session only; age not reset
│ CREDIT CARDS · amount owed           │
│ HDFC Regalia  was ₹ •••• · 9 d       │
│ Amount owed                          │
│ [                       ] [No change]│
│ INVESTMENTS …                        │
│▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔│
│ Net after card dues  ₹ ••••   [Done] │  sticky above the keyboard (unsticks on short screens)
└──────────────────────────────────────┘
```
Enter = save + next row; Enter on an empty field = No change. "No change" writes nothing (no existing save refreshes the date) and moves on, announcing
"No change for ICICI. Next: HDFC Regalia". Done → "2 changed, 4 checked". The field never reveals the old value on focus.

**W8c — Money, desktop**
```
┌────────────┬───────────────────────────────────────────┬──────────────────────────────────────┐
│ sidebar    │ Money                    [Privacy on ●]   │ Money › HDFC Savings        [Edit][⋯]│
│            │ Net after card dues ₹ ••••  [◉ Show]      │ Balance  ₹ ••••  Changed 3 d [Update]│
│            │ [Update all] [Move money] [+ Add]         │ Account no. •••• 1234 [◉ Show][⧉ Copy]│
│            │ BILLS & DUES (3 overdue) …  BANK ACCOUNTS │ IFSC HDFC0001234              [⧉]    │
│            │▶HDFC Savings  ₹ ••••  3 d ago  [Update]   │ [⧉ Copy all details] [Share details] │
│            │ SBI Salary    ₹ ••••  3 d ago  [Update]   │ ▸ Balance history ▸ Linked cards (2) │
│            │ CREDIT CARDS … WALLETS … INVESTMENTS …    │ ▸ Branch ▸ Account info              │
└────────────┴───────────────────────────────────────────┴──────────────────────────────────────┘
```

---

## W9. Documents: list → preview → share (phone)

**W9a — list (S-VAULT[documents])**
```
┌──────────────────────────────────────┐
│ Documents [+ Add] [Privacy on ●] (RJ)│
│ [⌕ Filter documents (#tag)         ] │
│ [All types]│(Passwords)(Cards)(Docs●)…│[Filters · 1]
│ EXPIRING OR MISSING INFO    [Select] │  Select = the Documents extension
│ ▣ Car insurance  expires in 12 days  │
│ IDENTITY                             │
│ ▣ PAN card   •••• 234F               │
│        [◉ Show number] [⧉ Number]    │
│ ▣ Passport   •••• 7781               │
│        [◉ Show number] [⧉ Number]    │
│ HEALTH & INSURANCE                   │
│ ▣ Health policy •••• 0045            │
│        [◉ Show number] [⧉ Number]    │
│ VEHICLE PAPERS                       │
│ ▤ Swift · RC          2 files        │  presented from Vehicle.documents
│ ▤ Swift · PUC   expires in 40 days   │
└──────────────────────────────────────┘
```

**W9b — detail with inline preview (D-DOC)**
```
┌──────────────────────────────────────┐
│ ‹ Back         Passport    [Edit] ⋯  │
├──────────────────────────────────────┤
│ Passport · Ravi Jain                 │
│ Valid till 14 Aug 2031               │
│ Number                               │
│ •••• 7781                   [◉] [⧉]  │  one reveal = face + field
│ ┌──────────────────────────────────┐ │
│ │        [ preview: page 1 ]        │ │
│ │                                   │ │
│ └──────────────────────────────────┘ │
│ [◻ front] [◻ back]    2 files        │  thumbnails
│ [Open full screen] [Download]        │
│ [Share…]                             │  primary block (FP-9)
│ SHARING · 1 active link              │  expanded when links are live
│  Visa agent · 23 h left  [⧉ Copy link]  row → D-SHARE (Revoke lives there)
│ ▸ Details · holder, DOB, place       │  S4 masked inside
│ ▸ Dates & issuer                     │
│ ▸ Related items · 1                  │
└──────────────────────────────────────┘
```

**W9c — share (O-SHARE, full-screen page on phone)**
```
┌──────────────────────────────────────┐
│ ✕ Cancel    Share Passport           │
├──────────────────────────────────────┤
│ Files included                       │
│ [✓] passport-front.jpg               │
│ [✓] passport-back.jpg                │
│ Link works for                       │
│ (1 hour) (●24 hours) (7 days) (30 d) │
│ (Custom…)                            │
│ For (optional)  [ Visa agent       ] │
│ [✓] Allow download                   │
│ ▸ Extra protection · password, views │
│ The recipient sees a copy of today's │
│ version.                             │
│▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔│
│ [Create link]                        │
└──────────────────────────────────────┘
          ↓ after encrypting/uploading
┌──────────────────────────────────────┐
│ ✓ Link ready · expires in 24 hours   │
│ romos…/s/…#key        [⧉ Copy link]  │
│ [Share via…]                         │
│ Anyone with this link can open it.   │
│ The key is part of the link.         │
│ [Create another]   [Done]            │
└──────────────────────────────────────┘
```
Offline: "Create link" stays focusable; pressing it (or the visible text next to it) says "Needs a connection". Back is blocked while encrypting/uploading, with "Creating link… Please wait".

---

## W10. Add / capture flow (O-CAPTURE → F-LOGIN), phone

```
 Home  ── tap [+ Add] ──►   (in a Vault type view, [+ Add] opens that type's form directly)
┌──────────────────────────────────────┐
│ ▁▁▁▁                               ✕ │  bottom sheet (one at a time)
│ ┌──────────────────────────────────┐ │
│ │ Write a note or paste a link      │ │  focus (user opened capture)
│ └──────────────────────────────────┘ │
│                              [Save]  │
│ Or add:                              │
│ [Note] [Checklist] [Link] [Login]    │
│ [Card] [Document]  [Bill] [Date]     │
│ [More types…]                        │
└──────────────────────────────────────┘
        └─ tap [Login] ─►
┌──────────────────────────────────────┐
│ ✕ Cancel       New login             │
├──────────────────────────────────────┤
│ Website or app                       │
│ [ netflix.com                      ] │  name + category auto-filled
│ Saved as netflix.com                 │
│ Password                             │
│ [ ••••••••••    ] [◉] [Paste] [Gen]  │
│ Strength: good                       │
│ Username                             │
│ [ ravi@mail.com            ] [📖]    │  pick from saved emails/mobiles
│ (Use ravi@mail.com · profile)        │  personal-detail chip
│ Name        [ Netflix              ] │
│ Category    [ Other ▾ ]              │
│ [ ] Pin to Home                      │
│ ▸ Recovery, notes, custom fields     │  header lists contents; opens on value/error
│▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔│
│ [Save login]                         │
└──────────────────────────────────────┘
        └─ save ─► D-LOGIN (Netflix) opens · toast "Netflix saved"
```
Note path: type text in the sheet → [Save] → toast "Note added · Open". Checklist: [Checklist] turns the field into lines (Enter = new item).

---

## W11. Settings entry (O-ACCOUNT-MENU → S-SETTINGS), phone

```
 tap (RJ) ─►                              ┌──────────────────────────────────────┐
┌──────────────────────┐                  │ ‹ Back        Settings               │
│ Ravi Jain            │                  ├──────────────────────────────────────┤
│ 🔒 Lock vault         │                  │ ACCOUNT  Ravi Jain · ravi@mail.com   │
│ ▸ My details         │ ── Settings ──►  │ Member since 2023 · Vault ID ••••    │
│ ▸ Settings           │                  │ ▸ My details                         │
│                      │                  │ ▸ Security     Recovery key set      │
│                      │                  │ ▸ Privacy      On                    │
│ ⎋ Sign out           │                  │ ▸ Notifications  Card reminders on   │
└──────────────────────┘                  │ ▸ Appearance   System                │
                                          │ ▸ Data & backup                      │
                                          │ ▸ Offline      Ready                 │
                                          │ ▸ About        v4.2                  │
                                          └──────────────────────────────────────┘
```
Desktop: Settings in the sidebar footer, two-pane (index | section). Phone also reaches My details from the Vault chip "My details".

---

## W12. Erase vault — T3 flow (O-T3-ERASE), a page on phone and desktop

```
┌──────────────────────────────────────┐
│ ‹ Cancel     Erase vault data        │
├──────────────────────────────────────┤
│ This permanently erases your vault   │
│ on every device. It can't be undone. │
│                                      │
│ 1  WHAT WILL BE ERASED               │
│    Passwords: 42                     │
│    Cards: 6                          │
│    Bank accounts: 3                  │
│    Documents: 18                     │
│    Notes: 37                         │
│    Bills and dates: 12               │
│    Vehicles: 1                       │
│    Wallets & investments: 5          │
│    Files (documents, vehicle papers, │
│    attachments): 47                  │  B6: every file source
│    Share links: 2 stop working       │
│ KEPT: your profile, emails & phones, │  verified KEPT_ON_ERASE
│ and preferences                      │
│                                      │
│ 2  BACK IT UP FIRST                  │
│    [Export backup]                   │
│    ✓ Backup saved: vault-2026-12-04  │  (after export returns here)
│                                      │
│ 3  MASTER PASSWORD                   │
│    [ ••••••••••••            ] [◉]   │
│                                      │
│ 4  Type ERASE to confirm             │  phrase in the label; no autocaps/autocorrect
│    [ erase                     ]     │  case-insensitive, trimmed
│                                      │
│▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔│
│ [ Erase 124 items and 47 files ]     │  always enabled; validates on press
│ (on press with errors: inline at 3/4,│
│  focus to the first; nothing erased) │
└──────────────────────────────────────┘
          ↓
┌──────────────────────────────────────┐
│ Your vault is empty.                 │
│ Your profile, emails & phones were   │
│ kept.                                │
│ [Go to Home]                         │
└──────────────────────────────────────┘
```
Delete account uses the same page with `DELETE`, "Nothing is kept", and "You'll be signed out on 3 devices" (count from the sessions list when available; otherwise "every device", no estimate).
Android Back at any step = cancel; while erasing, Back does nothing and announces "Erasing… Please wait". On desktop this is a page in the Settings pane; Export backup is the only dialog over it.

## W13. T1 delete with undo and a T2 confirm (for contrast)

```
T1 (delete a bank account, from D-BANK ⋯ → Delete)          T2 (delete one file, from D-DOC preview)
┌──────────────────────────────────────┐                ┌──────────────────────────────────────┐
│ … list returns …                     │                │ Delete passport-back.jpg?            │
│                                      │                │ It's removed from Passport for good. │
│┌────────────────────────────────────┐│                │ This can't be undone.                │
││ Deleted HDFC Savings and 1 linked  ││                │                                      │
││ debit card.     [Undo] [Close]     ││ until closed   │ [Cancel]  (focused)                  │
│└────────────────────────────────────┘│                │ [Delete passport-back.jpg]           │
└──────────────────────────────────────┘                └──────────────────────────────────────┘
```
