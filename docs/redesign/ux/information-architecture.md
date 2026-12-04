# Information architecture — recommended model ("Library + Money")

Phase: P2 Define · WP4 · Author: Senior UX Architect · Date: 2026-12-04 · **Revised 2026-12-04 (brief 02b)**
Read with: `ia-concepts.md` (why this model), `navigation.md` (how you move), `screens.md` (screen IDs), `interaction-rules.md`, `wireframes.md`.

## 1. Model in one paragraph
RomOS has **four destinations**: **Home** (what I use most + what needs me), **Vault** (every stored object in one library, filtered by type: *details, copied*),
**Money** (balances, owed, and **every bill and due**: *amounts, viewed and edited*; the one job that spans five collections) and **Search** (everything, with copy in the results).
Settings, lock and account sit behind the avatar. Every object has **one detail template** that opens the same way from every surface. Related records
are presented together without changing who owns the data.

## 2. Top-level structure

| Destination | Route | Primary jobs | Not here |
|---|---|---|---|
| **Home** | `/` | E2 quick access, J4 attention, J6 glance, J14 capture | Category grid, KPIs, module tiles, charts, a second search field (the Search tab owns E1) |
| **Vault** | `/vault` + type routes (§5) | E3 browse-and-copy, E5 documents, J3, J8, J13–J15, J9 | **Any amount** (balances, owed, bill amounts), bills, bulk balance editing (§8 amount rule) |
| **Money** | `/money` | E4 update balances, J6 check balances, **J5 all bills and dues (the single bill list)**, investments | Card numbers or CVV (they live in the card detail) |
| **Search** | `/search` (phone screen) / palette (desktop) | E1, J10, fast E3 | Query history |
| Utility: **My details / Settings** | `/me` (read-only view), `/settings/*` | J3 facts (My details); J11 (explained), J12, J16, account, devices, offline, about | Account metadata on My details (it is in Settings) |

## 3. Sitemap

```
RomOS
├─ Home  /                                      S-HOME
│   ├─ Quick access: Pinned · Primary bank account · Recently used (inline copy, order frozen while visible)
│   ├─ Needs you  #attention (non-empty groups only; bill rows → Money)
│   ├─ Money line (net, masked, Show amount) → Money · "Update balances" → /money/update
│   └─ Add (capture) → O-CAPTURE
├─ Vault  /vault                                S-VAULT (All)
│   ├─ My details  /me                          S-ME   (read-only view of personal facts; rows open their source; F-PROFILE at /me?edit=1)
│   ├─ Passwords         /passwords             S-VAULT[logins]       → D-LOGIN, F-LOGIN, O-GENERATOR
│   ├─ Cards             /cards                 S-VAULT[cards]        → D-CARD (credit | debit), F-CARD-*, O-SCAN
│   │    (aliases /credit-cards, /debit-cards keep the kind preset)
│   ├─ Documents         /documents             S-VAULT[documents]    → D-DOC, F-DOC, O-FILE-VIEWER, O-SHARE
│   │    └─ group "Vehicle papers" (presentation of Vehicle.documents) → D-VPAPER
│   ├─ Bank accounts     /bank-accounts         S-VAULT[bank]         → D-BANK, F-BANK
│   ├─ Notes             /notes                 S-VAULT[notes]        → D-NOTE, F-NOTE
│   ├─ Emails & phones   /emails-mobile         S-VAULT[contacts]     → D-CONTACT, F-CONTACT
│   ├─ Dates             /notes/dates           S-VAULT[dates]        → D-REMINDER, F-REMINDER   (dates and birthdays only)
│   ├─ Vehicles          /vehicle               S-VAULT[vehicles]     → D-VEHICLE, F-VEHICLE, D-VPAPER, F-VPAPER
│   └─ Shared links      /shared                S-VAULT[shared]       → D-SHARE, O-CONFIRM (revoke)
├─ Money  /money                                S-MONEY
│   ├─ Headline: net after card dues (+ breakdown)
│   ├─ Bills & dues  #due  (card bills + bill reminders, **every status**: Overdue · Due in 7 days · Later · Completed) → O-MARK-PAID, D-REMINDER, D-CARD, F-BILL, F-REMINDER
│   ├─ Bank accounts (Update per row) → D-BANK
│   ├─ Credit cards owed (Update per row, utilisation) → D-CARD
│   ├─ Wallets & cash · Investments (inline amount) → D-HOLDING, F-HOLDING
│   ├─ Update all  /money/update                S-MONEY-UPDATE
│   └─ Move money                               O-MOVE-MONEY
├─ Search  /search?q=&type=                     S-SEARCH / O-SEARCH (desktop palette)
├─ Capture (action, not a destination)          O-CAPTURE → any F-* form
└─ You (avatar)                                 O-ACCOUNT-MENU
    ├─ Lock vault · My details · Sign out
    └─ Settings  /settings                      S-SETTINGS  (account block: name, sign-in email, member since, vault ID)
        ├─ Security     /settings/security      S-SET-SECURITY  (master password, recovery key, auto-lock, sessions, devices, activity)
        ├─ Privacy      /settings/privacy       S-SET-PRIVACY
        ├─ Notifications /settings/reminders    S-SET-NOTIFY    (URL id kept for compatibility)
        ├─ Appearance   /settings/appearance    S-SET-APPEARANCE
        ├─ Data & backup /settings/data         S-SET-DATA      (export, restore, storage, sample data, Danger zone: erase vault, delete account)
        ├─ Offline      /settings/offline       S-SET-OFFLINE
        └─ About        /settings/about         S-SET-ABOUT
Outside the vault: /login (S-LOGIN) · lock gate (S-LOCK, S-RECOVERY, S-SETUP, S-RECOVERY-KEY) · /s/[token] (S-SHARE-VIEWER)
```
*Settings section IDs are kept as they are today where possible (verify against `components/settings/settings-sections.ts` in P5). `/settings/profile` becomes a client-side hand-off to `/me` (§5.4).*

## 4. Where every object type lives

| Object (contract) | Primary home | Also presented in (same detail, presentation only) | Searchable | Notes |
|---|---|---|---|---|
| Credential | Vault › Passwords | Home quick access (pinned via `favorite`, recent via `lastUsedAt`/`accessedAt`); Search | ✅ | Pin = existing `favorite` |
| Contact | Vault › Emails & phones | My details (primary email/mobile); login and bank details (linked) | ✅ | Not sensitive (G1 #4) |
| Profile (singleton) + PersonalDetails (derived) | **My details** `/me` (read-only view) | Settings index links here; Search ("address", "DOB", "PAN") | ✅ (labels and values; values masked per S4) | Profile rows open F-PROFILE (`updateProfile`); document-derived rows open their document; contact rows open the contact |
| Document | Vault › Documents | Home quick access (`favorite`); attention (expiry); Search; vehicle detail (linked licence) | ✅ incl. **file names** | |
| File | Inside its owner's detail (document, reminder, vehicle paper) | Full-screen viewer | ✅ (file name → owner) | Never a top-level list |
| Vehicle | Vault › Vehicles | Attention (renewals); Search | ✅ | Detail is the standard template (no inline garage) |
| VehicleDocument | Inside D-VEHICLE (owner) | **Vault › Documents, group "Vehicle papers"** (G1 #9); attention (expiry) | ✅ (title, file name) | Opens D-VPAPER in the vehicle context; data stays on `Vehicle.documents` |
| Note (note / link / checklist) | Vault › Notes | Home quick access (`pinned`); Search | ✅ (body matches show only "Matches note text" while privacy is on) | |
| Reminder (bill / date / birthday) | **Bill:** Money › Bills & dues. **Date / birthday:** Vault › Dates | Needs you; Search | ✅ (new) | Not linkable (contract). Same detail D-REMINDER, shown in the context of its home |
| BankAccount | Vault › Bank accounts (details, **no balance on the row**) | **Money › Bank accounts** (balance facet); Home Quick access when `primary`; Search | ✅ full number (normalised), masked in results | Balance shown and edited in Money and in D-BANK |
| DebitCard | Vault › Cards (kind debit) | Inside D-BANK (linked cards) | ✅ | No balance, so not in Money |
| CreditCard | Vault › Cards (kind credit; **no owed amount on the row or header**) | **Money › Credit cards owed**; card bills in Money › Bills & dues and Needs you | ✅ | |
| CardStatement / CardBill | Inside D-CARD (credit) "Bills" section | **Money › Bills & dues** (the single bill list); Needs you | via card | Ownership stays on CreditCard |
| Holding (wallet, cash, MF, stock) | **Money** (Wallets & cash, Investments) | Search | ✅ (new; name and kind, never amount) | Not in Vault (no non-money facet) |
| MoneySummary (derived) | Money headline | Home money line | — | One consistent label (§6.3) |
| Share | Vault › Shared links | D-DOC "Sharing" section | ✅ (recipient, document titles) | |
| Preferences | Privacy toggle (shell) + Settings › Privacy / Notifications | — | Commands | |
| Vault session, lock prefs | Gate screens; Settings › Security | Account menu (Lock) | Commands | |
| Account: sessions, devices, events, backup | Settings › Security / Data & backup | — | Commands | |

## 5. URL and deep-link scheme

### 5.1 Principles
1. **One object, one canonical address**: `/<collection-route>?id=<id>`. This is what `hrefForItem` (`lib/relations.ts:348`) already generates, so related-item
   links, search results and notifications keep working **with no change to `lib/`**.
2. **Collection routes become Vault views, not destinations.** Each existing collection route renders S-VAULT with its type preselected. Every view follows
   **one S-VAULT specification** with a short, closed list of per-type extensions (`screens.md` §2 S-VAULT). (Corrected claim: the first pass said "no per-type page
   design" while specifying bespoke toolbars; the critique was right, R2.)
3. **No server redirects for anything a notification or offline user can hit.** A server redirect inside a warmed offline shell is unverified
   behaviour. Legacy paths are therefore *rendering aliases* of the same Vault view, not redirects (§5.4).
4. **List state lives in the URL** (`q`, `type`, `kind`, `filter`, `tag`, `sort`, `tab`), except number-like search queries, which stay in UI memory (`screens/search.md` §3.5, Q-S1). Filter and search changes **replace** history. Opening a detail
   **pushes** on phone (Back closes it) and **replaces** on desktop split view (Back doesn't walk through every row you clicked).
5. **Transient overlays are not in the URL** (capture, copy feedback, confirms, file viewer, share sheet), with two exceptions: detail (`id`) and edit (`edit=1`),
   because Android Back and refresh must restore them.
6. **No URL starts a destructive flow.** Erase vault, delete account, revoke and clear local data have no query parameter.

### 5.2 Route table
| Route | Screen | Query parameters | Status |
|---|---|---|---|
| `/` | S-HOME | `#attention` | Existing route, new content |
| `/search` | S-SEARCH | `q` (**not written for number-like queries**, `screens/search.md` §3.5; owner question Q-S1), `type` (logins, cards, documents, bank, notes, contacts, dates, vehicles, shared, money, settings; **proposed: `me` for My details**, owner/orchestrator question Q-S3, undecided) | **New** |
| `/vault` | S-VAULT (All) | `q`, `new=1` (opens capture picker) | **New** |
| `/me` | S-ME (read-only view) | `edit=1` (F-PROFILE form page) | **New** |
| `/passwords` | S-VAULT[logins] | `q`, `filter=attention\|social\|banking\|work\|shopping\|email\|custom`, `sort=name\|used`, `id`, `edit=1`, `new=1` | Existing |
| `/cards` | S-VAULT[cards] | `kind=credit\|debit`, `q`, `filter=due\|expiring`, `id` (resolved in credit, then debit), `edit=1`, `new=credit\|debit` | **New** |
| `/credit-cards` | S-VAULT[cards] with `kind=credit` preset | `id`, `edit=1`, `new=1` | Existing (alias). **Notification target** |
| `/debit-cards` | S-VAULT[cards] with `kind=debit` preset | `id`, `edit=1`, `new=1`, `account=<bankId>` | Existing (alias) |
| `/bank-accounts` | S-VAULT[bank] | `q`, `id`, `edit=1`, `new=1` | Existing |
| `/documents` | S-VAULT[documents] | `q`, `filter=favorites\|expired\|due-soon\|missing\|vehicle-papers\|<typeId>`, `tag`, `sort=urgent\|updated\|name\|expiry`, `id`, `edit=1`, `new=1` | Existing |
| `/vehicle` | S-VAULT[vehicles] | `id`, `paper=<vehicleDocumentId>`, `edit=1` (+ `focus=<field>` to open the form on one renewal date), `new=1` | Existing |
| `/notes` | S-VAULT[notes] | `q`, `view=pinned\|favorites`, `type=note\|link`, `category`, `tag`, `archived=1`, `sort=updated\|created\|title`, `id`, `edit=1`, `new=1\|checklist\|link`, `#share&…` (share-in landing) | Existing |
| `/notes/dates` | S-VAULT[dates] (Dates) | `q`, `filter=due-soon\|overdue\|birthdays\|completed`, `id`, `edit=1`, `new=1\|birthday`. **Legacy values render Money › Bills & dues:** `filter=bills\|card-bills`, `new=bill` (opens F-REMINDER bill over Money), and `id=<bill reminder>` (D-REMINDER in Money context) | Existing. **Notification target** |
| `/emails-mobile` | S-VAULT[contacts] | `kind=email\|phone`, `q`, `id`, `edit=1`, `new=1\|email\|phone` | Existing (fixes A-U5: `new=phone`) |
| `/shared` | S-VAULT[shared] | `tab=active\|history`, `q`, `id` | Existing |
| `/money` | S-MONEY | `id` (bank account, credit card, holding **or bill reminder**, shown in Money context), `filter=overdue\|due-soon\|card-bills\|completed` (Bills & dues), `new=1` (wallet, legacy) `\|wallet\|cash\|mutual-fund\|stock\|bank\|credit\|bill`, `#bank #cards #due #wallets #cash #investments` | Existing |
| `/money/update` | S-MONEY-UPDATE | — | Existing |
| `/settings`, `/settings/[section]` | S-SETTINGS, S-SET-* | — | Existing |
| `/investments-wallets` | — | `new=1` | Existing server redirect → `/money` (kept as is) |
| `/login`, `/s/[token]` | S-LOGIN, S-SHARE-VIEWER | unchanged | Existing |

`?new=` is **always type-specific** and opens the matching form directly (F-*). The generic `/vault?new=1` opens O-CAPTURE's type picker.
The top-bar "Add" on a Vault type view passes that view's `new` value.

### 5.3 Notification and external deep links
| Source (protected code) | URL | Lands on |
|---|---|---|
| Card-bill notification (`lib/reminders/plan.ts:83`) | `/credit-cards?id=<card>` | S-VAULT[cards] + D-CARD for that card, **scrolled to its Bills section** when a bill is open or due (phone: detail page; desktop: split) |
| Important-date notification (`lib/important-dates.ts:9`, REM-20) | `/notes/dates?id=<reminder>` | D-REMINDER. Date/birthday: in the Dates view. **Bill:** rendered in Money context (list = Money › Bills & dues, header "Money › Bills & dues", Back → `/money#due`). Same URL, no redirect |
| Related items, search, `hrefForItem` | `/<collection>?id=` | That object's detail in its Vault view |
| PWA share target / Android share sheet | `/notes#share&…` | S-VAULT[notes]. Import toast with Undo (NOTE-25) |
| Unknown or deleted `id` | any | List view + toast "That <type> isn't in your vault anymore", `id` removed with `replace`. **Never selects another item** (fixes B13) |
| Locked vault | any | Gate (S-LOCK); after unlock, the original URL is restored |
| Signed out | any | `/login?next=<sanitised>` (LK-19, unchanged) |

### 5.4 Redirects and compatibility (no change to `lib/`)
| Old | New behaviour | Mechanism |
|---|---|---|
| `/credit-cards`, `/debit-cards` | Kept as rendering aliases of the Cards view (kind preset) | Page renders S-VAULT. No redirect |
| `/notes/dates` | Kept as the Dates view's path; legacy bill filters and bill ids render Money › Bills & dues (§5.2) | Rendering alias, no redirect |
| `/#home-bills`, `/#home-dates` (HOME-01 anchors) | Scroll to `#attention` | Client-side anchor alias on Home |
| `/settings/profile` | Hands off to `/me` | Client-side `replace` (keeps the offline-warmed route alive) |
| `/investments-wallets[?new=1]` | `/money[?new=1]` | Existing server redirect, unchanged |
| `/money` section anchors | Kept and now linked from Home and attention (MON-19 becomes useful) | — |

**Route-registry dependency (needs the orchestrator; `lib/nav.ts` is a shared file).** `lib/relations.ts` calls `navItemByHref()` for all eight
linkable collection routes and **throws** if one is missing. `lib/ota/shell-urls.ts` (protected) warms the offline shell from `allNavItems`. So
`lib/nav.ts` must keep **every legacy href in `allNavItems`** (as route metadata, not displayed navigation), and must **add** `/vault`, `/cards`,
`/search` and `/me`, or those new routes won't open offline. Proposal: split `lib/nav.ts` into `primaryNav` (4 displayed items) and a route registry
that keeps feeding `allNavItems`. This is a UI-layer file, so it is allowed, but it is orchestrator-owned.

## 6. Presenting related records together (ownership unchanged)

| Presentation | Rule |
|---|---|
| **Vehicle papers in Documents** | Documents shows a group "Vehicle papers" (one row per `VehicleDocument`, labelled with its vehicle). It can be filtered (`filter=vehicle-papers`) and is searchable. Opening one shows D-VPAPER *inside the vehicle's context* (URL `/vehicle?id=<v>&paper=<p>`). Adding from Documents offers "Document" or "Vehicle paper (choose vehicle)". Data stays on `Vehicle.documents`. The driving licence (a Document) is shown in D-VEHICLE as a linked row (VEH-02) |
| **Card bills with other bills: one home** [R1] | **Money › Bills & dues is the only bill list** (G1 #9): card bills derived from credit cards and bill-type reminders together, sorted by due date, every status (Overdue · Due in 7 days · Later · Completed, collapsed), **no 30-day cap**. Rows carry a marker ("Card" / "Bill"), "Autopay from <account>", "Previous bill not paid" for a carried-over card bill, and "No amount yet" for a card with billing days but no recorded statement [G-5, FP-24]. Actions differ underneath (card → O-MARK-PAID on the statement; reminder → mark done) but use the verb "Mark paid" and a toast that says what happened. **Vault › Dates has no bills.** Needs you shows overdue and 7-day rows and links to Money. D-CARD keeps its own bill block because it is the card's data. Data stays on `CreditCard.statements` / `Reminder` |
| **Bank account ↔ debit cards ↔ autopay** | D-BANK lists linked debit cards and autopaying credit cards (BANK-09, REL-05). D-CARD shows its account |
| **Login ↔ email / mobile** | D-LOGIN shows the username's contact label and the recovery contact. D-CONTACT shows "Used in" |
| **Personal facts** | My details composes Profile + Contacts + owner-matched identity documents (`buildPersonalDetails`, read-only), each fact showing its source |
| **Shares ↔ documents** | D-DOC "Sharing" lists live links. D-SHARE lists its documents |

## 7. Home / attention concept (display only)

### 7.1 Home content, in priority order
1. **Quick access**: up to 8 items in two labelled sub-groups [usability risk 6, R8, Q-4]:
   - **Pinned** (existing `favorite` on credentials and documents, `pinned` on notes), then the **primary bank account** (existing `primary` flag on BankAccount; shown by
     default, with its Account no. · IFSC · All details strip) [A18].
   - **Recently used** (by last `accessedAt`, or `lastUsedAt` for credentials), excluding items already shown above.
   Each row carries its inline copy actions (`interaction-rules.md` §3). **The order is frozen while Home is visible**; a copy re-sorts on the next visit (§2.1).
   Cards and bank accounts **cannot be pinned**: the contract has no `favorite`/`pinned` field on them (verified `lib/types.ts`), so they rely on recency and, for the account,
   the primary flag (FI-1 records per-object pins for cards/accounts as a future data change). The contract has no frequency counts: "recently used" is honest, "frequently
   used" would not be (FI-2). **"Edit pins"** opens O-EDIT-PINS: current pins with Unpin, plus "Pin more from Passwords / Documents / Notes" links [FP-31].
2. **Needs you** (the attention list, §7.2): only non-empty groups. Collapses to a single line, "Nothing needs you", when empty.
3. **Money line**: "Net after card dues ₹ ••••" (S3, with **Show amount** while privacy is on), "**Last changed** 3 days ago" (honest: the age of the latest balance
   change, because confirming a balance unchanged writes nothing, FP-15) and an **Update balances** button → `/money/update`. Tapping the line → `/money`.
4. **Add** (capture): a labelled button, left-aligned above the tab bar on phone, so it never sits over the right-hand copy column (`navigation.md` §1) [R4].

Home has **no search field** on phone: the Search tab owns E1 (decision on critique R6; alternative = P5 hypothesis H-1). No KPI strip, no security score tile, no category
launcher, no recent-activity feed, no charts. **Lost view, disclosed (RM-6):** the old "recently added/updated" activity feed (HOME-09) is not kept. "Recently used" replaces it,
so items added or edited on another device, or added without being opened, don't surface on Home. Partial substitutes: the existing "Recently updated" sort in Documents and Notes.
A Vault-wide "Recently updated" view would be a new view (owner may ask for it; not designed) [critique R8, G-16].

### 7.2 Needs-you groups (fixed order; each appears only when it has items)
| # | Group | Source (existing data/helpers) | Row action | "Show all" → |
|---|---|---|---|---|
| 1 | **Overdue and due today** | Card bills (card-bill derivation, incl. "No amount yet"), bill reminders (`completedAt` empty, date ≤ today) | **Mark paid** (trailing, labelled) | `/money?filter=overdue#due` |
| 2 | **Due in the next 7 days** | Same sources | Mark paid | `/money?filter=due-soon#due` |
| 3 | **Expiring soon** | `getExpiringItems` (documents use their own `reminderDays` window; vehicle papers and renewals 60 days; card expiry) | Open | **Expands in place** (all N rows on Home), because the group mixes documents, vehicle papers, renewals and cards and no single list holds them all [F-7] |
| 4 | **Coming up** (dates and birthdays, next 7 days) | Reminders without a bill | Mark done / Open | `/notes/dates?filter=due-soon` |
| 5 | **Security** | Password health (weak, reused, old counts); no recovery key; auto-lock Never (security-score tips) | Fix → `/passwords?filter=attention` or `/settings/security` | — |
| 6 | **This device** (Android only) | Card-reminder permission prompt (HOME-07) | Turn on | — |

Rules:
- At most 3 rows per group, then "Show all N". Money values follow S3 masking. Bill rows are the same rows as in Money › Bills & dues (marker, autopay, "Previous bill not
  paid"); card bills due later than 7 days are not on Home but are in Money › Bills & dues, which has no cap [G-5].
- **No promises.** Expiry rows say "Expires in 12 days". They never say "We'll remind you", and documents and vehicles get no Notify control (G1 #8, B2).
- **No durable dismiss or snooze.** The contract has no field for it (FI-3). A group can be collapsed for the session (UI state).
- The security score number (HOME-02) is shown as the Security group's caption ("Score 72 · 3 things to fix"). It is not a tile.
- Labels [IA-01]: "Needs you" is used only on Home. Inside views, filters use specific labels ("Weak or reused", "Expiring or missing info").

### 7.3 Money headline label (fixes C-U16)
One label, always: **"Net after card dues"**. Breakdown: "In accounts, wallets and investments" − "Owed on cards". With no credit cards, the
breakdown has a single line and the label stays the same (dues = 0). There is no balance percentage (C-U1). The utilisation % is S3-masked.

## 8. The amount rule [critique R3; a11y usability risk 3]
**Amounts are viewed and edited in Money and in the item's own detail; details are copied in the Vault.**
- Vault rows and Vault view headers show **no** balance, owed total, limit or bill amount (bank accounts, cards, dates). The Cards view has no "Owed across N cards" line.
- Money rows show amounts with an **Update** action; the item's detail (D-BANK, D-CARD, D-HOLDING, D-REMINDER) shows the amount with the same Update control,
  whichever context opened it. The detail header names its context ("Money › HDFC Savings" / "Vault › Bank accounts"), so the same object never feels like two objects.
- Search never indexes amounts (§2.3 of `navigation.md`), so amounts never appear as search matches.
