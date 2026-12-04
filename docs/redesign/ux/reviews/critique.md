# Independent critique: Phase 2 UX architecture ("Library + Money")

Phase: P2 Define · WP5 · Reviewer: Independent Design Reviewer (no part in the design) · Date: 2026-12-04
Scope: structure and usability only. Visual design is not judged because none exists.
Read: brief 02 (incl. owner additions), README, `decisions-g1.md`, discovery `summary.md`, `jtbd.md`, `heuristic-audit.md`, `inventory-c.md` §1.3–1.7 and §2,
`requirements-privacy.md`, `requirements-destructive-actions.md`, `functional-bugs.md`; then `ia-concepts.md`, `information-architecture.md`, `navigation.md`,
`screens.md`, `interaction-rules.md`, `wireframes.md`, `rationale.md`.

**Verdict: approve with required changes** (§6). The primary navigation really is reformed, and retrieve-and-copy really is foregrounded.
But one level down, the architecture rebuilds parts of the old collection-per-page structure. It also repeats one specific discovered defect: bills now
appear in three places. The scoring overstates how far ahead the recommendation is.

---

## 1. Blind re-scoring

### 1.1 Procedure
I read only the concept descriptions in `ia-concepts.md` (up to "## Scoring matrix") and the text of "## Recommendation", not its score table.
I recorded my scores before reading the architect's. A timestamped copy was saved outside the repo before the comparison.
I used the same four criteria (T taps, V time-to-value, D discoverability, R error risk; 1–5, higher is better) for phone and desktop.
Two simplifications: equal criterion weights (mean of T, V, D, R) and equal platform weights (mean of phone and desktop). Section 1.4 shows that the
ranking doesn't hinge on either.

**My experience weights**
| E | Weight | Why |
|---|---|---|
| E1 search | 0.22 | Owner rank 1, but largely *instrumental*: it is the route to E3 and E5, which are scored on their own |
| E2 quick access | 0.20 | Owner rank 2. Serves J1 directly |
| E3 copy passwords / cards / bank | 0.30 | Holds the only very frequent job (J1) plus J2 (frequent) |
| E4 update balances | 0.10 | Weekly (J7) |
| E5 documents | 0.18 | J3 (document numbers, personal info) is in the **same frequent tier as J10 search** in the owner's table, so E5 should not trail E1 by 0.10 |

### 1.2 My blind scores (phone T,V,D,R | desktop T,V,D,R → combined)
| E | A — Ask | B — Jobs | C — Library | Hybrid |
|---|---|---|---|---|
| E1 | 5,5,5,4 \| 5,5,5,4 → **4.75** | 4,4,4,4 \| 5,5,5,4 → **4.38** | 4,4,5,4 \| 5,5,5,4 → **4.50** | 5,4,5,4 \| 5,5,5,4 → **4.63** |
| E2 | 5,5,4,4 \| 5,5,4,4 → **4.50** | 5,4,4,4 \| 5,4,4,4 → **4.25** | 5,5,4,4 \| 5,5,4,4 → **4.50** | 5,5,4,4 \| 5,5,4,4 → **4.50** |
| E3 | 4,4,4,3 \| 5,5,4,3 → **4.00** | 4,4,5,4 \| 4,4,5,4 → **4.25** | 4,4,4,4 \| 4,5,4,4 → **4.13** | 4,4,4,4 \| 4,5,4,4 → **4.13** |
| E4 | 5,4,3,4 \| 5,4,3,4 → **4.00** | 5,5,5,4 \| 5,5,5,4 → **4.75** | 4,4,3,4 \| 3,3,3,4 → **3.50** | 5,5,5,4 \| 5,5,5,4 → **4.75** |
| E5 | 4,4,3,4 \| 4,4,4,4 → **3.88** | 4,4,3,4 \| 4,4,3,4 → **3.75** | 4,4,4,4 \| 4,5,4,4 → **4.13** | 4,4,4,4 \| 4,5,4,4 → **4.13** |
| **Weighted primary** | **4.24** | **4.24** | **4.22** | **4.37** |

### 1.3 Comparison with the architect
| | A | B | C | Hybrid |
|---|---|---|---|---|
| Architect (owner-weighted) | 4.185 | 4.092 | 4.360 | **4.499** |
| Reviewer (blind) | 4.24 | 4.24 | 4.22 | **4.37** |
| Rank (architect → reviewer) | 3 → 2= | 4 → 2= | 2 → 4 | 1 → 1 |

**Where and why I disagree**
1. **C over A and B is not supported by the primary score.** In my scoring A, B and C fall within 0.02 of one another, which is noise. The architect has C
   0.17 ahead of A and 0.27 ahead of B. The gap comes from three judgement calls that favour C: D5 on E3, D5 on E5, and A's E4 at D2.
   On my reading, the justified reason to pick C as the base is the **secondary** criteria (learnability, coverage, build risk), and those are legitimate.
   The docs should say so instead of claiming that C "wins E3, E5" (rationale K2).
2. **E3 for B is under-scored.** B's Access hub opens on Sign-ins and is copy-first *by design*. Its J1 browse path is 2 taps and doesn't depend on
   history. The hybrid's equivalent path (Vault → Logins → copy) is 2 taps only when "Logins" was the last Vault view (`navigation.md` §1, "Tabs restore their own last URL").
   B's real weakness is the facet split, which belongs in E5 and in learnability. It doesn't make retrieving a password harder. I give B E3 = 4.25; the architect gives 3.80.
3. **E4 path parity is ignored.** A ("Update balances" in the zero state), C (Today money glance → Update all) and the hybrid (Home money line →
   Update balances) all reach bulk update in **one tap from the landing screen**. Yet A gets D2/T4, C gets T4/D3 and the hybrid gets 5,5,5. The hub's
   advantage is real only for J6 (per-account balances) and for discoverability, not for taps. I still score the hybrid highest on E4, but A at 3.01 is too harsh.
4. **E1 consistency.** B is marked down for a search field at the *top* of the screen (thumb reach). The hybrid also puts a search field at the top of
   Home (`wireframes.md` W1) and still gets 5,5,5,4. The Search tab compensates, so this costs only a point of V. The architect's scoring rules aren't applied evenly.
5. **Error risk (R) is not really scored.** It is 4 in 38 of the 40 architect cells (the only exceptions are A's E4). The real copy-error risks were not analysed: copying from a result list that
   re-ranks while you type; adjacent same-site logins; three copy buttons per card row; the FAB floating over right-edge copy buttons (§4.3). E3 is the most
   heavily weighted experience, so R needs real analysis rather than a default.

### 1.4 Does the recommendation still win?
**Yes, but narrowly.** In my scoring the hybrid leads A and B by 0.13 and C by 0.15. That holds under the architect's weights too (hybrid ≈ 4.39, A ≈ 4.27, C ≈ 4.23
with my cell scores). Almost all of the hybrid's lead over C comes from E4 (weight 0.10). Over A, it comes from E4 and from the secondary criteria.
The architect's "4.50 vs 4.19" margin (0.31 over A) overstates confidence. The P5 timed tasks, not these estimates, should settle it. **The recommendation is the right bet,
for the secondary reasons (one object model, browse + search, build risk), not because it dominates retrieval.**

---

## 2. Reversion test (old structure: 13 destinations, one page per collection, phone tab bar Home/Documents/Cards/Passwords/More, nav sheet, Home category grid + KPIs)

Old sidebar groups (`inventory-c.md` §1.3): **Start** (Home) · **Documents & notes** (Documents, Bills & Dates, Vehicles, Shared, Notes) · **Money & cards**
(Money, Bank accounts, Debit cards, Credit cards) · **Sign-in & contacts** (Passwords, Emails & mobile) · footer Settings.

### Concept A — Ask: **does not revert** (low risk)
- No destinations. Type chips appear *after* a query, and the default scope is everything.
- Residual risk: management-heavy lists (Shared Active/History, document selection) must live in chip-result headers (`ia-concepts.md` A "Occasional management").
  Built that way, the "Shared" and "Documents" chip results would become hidden pages. The concept's real failures are discoverability and Back behaviour, not reversion.

### Concept B — Jobs: **substantial reversion at the group level**
- B's four hubs map almost one-to-one onto the **old sidebar's four groups**: Today ≈ Start; **Papers** = Documents + Vehicles + Notes + Shared (the old
  "Documents & notes" group minus Bills & Dates); **Money** = Money + credit cards + bills (the old "Money & cards" group minus debit); **Access** ≈ "Sign-in & contacts"
  plus card and bank numbers. Inside each hub, the sub-section chips (Sign-ins, Payment cards, Bank details, Vehicles, Shared…) are the old pages.
- So B promotes the old sidebar's group headings to tabs and demotes its pages to chips. The verb names hide this; the structure doesn't change. Only "Access" is new.

### Concept C — Library: **partial reversion at level 2**
- The primary level is reformed (Today · Library · Search).
- The ten type chips (Logins, Cards, Bank accounts, Documents, Vehicles, Notes, Bills & dates, Emails & phones, Money, Shared links) are **the old ten
  collection pages, renamed, with debit + credit merged and Money added as a chip**. Whether they are filters or pages depends entirely on whether each one gets
  bespoke design. C's own risk list admits this.
- Mitigations: "All" as the default, one template, and search with inline copy.

### Recommended hybrid: **partial reversion. The primary nav passes; level 2 and the money/bills area fail in substance**
Evidence that it does **not** revert:
- 4 tabs, no More menu, no nav sheet (`navigation.md` §1). Home has no KPI strip, no category grid and no module tiles (`information-architecture.md` §7.1, W1/W2).
  The security score is demoted to a caption. Search is first-class.
- Inline copy on every row in every surface is a real model change (`interaction-rules.md` §3).

Evidence that it **does** recreate the old structure:
1. **The type views are per-type pages.** `ia-concepts.md` and rationale §4 promise "no per-type page design". But `screens.md` §2 specifies ten
   S-VAULT[type] views, each with its **own route** (all ten legacy routes plus the new `/cards`), its own header summary ("42 saved · 3 weak…", "N active · U ending
   soon · V views", "N overdue · N today…", "Owed across N cards"), its own toolbar, chip set, sort options, section scheme and empty copy. That is ten
   page designs that share a list component. Combined with "tabs restore their own last URL", the Vault tab behaves like "the module I was last in".
   The chip row (Logins · Cards · Documents · Bank accounts · Notes · Emails & phones · Bills & dates · Vehicles · Shared links) is the old sidebar's
   collection list, one level down.
2. **Money duplicates the old modules exactly as before.** In the old app a bank account appeared on the Money page (inline balance, MON-05/MON-06) **and** on the
   Bank accounts page (details), and a credit card appeared in Money "What you owe" **and** on Credit cards. The hybrid keeps exactly that split:
   S-MONEY lists bank accounts with inline balance and credit cards with owed. Vault › Bank accounts and Vault › Cards hold the details. S-MONEY is the old
   `/money` page plus a bills section, and S-MONEY-UPDATE is the old `/money/update`. The improvement is that both now open one detail and carousels are gone.
   The *structure* is unchanged.
3. **Bills are in three places again.** Discovery theme 4 flagged "Bills & Dates is a nav item, a `/notes/dates` route **and** a Notes tab" (B-P11), and
   theme 6 flagged two bill systems. The hybrid shows bill reminders and card bills in **Home attention**, **Money › Bills & dues** (next 30 days) **and**
   **Vault › Bills & dates** (with a "Card bills" group), and card bills also in **D-CARD**. Attention "Show all" goes to `/notes/dates?filter=…`
   (`information-architecture.md` §7.2), not to Money, so the two bill lists compete. This is a re-creation of a documented problem, not just a risk of one.
4. Bank accounts now render a **balance** on Vault rows too (`screens.md` S-VAULT[bank]), so even the facet split the hybrid claims ("Vault for details,
   Money for balances", rationale §3.1) isn't clean.

**Net:** the hybrid avoids the *navigation* of the old app, but not its *collection-per-page* organisation below the tab bar, or its Money/Bank/Credit and
bills duplication. Required changes R1–R3 (§6) address this.

---

## 3. The recommendation against each owner rule

| Rule | Result | Evidence |
|---|---|---|
| **Retrieval before management** | **Pass** | Home order: search → quick access → attention → money (S-HOME). Management sits in Edit/⋯ (`interaction-rules.md` §1.1, §4). Inline copy everywhere (K5) |
| **E1 global search** | **Pass** | Search tab + ⌘K + `/`; the index is extended to reminders, holdings, file names, full numbers and personal facts (`navigation.md` §2.3); commands in results; no history. Caveat: three different search inputs (Home field, Search tab, "Filter <type>" in each Vault view) with different scopes (§4.4) |
| **E2 quick access** | **Conditional pass** | Up to 8 pinned + recently used items on Home with inline copy. But cards and bank accounts **cannot be pinned** (no field), so the frequent J2 checkout depends on recency. Q-4's default ("No" to the primary bank account) ignores the primary flag that already exists on bank accounts (`inventory-c.md` §5, "Make primary") |
| **E3 copy passwords / cards / bank** | **Pass, with a safety defect** | Login rows have Copy username + Copy password at 44 px; card and bank rows have 3-button strips; CVV copies without reveal. Defect: the FAB floats bottom-right over right-aligned copy buttons in lists (W6a), a mis-tap risk on the very frequent job (§4.3). Live search results with inline copy have no re-ranking guard (§4.5) |
| **E4 update balances** | **Pass** | Home → Update balances (1 tap); Money inline edit; S-MONEY-UPDATE with Enter-to-next and per-row undo. Honest caveat: "Still right" writes nothing, so the age never resets (FI-4). The user will see "Updated 20 days ago" right after confirming. That is accepted but will frustrate, and the UI must label it clearly |
| **E5 find / preview / share documents** | **Pass** | One document object: number, inline preview, full-screen viewer with Prev/Next buttons, Share in the body (W9b), file names indexed. Vehicle papers presented in Documents |
| **No swipe-only navigation** | **Pass** | Carousels removed (RM-8). Chip row has a visible "All types" button. Viewer has Prev/Next; sheets have Close. No pull-to-refresh (`interaction-rules.md` §10) |
| **Frequent actions immediately accessible** (no More menu, collapsed group or detail view before copy, search or balance update) | **Pass with one exception** | Retrieval lists are never collapsed (§1.2); same-site accordion removed (RM-14); no row overflow menus. **Exception:** My details (J3 personal info, frequent) is reached on phone through the **avatar menu**, which acts as a "More" menu (O-ACCOUNT-MENU), or as the first row of Vault "All", which you only see when All is the remembered view. The privacy-on "Show note" step on notes is an owner decision (G1 #5), not a violation |
| **R-PRIV** | **Pass** | One global mode; S1 always masked; copy never needs reveal; reveal per value with 30 s re-mask; "one reveal covers face + field"; S1 and S3 never indexed; masked search snippets; no per-page eyes (RM-4); edit fields don't reveal on focus. Minor gaps: S1 detection for custom fields relies on the label "looking like PIN/CVV" (fragile; define the rule). "Recently used" on Home shows which logins you used recently to anyone looking at the screen (names aren't classed as sensitive, but state the trade-off) |
| **R-DEST** | **Pass, with two gaps** | Tier map covers every destructive action; T1 undo = 10 s store window (B17); T2 Cancel focused; T3 only in Settings, never a command or URL; neutral confirms are neutral (B7); Delete account in one place (RM-10). Gaps: R-DEST §3 step 1 requires **signed-in devices** in the counts, but D-7 allows omitting them. The "kept" list for erase (profile, contacts, preferences) is taken from WP1 and unverified (rationale §10) |
| **No visual styling** | **Pass** | Wireframes are monochrome ASCII; styling is explicitly deferred ("styling decided in P3") |
| **No functionality silently removed** | **Conditional pass** | I checked mechanically: all 436 catalogue IDs appear in the architecture docs' "Hosts" lines, RM table or ranges. RM-1…RM-17 are explicit. Two problems: (a) **HOME-09 / search "Recent"** listed items *added, updated or opened*. The new Quick access and the search zero state use `accessedAt` only (IA §7.1, `navigation.md` §2.2), so "recently added/updated" disappears. RM-6 calls this a merge without saying that part is lost. (b) The brief requires `preservation-map.md`, `defects-coverage.md` and `flows.md`; **none of them exists**. Mapping by scattered "Hosts" lines can't be audited for adequacy |
| **Data contract respected** | **Pass** | Only existing actions and helpers are composed. Mark paid performs only existing saves (O-MARK-PAID); no auto-deduction (F7); "Still right" doesn't write. Watch items: copy → `markAccessed` (K16) adds an encrypted write + sync per copy (throttled 60 s); semantics unchanged, but A-U15 already flagged write-per-copy cost. "Pin" maps to `favorite` on logins and documents but to `pinned` on notes, while notes' own `favorite` doesn't pin: one word, two fields (§4.8) |

---

## 4. Strongest weaknesses and risks

Ordered by impact on a daily phone user.

### 4.1 Bills triplicated (reversion of B-P11 / theme 6). Severity: **major**
Screens: S-HOME attention groups 1–2, S-MONEY §5 "Bills & dues", S-VAULT[dates] "Card bills" group, D-CARD bill block. Attention "Show all" → `/notes/dates`.
On a weekly job (J4/J5) the user meets two full bill lists with different windows (Money: next 30 days; Bills & dates: all, with Completed), different filters
and different "Show all" targets. The old complaint was "Bills & Dates exists in three places". It still does.

### 4.2 Type views are bespoke pages; "All" is an unbounded scroll. Severity: **major**
Screens: S-VAULT[logins…shared] (`screens.md` §2), W6a, W9a.
- The claim "no per-type page design" is contradicted by the spec (§2 above). If it ships as specified, the chips are a disguised menu of ten pages.
- At 375 px, W6a shows **seven rows of chrome** before the first login: filter field, chip row, "All types", health summary, category chips, sort, "PINNED". The
  very frequent list starts below the fold's midpoint.
- "All" lists every type as fully expanded sections (`navigation.md` §1). With the sample sizes the wireframes assume (42 logins, 6 cards, 18 documents, 37 notes…),
  reaching Documents in All means scrolling past every login. There is no jump index and no per-section cap. Nobody will use "All" to browse, so in practice it's
  a dead default.

### 4.3 Capture FAB overlaps right-edge copy buttons. Severity: **major (error risk on J1)**
Screens: S-VAULT[logins] W6a, S-HOME W1. `interaction-rules.md` §3 puts inline actions at the row's right end. `navigation.md` §1 puts the FAB bottom-right,
floating above the tab bar on Home and Vault. Whatever row scrolls behind the FAB has its [⧉P] covered or crowded. Toasts are also stacked "above the FAB area"
(§1), which covers more rows after every copy. This is exactly where the very frequent job happens.

### 4.4 Home and Search duplicate each other; three search boxes. Severity: **moderate**
- Search zero state = Pinned (4) + Recently used (8) + commands (`navigation.md` §2.2). Home = search field + Quick access (pinned + recently used, 8). Two of the four tabs
  open on almost the same content.
- The phone has three text inputs that look alike and behave differently: Home field (jumps to the Search tab), Search tab (global), and "Filter <type>"
  in every Vault view (local only). A user who types "netflix" into the Vault filter while on Documents gets "Nothing matches" plus a link. Mode errors like this
  are what the brief's "one consistent model for find → open → act" is meant to prevent.

### 4.5 Inline copy on live results has no stability rule. Severity: **moderate (error risk on J1/J2)**
S-SEARCH W4b: results re-rank on every keystroke, and each row has copy buttons. A tap that lands while results reorder copies another item's password.
The item-naming toast (`interaction-rules.md` §6) is the only safeguard, and it comes after the fact. Nothing in `interaction-rules.md` §2/§3 freezes the list under a pending tap.

### 4.6 The Money hub's justification is thin relative to its cost. Severity: **moderate**
A permanent tab for a weekly job (E4, weight 0.10) plus the frequent J6 glance. The tap gain over C's "Home → Update balances" is zero (§1.3 point 3).
What the hub really buys is J6 *per-account* balances and one place for dues. That is defensible, but it also brings back the old Money/Bank/Credit duplication (§2) and
the bills problem (§4.1). The trade-off is reasonable **only if** Money becomes the single home for bills and the Vault stops showing balances.

### 4.7 `/me` adds a third home for the same facts. Severity: **moderate**
S-ME shows ID numbers (also on Document rows with Copy number), emails and phones (also in Vault › Emails & phones) and profile fields. Its phone entry is the avatar menu
(a menu in front of a frequent job) or the first row of Vault "All". "Where is my PAN?" now has two right answers (My details and Documents). The architect rejected B for exactly this
("objects split by facet"). S-ME also mixes retrieval with account metadata ("member since, account ID"), which belongs in Settings.
The page is useful (one place for J3 facts, built on the existing `buildPersonalDetails`), but its role has to be stated as a **read-only view whose rows
open their source**, with one obvious phone entry.

### 4.8 Pin model is inconsistent and too narrow. Severity: **minor/moderate**
"Pin to Home" = `favorite` on credentials and documents, `pinned` on notes. Notes also have `favorite`, which shows in their own filter but doesn't pin. Cards and
bank accounts can't be pinned at all. So for J2 (frequent) Quick access depends on recency, while the primary bank account flag that already exists goes unused (Q-4).

### 4.9 Tap counts depend on remembered tab state. Severity: **minor**
"Vault → Logins → copy at 2 taps once Logins is the last view" (`navigation.md` §1). After a Documents visit it is 3. Tap estimates should be stated for both cases.

### 4.10 Proposed removals RM-1…RM-17
| RM | Reviewer view |
|---|---|
| RM-1, RM-3, RM-4, RM-5, RM-7, RM-8, RM-9, RM-10, RM-11, RM-13, RM-14, RM-16 | **Agree.** Each is justified by a discovery finding or a binding requirement, and the function survives |
| RM-2 (theme toggle off the top bar) | Agree. A palette command is a fair desktop shortcut. On phone, theme is now avatar → Settings → Appearance (3 taps); acceptable for an occasional job |
| RM-6 (Home merge) | **Agree with correction.** Disclose that "recently added/updated" is lost, or keep it reachable (e.g. a Vault-wide sort "Recently updated") |
| RM-12 (Clear owed merged into Mark paid) | Agree, provided the inline "Owed" edit stays visible in D-CARD (it does) |
| RM-15 (FAB only on Home and Vault) | Agree with the scope reduction; the placement problem is in §4.3 |
| RM-17 (no autofocus on the phone unlock field) | **Disagree.** Unlock comes before every very frequent job. The screen's only purpose is typing the password, and the keyboard is needed anyway. The guideline against mobile autofocus targets screens where focus is a surprise. Recommend autofocus **on** for S-LOCK (the architect's own Q-6 alternative) |

### 4.11 Missing G2 deliverables. Severity: **major for the gate, not for the design**
`flows.md` (J1–J16 before → after, error paths), `preservation-map.md` (every ID → new location) and `defects-coverage.md` (B1–B18) are required by brief 02 WP4 and
by "G2 presentation must contain". None exists. All B1–B18 are mentioned somewhere in the UX docs, but there is no single resolution plan.

---

## 5. Better alternatives (structure and behaviour only)

| Weakness | Better alternative |
|---|---|
| 4.1 Bills triplicated | **Money is the single home for bills and dues**: card bills and bill reminders in one list with Upcoming / Overdue / Completed and no 30-day cap. The Vault chip becomes **"Dates"** (dates and birthdays only). Home attention rows and "Show all" go to `/money#due`. `/notes/dates?id=` stays a rendering alias that opens the reminder detail (in Money context for bill-type reminders), so notifications keep working with no `lib/` change. D-CARD keeps its bill block because it is the card's own data |
| 4.2 Bespoke type views; unbounded All | Write **one** S-VAULT view spec: filter field · chip row · *at most one* summary line · *one* sort control · sectioned list. List the per-type extensions allowed (logins: health summary; documents: Select; shared: Active/History) and forbid everything else. Move the per-type summaries into the desktop empty detail pane (already proposed in S-VAULT) and, on phone, into a single collapsible line. Make **"All"** a capped, sectioned overview: pinned items + 3 most recently used per type + "All 42 logins" (sets the chip), so it's scannable and a usable default. Target at 375: no more than three chrome rows before the first login |
| 4.3 FAB over copy buttons | **FAB on Home only.** Vault views get a labelled header action ("Add login") in the top bar, out of the copy column. Alternatively keep the FAB but on the **left** edge, or reserve a bottom-right dead zone in lists and right-align row actions above it. Toasts on list screens sit above the tab bar and never stack over rows' action column |
| 4.4 Home/Search duplication; three inputs | Choose one: (a) **remove the top search field from Home** (the Search tab already owns E1, in the thumb zone) and give Search's zero state a distinct role (type shortcuts, commands, "Add q"); or (b) Concept A's approach: pin the omnibox at the bottom of Home and drop the Search tab (3 tabs). Test both in P5. In Vault views, make the filter field **global-capable**: when it has no local matches, global results show inline (not just a link) |
| 4.5 Live-result copy | Interaction rule: results don't reorder while a touch is down, or within ~300 ms of the last keystroke. Row copy buttons are disabled during the reorder frame. The copy toast always names the item (already specified) |
| 4.6 Money hub cost | Keep the hub, but make its facet exclusive: **balances, owed and dues appear only in Money and the detail**. Vault rows for bank accounts show number and IFSC actions with **no balance**, and the Cards view drops "Owed across N cards". Then "Vault = details, Money = amounts" is true and teachable |
| 4.7 `/me` | Keep S-ME as a read-only **view**: each fact row has Copy and opens its source object (document, contact, profile field) for editing. Move "member since / account ID" to Settings. Phone entry points: the first row of Vault (in every view header, not only "All") and search ("PAN", "address"). The avatar entry can stay as secondary |
| 4.8 Pin model | One user-facing verb "Pin to Home". Document the field mapping (credentials/documents → `favorite`; notes → `pinned`) and rename notes' `favorite` filter in the UI so the two concepts don't collide. Set Q-4's default to **Yes**: always show the primary bank account in Quick access, using the existing primary flag (no new data) |
| 4.9 Remembered-state taps | Report tap counts for "last view = this type" and "last view = other". Or make Logins the Vault default when nothing is remembered |
| RM-17 | Autofocus the unlock field on phone (S-LOCK only) |

---

## 6. Verdict

**Approve with required changes.** The model (one object template, inline copy everywhere, search first-class, a reformed Home, R-PRIV and R-DEST
properly embedded) is sound, and it beats the old app on every owner experience. It is not yet free of the old structure, and its claimed lead is
overstated. Required changes, in priority order:

1. **R1 — One home for bills.** Money › Bills & dues becomes the single bill list (card bills + bill reminders, all statuses). The Vault chip becomes "Dates".
   Attention links to Money. Legacy `/notes/dates?id=` keeps resolving (§5, 4.1).
2. **R2 — Constrain the type views.** Write one S-VAULT spec with an explicit list of allowed per-type extensions, at most three chrome rows before the first row at 375, and a
   capped, sectioned "All" overview. Correct the "no per-type page design" claim in `ia-concepts.md` / rationale §4 to match whatever is decided (4.2).
3. **R3 — Exclusive Money facet.** No balances or owed totals on Vault rows or in Vault view headers. Amounts live in Money and the detail (4.6, §2 point 4).
4. **R4 — Move capture out of the copy column.** FAB on Home only (or left-aligned). Header "Add <type>" in Vault views. Toast placement doesn't cover row actions (4.3).
5. **R5 — Copy-safety rules for live lists.** No reordering under a pending tap; disabled copy during the reorder frame. Add an actual R (error-risk) analysis to the E3 scoring (4.5, §1.3 point 5).
6. **R6 — Resolve the Home/Search duplication.** Remove Home's top search field or the Search tab (P5 A/B test). Make Vault filter fields fall through to global results inline (4.4).
7. **R7 — Produce the missing G2 deliverables:** `preservation-map.md` (all 436 IDs), `defects-coverage.md` (B1–B18) and `flows.md` (J1–J16 before → after, including remembered-state cases) (4.11, 4.9).
8. **R8 — Disclose and decide the silent changes:** add "recently added/updated feed dropped" to RM-6 (or keep a "Recently updated" sort). Reverse RM-17 (autofocus on S-LOCK). Set Q-4's default to
   show the primary bank account (4.8, 4.10).
9. **R9 — Tighten `/me`:** a read-only view whose rows open their sources; account metadata moved to Settings; entry point from the Vault header on phone (4.7).
10. **R10 — Correct the scoring narrative:** state that the hybrid's primary lead over the next concept is about 0.13 (reviewer) to 0.14 (architect, over C), and only 0.13 over A in the reviewer's scoring, that C was chosen as the base on secondary criteria,
    and that E4's tap path is the same as C's. Fill the R-DEST gap (device count in T3 when the sessions API is available; verify the erase "kept" list) (§1, §3).

Items 1–5 change the architecture and should be revised before G2. Items 6–10 can be resolved in the G2 package revision or noted as P5 validation items with owners.

---

## Reviewer notes: verified vs assumed
- **Verified by reading:** every claim above cites the screen ID, section or wireframe it comes from. ID coverage was checked with a script over the six
  architecture docs (436 of 436 catalogue IDs referenced, counting ranges such as `PW-09–15`). The check confirms an ID is *mentioned*, not that its placement is adequate.
- **Verified absent:** `ux/flows.md`, `ux/preservation-map.md`, `ux/defects-coverage.md` (directory listing, 2026-12-04).
- **Assumed:** the row and chrome counts at 375 px are read from the ASCII wireframes, which are indicative only. All tap counts and scores (mine and the architect's) are
  expert estimates, to be replaced by P5 timed tasks.
- Not reviewed: `research/patterns.md` and `function-catalogue.md` were not read in full. They were used only to look up specific IDs.
