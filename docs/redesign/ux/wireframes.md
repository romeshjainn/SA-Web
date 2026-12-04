# Low-fidelity wireframes

Phase: P2 Define · WP4 · Author: Senior UX Architect · Date: 2026-12-04
**Monochrome, structure only.** No colour, type, brand or spacing decisions. Widths are indicative (phone ≈ 40 columns = 375 px; desktop ≈ 100
columns = 1280 px). All data is fictional. Privacy mode is **on** in every frame unless noted.

Legend: `[Button]` tappable button · `(•)` control · `▸` opens · `⧉` copy · `◉` reveal · `⋯` overflow · `•••• 4821` masked S2 · `₹ ••••` masked S3 ·
`••••••••` S1 · `[⌕ …]` search field · `▔▔` sticky edge.

---

## W1. Phone shell + Home (S-SHELL, S-HOME)

```
┌──────────────────────────────────────┐
│ RomOS              (◉ Hidden) ⟳  (RJ)│  top bar: privacy state, sync, avatar
├──────────────────────────────────────┤
│ [⌕ Search everything               ] │  → /search (keyboard up)
│                                      │
│ QUICK ACCESS                Edit pins│
│ ┌──────────────────────────────────┐ │
│ │ ◆ Gmail          ravi@…   [⧉U][⧉P]│ │  pinned login: copy user / password
│ │ ◆ HDFC NetBanking ravi01  [⧉U][⧉P]│ │
│ │ ▣ PAN card   •••• 234F     [⧉ No.]│ │  pinned document
│ │ ▭ HDFC Regalia •••• 4821          │ │  recently used card
│ │   [⧉ Number] [⧉ 12/28] [⧉ CVV]    │ │  action strip
│ │ ✎ Wi-Fi home   Note hidden        │ │  pinned note (privacy on)
│ └──────────────────────────────────┘ │
│                                      │
│ NEEDS YOU                            │
│ Overdue and due today                │
│ (○) Electricity bill  ₹ ••••  Today  │  (○) = Mark paid
│ (○) Regalia card bill ₹ •••• 2d late │
│ Expiring soon                        │
│  ▸ Car insurance · expires in 12 days│  display only, no "remind me"
│ Security · Score 72                  │
│  ▸ 3 weak passwords          [Fix]   │
│                                      │
│ Net after card dues   ₹ ••••    ▸    │  → /money
│ Updated 3 days ago  [Update balances]│  → /money/update
│                                  (+) │  FAB: capture
├──────────────────────────────────────┤
│  ⌂ Home   ▤ Vault   ₹ Money   ⌕ Search│  tab bar (4)
└──────────────────────────────────────┘
```
Empty attention → "Nothing needs you" (one line). Empty vault → welcome block: "Add your first…" [Login] [Card] [Document] [Note] + "or add sample data".

## W2. Desktop shell + Home (S-SHELL, S-HOME at 1280)

```
┌────────────────────┬───────────────────────────────────────────────────────────────────────────────┐
│ RomOS          [«] │ Home                                               (◉ Privacy on)  ⟳ Up to date│
│ [⌕ Search…     ⌘K] ├───────────────────────────────────────────┬───────────────────────────────────┤
│ [+ New]            │ QUICK ACCESS                     Edit pins │ NEEDS YOU                         │
│                    │ ◆ Gmail       ravi@mail.com  [⧉ User][⧉ Pw]│ Overdue and due today             │
│ ⌂ Home        ●    │ ◆ HDFC NetBanking  ravi01    [⧉ User][⧉ Pw]│ (○) Electricity bill ₹ •••• Today │
│ ▤ Vault            │ ▣ PAN card  •••• 234F             [⧉ No.]  │ (○) Regalia bill ₹ •••• 2 d late  │
│ ₹ Money            │ ▭ HDFC Regalia •••• 4821                   │ Due in 7 days                     │
│                    │      [⧉ Number] [⧉ Expiry 12/28] [⧉ CVV]   │ (○) Broadband ₹ •••• Fri          │
│                    │ ▭ SBI Savings •••• 1234                    │ Expiring soon                     │
│                    │      [⧉ Acct no.] [⧉ IFSC] [⧉ All details] │  ▸ Car insurance · 12 days        │
│                    │ ✎ Wi-Fi home  Note hidden                  │  ▸ Passport · 7 months (window)   │
│                    │ ✎ Packing list   3 of 7                    │ Security · Score 72               │
│                    │                                            │  ▸ 3 weak · 1 reused      [Fix]   │
│                    │                                            ├───────────────────────────────────┤
│ ────────────────── │                                            │ Net after card dues      ₹ ••••   │
│ ⚙ Settings         │                                            │ Updated 3 days ago                │
│ 🔒 Lock             │                                            │ [Update balances]   Open Money ▸  │
│ (RJ) Ravi          │                                            │                                   │
└────────────────────┴────────────────────────────────────────────┴───────────────────────────────────┘
```
Sidebar collapses to an icon rail (⌘B). No category grid, no KPI tiles.

## W3. Tablet (768) rail

```
┌──────┬───────────────────────────────────────────────────────────┐
│  ⌕   │ Vault › Logins                        (◉ Hidden) ⟳  (RJ)  │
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

## W4. Global search, phone (S-SEARCH)

**W4a — empty (zero state)**
```
┌──────────────────────────────────────┐
│ [⌕ Search everything           ] [✕] │  keyboard up (user opened it)
├──────────────────────────────────────┤
│ PINNED                               │
│ ◆ Gmail                   [⧉U][⧉P]   │
│ ▣ PAN card  •••• 234F      [⧉ No.]   │
│ RECENTLY USED                        │
│ ▭ HDFC Regalia •••• 4821             │
│   [⧉ Number] [⧉ 12/28] [⧉ CVV]       │
│ ▭ SBI Savings •••• 1234              │
│   [⧉ Acct no.] [⧉ IFSC] [⧉ Details]  │
│ ▣ Car insurance policy               │
│ TRY                                  │
│ ▸ Update balances   ▸ Add a login    │
│ (no search history is kept)          │
├──────────────────────────────────────┤
│ ⌂ Home   ▤ Vault   ₹ Money  [⌕ Search]│
└──────────────────────────────────────┘
```

**W4b — typing "hdfc" (results with inline copy)**
```
┌──────────────────────────────────────┐
│ [⌕ hdfc                        ] [✕] │
├──────────────────────────────────────┤
│ (All 7) (Logins 2) (Cards 2) (Bank 1)│  type chips appear with results
│ (Notes 1) (Bills 1)                  │
│ LOGINS                               │
│ ◆ HDFC NetBanking  ravi01 [⧉U][⧉P]   │
│ ◆ HDFC Credit Card portal [⧉U][⧉P]   │
│ CARDS                                │
│ ▭ HDFC Regalia  Credit •••• 4821     │
│   [⧉ Number] [⧉ 12/28] [⧉ CVV]       │
│ ▭ HDFC Millennia Debit •••• 7710     │
│   [⧉ Number] [⧉ 03/27] [⧉ CVV]       │
│ BANK ACCOUNTS                        │
│ ▭ HDFC Savings  •••• 1234            │
│   [⧉ Acct no.] [⧉ IFSC] [⧉ Details]  │
│ NOTES                                │
│ ✎ Locker key  · Matches note text    │  privacy-safe snippet
│ BILLS & DATES                        │
│ (○) Regalia card bill  ₹ •••• 2d late│
│ COMMANDS                             │
│ ▸ Add "hdfc" as a note               │
└──────────────────────────────────────┘
```
After tapping [⧉P]: toast above the tab bar → "Copied password for HDFC NetBanking · Clear your clipboard when you're done" (honest wording, §6).

**W4c — no results**
```
│ [⌕ hdfx                        ] [✕] │
│ Nothing matches "hdfx".              │
│ Try a name, bank, tag, last 4 digits │
│ or a word from a note.               │
│ [Add "hdfx" as a note]   [Clear]     │
```

## W5. Desktop palette (O-SEARCH)

```
                 ┌────────────────────────────────────────────────────────────────┐
                 │ ⌕ regalia                                                  Esc │
                 ├────────────────────────────────────────────────────────────────┤
                 │ CARDS                                                          │
                 │▶▭ HDFC Regalia  Credit •••• 4821   [⧉ Number][⧉ 12/28][⧉ CVV]  │ active row
                 │ BILLS & DATES                                                  │
                 │  (○) Regalia card bill   ₹ ••••   Overdue 2 days   [Mark paid] │
                 │ COMMANDS                                                       │
                 │  ▸ Update balances                                             │
                 ├────────────────────────────────────────────────────────────────┤
                 │ ↑↓ move  →← actions  Enter open  ⌘C copy number  ⌘↵ all results│
                 └────────────────────────────────────────────────────────────────┘
```

---

## W6. Passwords (Vault › Logins), phone: list → detail

**W6a — list (S-VAULT[logins])**
```
┌──────────────────────────────────────┐
│ Vault              (◉ Hidden) ⟳  (RJ)│
├──────────────────────────────────────┤
│ [⌕ Filter logins                   ] │
│ (All) (Logins●) (Cards) (Documents) ▸│  scrollable chips…
│                         [All types ▾]│  …with a visible full list
│ 42 saved · 3 weak · 1 reused · 2 old │  each count links to a filter
│ (All) (Needs attention 6) (Banking)… │
│ Sort: Name ▾                         │
│ PINNED                               │
│ ◆ Gmail       ravi@mail.com [⧉U][⧉P] │
│ ◆ HDFC NetBanking ravi01    [⧉U][⧉P] │
│ ALL LOGINS                           │
│ A                                    │
│ ◆ Amazon       ravi@mail.com [⧉U][⧉P]│
│ amazon.in (2 logins)                 │  same site = label, not accordion
│ ◆ Amazon (work) r.j@work.in  [⧉U][⧉P]│
│ ◆ Amazon Pay   98•• …        [⧉U][⧉P]│
│ B                                    │
│ ◆ BookMyShow ⚠ weak          [⧉U][⧉P]│
│                                  (+) │  → F-LOGIN
├──────────────────────────────────────┤
│ ⌂ Home  [▤ Vault]  ₹ Money   ⌕ Search│
└──────────────────────────────────────┘
```

**W6b — detail (D-LOGIN, full-screen page)**
```
┌──────────────────────────────────────┐
│ ‹ Back          Gmail       [Edit] ⋯ │  ⋯ = Pin, Share?, Delete (last)
├──────────────────────────────────────┤
│ ◆ Gmail                              │
│   mail.google.com · Email            │
│                                      │
│ Username · Personal email            │
│ ravi@mail.com                    [⧉] │
│ Password                             │
│ ••••••••                    [◉] [⧉]  │  S1: masked even with privacy off
│ Strength: strong                     │
│ Website                              │
│ mail.google.com            [⧉] [↗]   │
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

**W6c — desktop split**
```
┌────────────────────┬──────────────────────────────────┬───────────────────────────────────────────┐
│ sidebar            │ Vault                            │ Gmail                         [Edit] [⋯]  │
│                    │ [⌕ Filter logins            /]   │ mail.google.com · Email                   │
│                    │ (All)(Logins●)(Cards)(Documents) │                                           │
│                    │ (Bank)(Notes)(Emails & phones)   │ Username   ravi@mail.com            [⧉]   │
│                    │ (Bills & dates)(Vehicles)(Shared)│ Password   ••••••••            [◉]  [⧉]   │
│                    │ 42 saved · 3 weak · 1 reused     │ Website    mail.google.com     [⧉]  [↗]   │
│                    │ PINNED                           │ ⚠ Reused in 1 other login [Update]        │
│                    │▶◆ Gmail        ravi@…  [⧉U][⧉P]  │ ▸ Recovery · ▸ Custom fields · ▸ Notes    │
│                    │ ◆ HDFC NetBanking      [⧉U][⧉P]  │ ▸ Related items (2)                       │
│                    │ ALL LOGINS …                     │                                           │
└────────────────────┴──────────────────────────────────┴───────────────────────────────────────────┘
```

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
│ [Mark paid]            [Edit bill]   │
│                                      │
│ Card number                          │
│ •••• •••• •••• 4821         [◉] [⧉]  │
│ Expiry                               │
│ 12/28                            [⧉] │  copy now exists (C-U11)
│ CVV                                  │
│ •••                         [◉] [⧉]  │  S1
│ Name on card                         │
│ RAVI JAIN                        [⧉] │
│ [⧉ Copy summary]   [Share summary]   │
│                                      │
│ Owed  ₹ ••••  of ₹ ••••  [Edit]      │  utilisation masked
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

**W8a — Money, phone (S-MONEY)**
```
┌──────────────────────────────────────┐
│ Money              (◉ Hidden) ⟳  (RJ)│
├──────────────────────────────────────┤
│ Net after card dues                  │
│ ₹ ••••                               │
│ In accounts, wallets, investments ₹••│
│ Owed on cards                   ₹ •• │
│ [Update all]        [Move money] [+] │
│                                      │
│ BANK ACCOUNTS               ₹ ••••   │
│ HDFC Savings  ₹ ••••  3 d ago  [Edit]│  tap amount = inline edit
│ SBI Salary    ₹ ••••  3 d ago  [Edit]│
│ CREDIT CARDS · owed         ₹ ••••   │
│ HDFC Regalia  ₹ ••••  of ₹ •••• [Edit]│
│ Credit used ••%  (masked)            │
│ BILLS & DUES · next 30 days          │
│ (○) Regalia card bill ₹ •••• 2d late │
│ (○) Electricity       ₹ ••••  Today  │
│ (○) Broadband         ₹ ••••  Fri    │
│ WALLETS & CASH                       │
│ Paytm wallet  ₹ ••••           [Edit]│
│ Cash          ₹ ••••           [Edit]│
│ INVESTMENTS                          │
│ Index fund    ₹ ••••  invested ₹ ••  │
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
│ "Still right". Each one saves when   │
│ you move on.                         │
│ BANK ACCOUNTS                        │
│ HDFC Savings      was ₹ •••• · 3 d   │
│ [Enter new balance      ] [Still right]
│ SBI Salary        was ₹ •••• · 3 d   │
│ [ 84,250             ✓ Saved · Undo] │  just saved
│ CREDIT CARDS · amount owed           │
│ HDFC Regalia      was ₹ •••• · 9 d   │
│ [Enter amount owed      ] [Still right]
│ WALLETS & CASH                       │
│ Paytm wallet      was ₹ •••• · 20 d  │
│ [Enter new balance      ] [Still right]
│ INVESTMENTS …                        │
│▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔│
│ Net after card dues  ₹ ••••   [Done] │  sticky above the keyboard
└──────────────────────────────────────┘
```
Enter = save + next row. "Still right" writes nothing ("Unchanged") and moves on. The field never reveals the old value on focus.

**W8c — Money, desktop**
```
┌────────────┬───────────────────────────────────────────┬──────────────────────────────────────┐
│ sidebar    │ Money                     (◉ Privacy on)  │ HDFC Savings                [Edit][⋯]│
│            │ Net after card dues ₹ ••••                │ Balance  ₹ ••••  Updated 3 d  [Edit] │
│            │ [Update all] [Move money] [+ Add]         │ Account no. •••• 1234     [◉][⧉]     │
│            │ BANK ACCOUNTS                             │ IFSC HDFC0001234              [⧉]    │
│            │▶HDFC Savings  ₹ ••••  3 d ago  [Edit]     │ [⧉ Copy all details] [Share details] │
│            │ SBI Salary    ₹ ••••  3 d ago  [Edit]     │ ▸ Balance history ▸ Linked cards (2) │
│            │ CREDIT CARDS … BILLS & DUES … WALLETS …   │ ▸ Branch ▸ Account info              │
└────────────┴───────────────────────────────────────────┴──────────────────────────────────────┘
```

---

## W9. Documents: list → preview → share (phone)

**W9a — list (S-VAULT[documents])**
```
┌──────────────────────────────────────┐
│ [⌕ Filter documents (#tag)         ] │
│ (All) (Favorites) (Due soon 2)       │
│ (Expired) (Missing info) (Vehicle    │
│ papers) …  Sort: Most urgent ▾ [Select]
│ NEEDS ATTENTION                      │
│ ▣ Car insurance  expires in 12 days  │
│ IDENTITY                             │
│ ▣ PAN card   •••• 234F   [◉] [⧉ No.] │
│ ▣ Passport   •••• 7781   [◉] [⧉ No.] │
│ ▣ Aadhaar    •••• 9012   [◉] [⧉ No.] │
│ HEALTH & INSURANCE                   │
│ ▣ Health policy •••• 0045 [◉][⧉ No.] │
│ VEHICLE PAPERS                       │
│ ▤ Swift · RC          2 files        │  presented from Vehicle.documents
│ ▤ Swift · PUC   expires in 40 days   │
│                                  (+) │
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
│ [Share…]                             │  primary for E5
│ ▸ Details · holder, DOB, place       │  S4 masked inside
│ ▸ Dates & issuer                     │
│ ▸ Sharing · 1 active link            │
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
Offline: "Create link" is disabled with "Needs a connection".

---

## W10. Add / capture flow (O-CAPTURE → F-LOGIN), phone

```
 Home  ── tap (+) ──►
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
│ ▸ My details         │                  │ ▸ My details                         │
│ ▸ Settings           │ ── Settings ──►  │ ▸ Security     Recovery key set      │
│ 🔒 Lock vault         │                  │ ▸ Privacy      On                    │
│ ⎋ Sign out           │                  │ ▸ Notifications  Card reminders on   │
└──────────────────────┘                  │ ▸ Appearance   System                │
                                          │ ▸ Data & backup                      │
                                          │ ▸ Offline      Ready                 │
                                          │ ▸ About        v4.2                  │
                                          └──────────────────────────────────────┘
```
Desktop: Settings in the sidebar footer, two-pane (index | section).

---

## W12. Erase vault — T3 flow (O-T3-ERASE), phone full-screen page

```
┌──────────────────────────────────────┐
│ ‹ Cancel     Erase vault data        │
├──────────────────────────────────────┤
│ This permanently erases your vault   │
│ on every device. It can't be undone. │
│                                      │
│ 1  WHAT WILL BE ERASED               │
│    Logins ............... 42         │
│    Cards ................. 6         │
│    Bank accounts ......... 3         │
│    Documents ............ 18         │
│    Notes ................ 37         │
│    Bills & dates ........ 12         │
│    Vehicles .............. 1         │
│    Wallets & investments . 5         │
│    Files (documents, vehicle         │
│    papers, attachments) . 47         │  B6: every file source
│    Active share links .... 2 stop    │
│    Kept: profile, emails & phones,   │
│    preferences                       │
│                                      │
│ 2  BACK IT UP FIRST                  │
│    [Export backup]                   │
│    ✓ Backup saved: vault-2026-12-04  │  (after export returns here)
│                                      │
│ 3  MASTER PASSWORD                   │
│    [ ••••••••••••            ] [◉]   │
│                                      │
│ 4  TYPE  ERASE  TO CONFIRM           │
│    [ erase                     ]     │  case-insensitive, trimmed
│                                      │
│▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔│
│ [ Erase 124 items and 47 files ]     │  disabled until 3 + 4 are valid
└──────────────────────────────────────┘
          ↓
┌──────────────────────────────────────┐
│ Your vault is empty.                 │
│ Your profile and contacts were kept. │
│ [Go to Home]                         │
└──────────────────────────────────────┘
```
Delete account uses the same page with `DELETE`, "Nothing is kept", and "You'll be signed out on every device". Android Back at any step = cancel.

## W13. T1 delete with undo and a T2 confirm (for contrast)

```
T1 (delete a bank account, from D-BANK ⋯ → Delete)          T2 (delete one file, from D-DOC preview)
┌──────────────────────────────────────┐                ┌──────────────────────────────────────┐
│ … list returns …                     │                │ Delete passport-back.jpg?            │
│                                      │                │ It's removed from Passport for good. │
│┌────────────────────────────────────┐│                │ This can't be undone.                │
││ Deleted HDFC Savings and 1 linked  ││                │                                      │
││ debit card.               [Undo]   ││ 10 s           │ [Cancel]  (focused)                  │
│└────────────────────────────────────┘│                │ [Delete passport-back.jpg]           │
└──────────────────────────────────────┘                └──────────────────────────────────────┘
```
