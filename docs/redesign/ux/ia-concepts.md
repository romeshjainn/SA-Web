# WP3 — Three IA concepts, scoring and recommendation

Phase: P2 Define · Brief: `briefs/02-ux-architecture.md` (WP3) · Author: Senior UX Architect · Date: 2026-12-04
Inputs: README (scope, UI-composition rule), `decisions-g1.md`, discovery package, `research/patterns.md` (WP2), `function-catalogue.md` (WP1, 436 IDs).
**No visual design.** Structure, behaviour and navigation only.

## 0. Ground rules for all three concepts

Every concept below shares a few things. They are fixed by binding requirements, not by preference, so they are not what makes the concepts different:

- **Data contract unchanged.** Every screen composes `useVault` (`save`, `remove`, `link`/`unlink`, `markAccessed`, `setPreference`,
  `updateProfile`, `createShare`/`revokeShare`, `eraseAll`, `flush`) and existing `lib/` read helpers (`getExpiringItems`, `getRecentItems`,
  card-bill derivation, password health, `buildPersonalDetails`). No new stored fields.
- **R-PRIV.** One global privacy mode (`preferences.maskByDefault`), with S1 always concealed. Copy never needs a reveal, and reveal is per value with automatic re-masking.
- **R-DEST.** Three tiers: T1 undo, T2 scoped confirm, T3 counted consequences + backup + password + typed phrase.
- **One object template.** Each object type has one detail layout and one row layout, whichever surface it appears on.
- **No swipe-only interaction.** Carousels are replaced by lists. Any remaining swipe (file viewer, sheet dismiss) has a visible button.
- **Existing URLs keep working.** `lib/relations.ts` (`hrefForItem` → `/<collection>?id=`), card-bill notifications (`/credit-cards?id=`,
  `lib/reminders/plan.ts:83`) and important-date notifications (`/notes/dates?id=`, `lib/important-dates.ts:9`) are protected code. All
  three concepts therefore keep those paths as valid entry points (see `information-architecture.md` §5).

Tap counts assume the vault is unlocked and the app is on its default landing screen. "+t" means typing a few characters, and "⌘K" means a keystroke with zero clicks.
Counts are architecture estimates, not measurements. They will be validated in the P5 prototype.

---

## Concept A — "Ask": search-first omnibox (one surface)

### Organising principle
**The query is the navigation.** RomOS has one surface: a persistent omnibox and its results. The app has no sections. Browsing is a query too: the type chip
"Cards" with no text lists every card. When nothing has been typed, the omnibox shows the **zero state** (quick access, attention, money glance and type chips).

### Object placement
No object has a home screen of its own. Every object is reached as a search result or a type-chip result, and opens in the shared detail template.
Money is a type chip ("Money") whose result header shows the headline and an "Update all" command. Settings are commands ("Export backup",
"Auto-lock…") and also an avatar menu.

### Phone navigation (375)
- **No tab bar.** An omnibox is pinned at the bottom, in the thumb zone, with a "+" capture button beside it. The avatar (settings, lock) and the privacy toggle sit in a slim top bar.
- Tapping the omnibox raises the keyboard. Results replace the zero state in the same surface. Back clears the query, then exits.
- Detail opens as a full-screen page. Back returns to the results with the query kept.

### Desktop navigation (1280+)
- A centred omnibox at the top, results on the left (≈40%) and the detail pane on the right. A slim left rail holds only Home (the zero state), Settings and Lock.
- ⌘K and `/` focus the omnibox from anywhere. Arrow keys move through results, Enter opens, and ⌘/Ctrl+C with no text selected copies the primary value.

### How search works
Default scope is everything. Type chips appear *after* results, following NN/g's "filter after" finding. Commands are mixed into the results ("Update balances", "Lock vault",
"Add card"). Each result row carries the object's inline copy actions.

### E1–E5 and J1–J16 (estimated taps: phone / desktop)
| Job | Phone | Desktop | How |
|---|---|---|---|
| **E1** global search (J10) | 1+t | ⌘K +t | Omnibox always present |
| **E2** quick access | 0 to see, 1 to copy | 0 / 1 | Zero state shows pinned + recently used with inline copy |
| **E3** copy password (J1) | 1 (pinned/recent) · 2+t (search) | 1 · ⌘K+t+⌘C | Inline copy on results |
| E3 card number + expiry + CVV (J2) | 1+t+3 | ⌘K+t+3 | Card result row has an action strip |
| E3 bank details | 1+t+1 | ⌘K+t+1 | Row: account no. / IFSC / all details |
| **E4** update balances (J7) | 1 ("Update balances" in zero state) + t per account | 1 + t | Bulk update screen |
| **E5** find + preview + share document | 1+t → 1 open → 1 full screen / 3 share | same, keyboard | Doc result → detail with preview |
| J3 doc number / personal info | 2+t | ⌘K+t+1 | "PAN", "address" match personal facts |
| J4 attention | 0 | 0 | Zero state |
| J5 mark paid | 1 (+1 if no statement) | same | Inline on attention row |
| J6 check balances | 0 (headline) · 1 (Money chip) | same | |
| J8 add item | 3+t | 2+t | "+" → type → save |
| J9 share | 5+t | 4+t | |
| J11 privacy | 1 | 1 | Top bar |
| J12 recovery / backup | 3 | 2 | Avatar → Settings |
| J13 fix weak password | 5 | 4 | Attention row → filtered results |
| J14 capture note | 2+t | 1+t | "+" opens capture with text focus |
| J15 vehicle papers | 1+t+2 | ⌘K+t+2 | |
| J16 erase vault | 4+t (T3) | 3+t | Settings only, never a command |

### Occasional management and settings
Through detail actions (edit, delete, link), commands, and the avatar → Settings. Lists that are mostly managed rather than retrieved (Shared links, Garage)
exist only as chip results, so their management controls (Active/History tabs, selection mode) have to live inside result headers.

### R-PRIV / R-DEST fit
The results never show S1, and S2–S4 snippets follow privacy ("Matches account number"). There is **no query history**, only recently opened
items. Destructive commands are **excluded** from the omnibox: a T3 flow can't be started by typing "erase".

### Risks
- **Browsing is second-class.** "Which cards do I have?" needs a chip, and managing ten documents happens inside a results list.
- **Recall over recognition.** A new user facing a blank box doesn't know what is there. Discoverability of Money, Shared and Vehicles is weak.
- **Android Back semantics** get odd on a single surface (Back clears the query, then exits). Deep links land on a page with no structural "where am I".
- `vault-search.ts` becomes the product's critical path. Any index gap feels like data loss.

### How A avoids the 13 destinations
It has no destinations at all, only one surface. The type chips are result filters, and the default is "All".

---

## Concept B — "Jobs": verb-based hubs

### Organising principle
**Organise by what the user is doing, not by what the data is.** The hubs are verbs, and one object can appear in several hubs, each showing the facet
that hub's job needs.

| Hub | Job | Contains (presentation; data ownership unchanged) |
|---|---|---|
| **Today** | "What needs me" | Attention (due bills, card dues, expiring papers, security), pinned items |
| **Access** | "Get me in / let me pay / fill this form" | Copy-first lists: Sign-ins (credentials), Payment cards (number/expiry/CVV), Bank details (account no., IFSC, UPI), ID numbers (document numbers), My details (personal facts, emails, mobiles) |
| **Money** | "How much do I have / what do I owe" | Balances with inline update, card dues + bills, wallets, cash, investments, utilisation |
| **Papers** | "Keep and show my papers" | Documents with files, vehicle papers, vehicles, notes, shared links |

### Object placement
A bank account appears in Access (details to copy) **and** Money (balance). A document appears in Access (number) **and** Papers (files, share).
A credit card appears in Access (number) and Money (dues). Debit cards are in Access only. Notes are in Papers.

### Phone navigation
Bottom tab bar: **Today · Access · Money · Papers**. A search field sits at the top of every hub (global scope). There is a "+" FAB on Today and Papers, and the avatar is at the top right.

### Desktop navigation
A sidebar with the same four hubs, a ⌘K palette and a list-detail split inside each hub. Hub sub-sections (Sign-ins, Payment cards…) are chips at the top of the list.

### How search works
Global by default (⌘K / the top field). Results are grouped by object type, not by hub, which already shows the strain in this model. Inline copy is available in results.

### E1–E5 and J1–J16 (phone / desktop)
| Job | Phone | Desktop | How |
|---|---|---|---|
| **E1** search | 1+t (field at top of hub) | ⌘K +t | Top-of-screen field: harder thumb reach |
| **E2** quick access | 0 / 1 | 0 / 1 | Today: pinned |
| **E3** copy password | 1 (pinned) · 2 (Access → copy) · 2+t | 1–2 | Access opens on Sign-ins |
| E3 card (3 values) | 2+3 (Access → Payment cards chip → strip) | 2+3 | |
| E3 bank details | 2+1 | 2+1 | Access → Bank details |
| **E4** update balances | 1 (Money) + t, or 2 (Update all) + t | same | Money is a hub |
| **E5** document find / preview / share | 2 (Papers → doc) +1 preview, +3 share | same | Number is in Access, files in Papers |
| J3 doc number / personal info | 3 (Access → ID numbers / My details → copy) | 3 | |
| J4 attention | 0 | 0 | Today |
| J5 mark paid | 1 (Today) · 2 (Money) | same | |
| J6 balances | 1 | 1 | |
| J8 add | 3+t | 2+t | |
| J9 share | 5 | 4 | |
| J11 privacy | 1 | 1 | |
| J12 | 3 | 2 | |
| J13 | 5 | 4 | |
| J14 capture note / read notes | 2+t / 3 (Papers → Notes → note) | 1+t / 3 | Notes buried in "Papers" |
| J15 vehicle papers | 3 | 3 | Papers → Vehicles |
| J16 | 4+t | 3+t | |

### Occasional management and settings
Each object's management (edit, delete, link) lives in its detail. Shared links and vehicles are chips inside Papers. Settings are reached from the avatar.

### R-PRIV / R-DEST fit
Good. The Access hub is entirely copy-without-reveal, and Money follows S3 masking. One weakness: the same value is shown in two hubs, so reveal state must be shared
(R-PRIV §3.4 "one reveal covers every representation" gets harder to guarantee).

### Risks
- **Objects split by facet.** "Where is my HDFC account?" has two right answers, and "where is my passport?" has two (number vs file). That violates the "one mental model across all objects" quality bar.
- **Abstract hub names.** "Access" and "Papers" need learning. Notes (frequent, J14) sit in a hub named after paper.
- **Scalability.** Each new object type needs a decision about which hubs it joins, and how many.
- **Build cost.** Every type needs two or three facet renderings, not one.

### How B avoids the 13 destinations
It has four verb hubs. No hub corresponds to a collection: each mixes 3–6 collections, and most collections appear in more than one hub.

---

## Concept C — "Library": Today + one unified library

### Organising principle
**One library of objects, one template, types as filters (OOUX).** The user thinks "my stuff". The library is a single list of everything, with type
chips as filters (default All). A **Today** screen answers "what needs me and what do I use most". Search is a dedicated tab.

### Object placement
Every object lives in the Library under its type filter: Logins, Cards (credit + debit together), Bank accounts, Documents (with vehicle papers as a group), Vehicles, Notes,
Bills & dates, Emails & phones, Money (wallets, cash, investments, with the money headline above), Shared links. **My details** (derived personal facts) is the
first row of the Library. Card bills appear under Bills & dates next to bill reminders (presentation only, G1 #9).

### Phone navigation
Bottom tab bar: **Today · Library · Search**. The avatar and the privacy toggle are in the top bar. There is a "+" FAB on Today and Library, and it is context-aware on a type filter.

### Desktop navigation
A sidebar with Today, Library and a search field (⌘K, `/`), plus a footer with Settings and Lock. The Library is a list-detail split with a type-chip row above the list.

### How search works
A dedicated Search tab (phone) or a palette (desktop). Default scope is all, with type chips on the results. Each result row carries its inline copy actions. Zero state shows recently used items and pinned items.

### E1–E5 and J1–J16 (phone / desktop)
| Job | Phone | Desktop | How |
|---|---|---|---|
| **E1** search | 1+t | ⌘K +t | Trailing Search tab |
| **E2** quick access | 0 / 1 | 0 / 1 | Today: Quick access |
| **E3** copy password | 1 · 2+t · 3 (Library → Logins → copy) | 1 · ⌘K+t+⌘C · 3 | |
| E3 card (3 values) | 2+3 | 2+3 | Library → Cards |
| E3 bank details | 2+1 | 2+1 | |
| **E4** update balances | 1 (Today money glance → Update all) + t; or 2 (Library → Money) +1 | 2–3 | Money is a filter, not a place |
| **E5** documents | 2 (Library → Documents) + 1 open; preview inline; +3 share | same | |
| J3 doc number / personal info | 3 / 2 (Library → My details → copy) | same | |
| J4 | 0 | 0 | Today |
| J5 | 1 | 1 | |
| J6 | 0 (net on Today) · 2 | same | |
| J8 | 3+t | 2+t | |
| J9 | 6 (browse) · 5+t (search) | 5 | |
| J11 | 1 | 1 | |
| J12 | 3 | 2 | |
| J13 | 5 | 4 | |
| J14 | 2+t / 3 | 1+t / 2 | |
| J15 | 3 | 2 | |
| J16 | 4+t | 3+t | |

### Occasional management and settings
Management lives in the detail template. Type-specific list tools (Shared Active/History, document selection mode, note archive) are filters and toolbars
inside the corresponding Library view. Settings are reached from the avatar (phone) or the sidebar footer (desktop).

### R-PRIV / R-DEST fit
Very good. Each object is rendered once, so one reveal state covers it. List rows use the same sensitive-value component everywhere.

### Risks
- **Money becomes a filter.** E4 (weekly) and J6 (frequent) lose a direct home. The headline on Today softens this but doesn't fix it.
- **"All" can feel like a long undifferentiated list** unless rows are type-specific and sections are labelled.
- **Ten type chips** can be read as the old 13 destinations in disguise. They have to stay filters (URL `?type=`, same template, default All), never pages with their own designs.

### How C avoids the 13 destinations
It has three destinations. Types are filters of one list with one template, there is no per-type page design, and no type is a navigation item.

---

## Scoring matrix

### Method
- **Primary** = E1–E5. Each is scored 1–5 on four criteria, separately for phone and desktop:
  **T** taps (weight 0.35) · **V** time-to-value (0.25) · **D** discoverability (0.20) · **R** error risk, where higher means safer (0.20).
- **Platform weights:** phone 0.6, desktop 0.4. *Assumption:* the frequent jobs (J1 sign-in on phone, J2 checkout) mostly happen on the Android app or PWA.
  The owner should confirm this (rationale Q-3).
- **Experience weights** (from owner rank and frequency tier):

| E | Weight | Why |
|---|---|---|
| E1 global search | 0.25 | Owner rank 1. Frequent (J10). It is also the fallback route to E3 and E5 |
| E2 quick access | 0.20 | Owner rank 2. Serves the very frequent J1 directly |
| E3 copy passwords / cards / bank | **0.30** | Contains the only **very frequent** job (J1), plus J2 and bank info (frequent) |
| E4 update balances | 0.10 | Owner rank 4. **Weekly** (J7) |
| E5 documents find / preview / share | 0.15 | Owner rank 5. J3 frequent, J9 share unranked |

Criterion sub-score = 0.35·T + 0.25·V + 0.20·D + 0.20·R. Experience score = 0.6·phone + 0.4·desktop. Primary = Σ weight × experience score.
"Visual simplicity" earns nothing, as the owner instructed.

### Primary scores (T, V, D, R → sub-score)

**Concept A — Ask**
| E | Phone T,V,D,R | Phone sub | Desktop T,V,D,R | Desktop sub | Combined | × w | Weighted |
|---|---|---|---|---|---|---|---|
| E1 | 5,5,5,4 | 4.80 | 5,5,5,4 | 4.80 | 4.800 | 0.25 | 1.200 |
| E2 | 5,4,4,4 | 4.35 | 4,4,4,4 | 4.00 | 4.210 | 0.20 | 0.842 |
| E3 | 4,4,4,4 | 4.00 | 5,5,4,4 | 4.60 | 4.240 | 0.30 | 1.272 |
| E4 | 4,3,2,3 | 3.15 | 3,3,2,3 | 2.80 | 3.010 | 0.10 | 0.301 |
| E5 | 4,4,3,4 | 3.80 | 4,4,3,4 | 3.80 | 3.800 | 0.15 | 0.570 |
| | | | | | | **Primary** | **4.185** |

**Concept B — Jobs**
| E | Phone T,V,D,R | Phone sub | Desktop T,V,D,R | Desktop sub | Combined | × w | Weighted |
|---|---|---|---|---|---|---|---|
| E1 | 4,4,4,4 | 4.00 | 5,5,4,4 | 4.60 | 4.240 | 0.25 | 1.060 |
| E2 | 5,4,4,4 | 4.35 | 4,4,4,4 | 4.00 | 4.210 | 0.20 | 0.842 |
| E3 | 4,4,3,4 | 3.80 | 4,4,3,4 | 3.80 | 3.800 | 0.30 | 1.140 |
| E4 | 5,5,5,4 | 4.80 | 5,5,5,4 | 4.80 | 4.800 | 0.10 | 0.480 |
| E5 | 4,4,3,4 | 3.80 | 4,4,3,4 | 3.80 | 3.800 | 0.15 | 0.570 |
| | | | | | | **Primary** | **4.092** |

**Concept C — Library**
| E | Phone T,V,D,R | Phone sub | Desktop T,V,D,R | Desktop sub | Combined | × w | Weighted |
|---|---|---|---|---|---|---|---|
| E1 | 5,5,5,4 | 4.80 | 5,5,5,4 | 4.80 | 4.800 | 0.25 | 1.200 |
| E2 | 5,4,4,4 | 4.35 | 4,4,4,4 | 4.00 | 4.210 | 0.20 | 0.842 |
| E3 | 4,4,5,4 | 4.20 | 5,5,5,4 | 4.80 | 4.440 | 0.30 | 1.332 |
| E4 | 4,3,3,4 | 3.55 | 3,3,3,4 | 3.20 | 3.410 | 0.10 | 0.341 |
| E5 | 4,4,5,4 | 4.20 | 4,5,5,4 | 4.45 | 4.300 | 0.15 | 0.645 |
| | | | | | | **Primary** | **4.360** |

Example arithmetic (C, E3, phone): 0.35·4 + 0.25·4 + 0.20·5 + 0.20·4 = 1.40 + 1.00 + 1.00 + 0.80 = 4.20. Desktop: 1.75 + 1.25 + 1.00 + 0.80 = 4.80.
Combined: 0.6·4.20 + 0.4·4.80 = 2.52 + 1.92 = 4.44. Weighted: 4.44 × 0.30 = 1.332.

**Score rationale (the judgement calls)**
- E1: A and C both offer a one-tap, thumb-zone search with full scope. B's search field sits at the top of each hub (worse reach on phone: T4, V4) and its results cut across hubs (D4).
- E3: C and A tie on taps. C scores higher on discoverability (D5) because "Logins" and "Cards" can be browsed as well as searched. B splits payment and bank facets across hubs (D3).
- E4: B gives Money a hub (5,5,5). A hides it behind a command (D2) with no list to scan (V3, R3: updating from a results list risks editing the wrong row). C makes it a filter (3s).
- E5: C keeps number, files and sharing in one document object (D5). A and B split or hide them (D3).
- Error risk: generally 4. A's E4 is 3 for the reason above.

### Secondary criteria (1–5, unweighted, shown separately as required)
| Criterion | A | B | C | Notes |
|---|---|---|---|---|
| Learnability | 3 | 3 | 5 | A relies on recall. B's verb hubs and duplicated objects need learning. C is "home + everything + search" |
| Scalability to new object types | 5 | 2 | 5 | A and C: a new type adds one filter. B: every type needs hub decisions |
| Coverage of the 436 functions | 3 | 4 | 5 | A has no natural home for management-heavy functions (SH-03 tabs, DOC-09 selection, VEH garage, ST settings). B and C host all of them, but B duplicates |
| Privacy / safety fit | 4 | 4 | 4 | All three: one sensitive-value component, T3 only in Settings. B: duplicated reveal state. A: no query history needed |
| Android / offline fit | 3 | 4 | 5 | A: odd Back on a single surface. C: tabs + list-detail map onto Android's canonical list-detail and Back rules. All work offline (no server dependency) |
| Build risk on the existing store (5 = lowest) | 3 | 3 | 4 | A: search engine on the critical path. B: 2–3 renderings per type. C: one template + filter, existing routes reused |
| **Sum / mean** | **21 / 3.50** | **20 / 3.33** | **28 / 4.67** | |

### Sensitivity check
| Weighting | A | B | C |
|---|---|---|---|
| Owner-weighted (above) | 4.185 | 4.092 | **4.360** |
| Equal E weights (0.2 each) | 4.012 | 4.170 | **4.232** |
| Phone only | 4.155 | 4.060 | **4.315** |
| Desktop only | 4.230 | 4.140 | **4.428** |

C leads under every weighting, but the margins are small (≤0.27). Its one clear weakness is **E4**, which is exactly where B is strongest.

---

## Recommendation: C as the base, with B's Money hub and A's search behaviour ("Library + Money")

**Take from C (structure):** Home (attention + quick access) and one Vault library with type filters and one object template. This wins E3, E5,
learnability, coverage and build risk.

**Take from B (one hub, not the model):** **Money becomes a destination** of its own: balances with inline update, "Update all", card dues and bills,
wallets and investments. E4 and J6 are the only jobs where a job hub clearly beats a filter (B 4.80 vs C 3.41 on E4), and money is the
one domain whose *job* (reconcile balances, pay dues) genuinely cuts across five collections. Bank accounts and credit cards appear in Money (balance facet) and in the
Vault (details facet), and **both open the same detail**. This is the single place where B's duplication is accepted, because the payoff is concrete.

**Take from A (behaviour, not the structure):** search has its own tab on phone and a palette on desktop, with **default scope all, commands in
results, inline copy on every result, ⌘K and `/` everywhere, and no query history**. The phone's Home also has a search field at the top.

**Not taken:** A's tab-less single surface (browsing, Back and discoverability risks). B's Access and Papers hubs (they split objects).

### Hybrid score (same method)
| E | Phone T,V,D,R | Phone sub | Desktop T,V,D,R | Desktop sub | Combined | × w | Weighted |
|---|---|---|---|---|---|---|---|
| E1 | 5,5,5,4 | 4.80 | 5,5,5,4 | 4.80 | 4.800 | 0.25 | 1.200 |
| E2 | 5,4,4,4 | 4.35 | 4,4,4,4 | 4.00 | 4.210 | 0.20 | 0.842 |
| E3 | 4,4,5,4 | 4.20 | 5,5,5,4 | 4.80 | 4.440 | 0.30 | 1.332 |
| E4 | 5,5,5,4 | 4.80 | 5,5,5,4 | 4.80 | 4.800 | 0.10 | 0.480 |
| E5 | 4,4,5,4 | 4.20 | 4,5,5,4 | 4.45 | 4.300 | 0.15 | 0.645 |
| | | | | | | **Primary** | **4.499** |

Secondary for the hybrid: learnability 4 (one more tab, and accounts/cards appear in two places), scalability 5, coverage 5, privacy 4, Android/offline 5,
build risk 4 → **27 / 4.50**. The hybrid gives up a point of learnability against C to gain 0.139 on the primary score, all of it from E4.
Sensitivity: equal weights 4.510, phone only 4.440, desktop only 4.588.

**Honest caveat:** the scores are expert estimates by the person proposing the hybrid. The independent critique (WP5) should re-score blind.
The E3 score (phone T4) is capped because copying anything that isn't pinned or recent needs either a search or a Vault filter. Per-field pinning would
raise it, but it needs data the contract lacks (rationale FI-1).

### How the recommendation avoids the old 13 destinations
| Old destination | Where it goes | Why that isn't a destination |
|---|---|---|
| Home | Home (new content: quick access + attention + money line; no KPIs, no category grid) | Retained as a job surface, not a menu |
| Documents, Vehicles, Notes, Passwords, Emails & mobile, Shared, Bills & Dates, Debit cards, Credit cards, Bank accounts | Vault type filters (Cards merges debit + credit) | One list, one template, filter chip, default All; not in primary navigation |
| Money | Money hub (now owns balances, dues and bills facets) | One of 4 destinations; spans 5 collections |
| Settings | Avatar / sidebar footer | Utility, not primary navigation |

Primary navigation has **4 destinations** (Home, Vault, Money, Search), none of them a collection. Legacy collection URLs still resolve (to Vault
with a type filter) because protected code generates them. That is addressing, not navigation.
