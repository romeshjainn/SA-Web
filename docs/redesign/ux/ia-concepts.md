# WP3 — Three IA concepts, scoring and recommendation

Phase: P2 Define · Brief: `briefs/02-ux-architecture.md` (WP3) · Author: Senior UX Architect · Date: 2026-12-04 · **Revised 2026-12-04 (brief 02b §C): scoring narrative
corrected, error risk re-scored, critic's blind scores shown side by side**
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
It has three destinations. Types are views of one list with one template and no type is a navigation item. *Correction (critique R2):* the first pass claimed "no per-type page design" while the recommendation specified bespoke toolbars per type. The recommendation now has **one S-VAULT specification with a closed list of per-type extensions** (`screens.md` §2); that, not "no per-type design", is the claim.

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

### Primary scores, revised (T, V, D, R per platform → combined)

The first pass scored error risk (R) 4 in 38 of 40 cells, gave C the benefit of three judgement calls, and ignored that A, C and the hybrid reach bulk balance update in
the same number of taps. All three points of the critique (§1.3) are accepted below except where stated. The first-pass numbers are kept in the comparison table.

| E (weight) | A — Ask | B — Jobs | C — Library | Hybrid (as revised) |
|---|---|---|---|---|
| E1 (.25) | 5,5,5,4 \| 5,5,5,4 → 4.800 | 4,4,4,**3** \| 5,5,4,4 → 4.120 | 5,5,5,4 \| 5,5,5,4 → 4.800 | 5,5,5,4 \| 5,5,5,4 → 4.800 |
| E2 (.20) | 5,4,4,4 \| 4,4,4,4 → 4.210 | 5,4,4,4 \| 4,4,4,4 → 4.210 | 5,4,4,4 \| 4,4,4,4 → 4.210 | 5,4,4,4 \| 4,4,4,4 → 4.210 |
| E3 (.30) | 4,4,4,**3** \| 5,5,4,4 → 4.120 | 4,4,**4**,4 \| 4,4,**5**,4 → 4.080 | 4,4,**4**,4 \| 5,5,5,4 → 4.320 | 4,4,**4**,4 \| 5,5,5,4 → 4.320 |
| E4 (.10) | **5**,3,**3**,3 \| **5**,3,**3**,3 → 3.700 | 5,5,5,4 \| 5,5,5,4 → 4.800 | **5**,3,3,**3** \| **5**,3,3,4 → 3.780 | 5,5,5,4 \| 5,5,5,4 → 4.800 |
| E5 (.15) | 4,4,3,4 \| 4,4,3,4 → 3.800 | 4,4,3,4 \| 4,4,3,4 → 3.800 | 4,4,**4**,4 \| 4,5,**4**,4 → 4.100 | 4,4,**4**,4 \| 4,5,**4**,4 → 4.100 |
| **Weighted primary** | **4.218** | **4.146** | **4.331** | **4.433** |
Bold = changed from the first pass. Method unchanged: sub-score = 0.35·T + 0.25·V + 0.20·D + 0.20·R; combined = 0.6·phone + 0.4·desktop.

**Cell changes and why**
| Change | Reason | Source |
|---|---|---|
| B E3 D 3 → 4 (phone), 3 → 5 (desktop) | B's Access hub is copy-first by design and its browse path doesn't depend on remembered state. The facet split costs B in E5 and learnability, not in finding a password. Phone stays 4 for the same reason C's does (chip row off-screen at 375) | Critique §1.3 (2): accepted |
| C and hybrid E3 D 5 → 4 (phone) | "Logins" is one chip away, but cards and bank accounts sit in a scrolled chip row at 375; with remembered state the path is 2 taps, otherwise 3 (critique 4.9). Desktop keeps 5 (all chips visible) | Critique §1.3 (1) and 4.9: accepted |
| C and hybrid E5 D 5 → 4 | One document object (number + files + sharing) is a real advantage, but Documents is still a chip among ten; D5 overstated it | Critique §1.3 (1): accepted |
| A E4 T 4 → 5, D 2 → 3; C E4 T 4/3 → 5 | A ("Update balances" in the zero state), C (Today money glance → Update all) and the hybrid (Home money line → Update balances) all reach bulk update in **one tap from the landing screen**. The hub's lead is in V and D (per-account balances for J6, a place to scan), not in taps | Critique §1.3 (3): accepted |
| R re-scored in every cell (see the analysis below): A E3 phone 4 → 3, B E1 phone 4 → 3, C E4 phone 4 → 3 | Hazards scored by structural exposure | Critique §1.3 (5), brief 02b §C |
| E1: hybrid keeps 5,5,5 on phone | The revised hybrid **removes Home's top search field** (decision on R6), so the critic's consistency point (B penalised for a top field the hybrid also had) no longer applies; B keeps T4/V4 for its top-of-hub field | Critique §1.3 (4): resolved by the design change |

### Error-risk analysis (R), the real version
**Rubric.** R = 5: no plausible wrong-row or wrong-field error on the path; 4: hazards exist but the structure keeps exposure low and a concept-independent rule removes them;
3: the structure routes the job through a hazard by default; 2: the hazard is unavoidable on the main path. **Concept-independent rules** (freeze order while in use, resolve
a tap at pointer-down, word labels, CVV separated, missing values keep their slot, item-naming copy toast; `interaction-rules.md` §2.1, §3) are assumed for **all four
columns**, because any concept can adopt them; crediting them only to the recommendation would repeat the first pass's bias.

| # | Hazard (E3 unless noted) | What goes wrong | A | B | C | Hybrid | Rule that mitigates it |
|---|---|---|---|---|---|---|---|
| H1 | Live re-ranking under a pending tap | Copies another item's password while results reorder | **Every** retrieval goes through live results (no stable browse list) → exposed by default | Stable Access lists; search optional | Stable Vault lists; search optional | Same as C | Re-rank only after 300 ms idle, never under a pointer; tap resolved at pointer-down |
| H2 | Recency list reorders after copy | 2nd tap (Copy password, Expiry) lands on a different item | Zero state | Today pins | Today | Home Quick access + Search zero state | Freeze order while the screen is visible |
| H3 | Adjacent copy targets | CVV (S1) copied instead of the number; username vs password | Same row anatomy in all concepts | same | same | same | CVV separated by a gap and divider; word labels |
| H4 | Covered or shifted targets | FAB over the copy column; strip collapses when a value is missing | FAB on omnibox screen | FAB on Today/Papers | FAB on Today/Library | **Removed**: Add is left-aligned on Home, in the top bar in Vault views | No floating control over the action column; missing values keep their slot |
| H5 | Mode error between inputs (E1) | Types into a local filter, gets "nothing", or a top-of-hub field that looks local but is global | One input | **Per-hub fields that look local** | Search tab + local filters | Search tab + local filters that **fall through to global results** | Filter fall-through; visible scope labels |
| H6 | Editing the wrong amount (E4) | Updates the wrong account from a mixed list | Edits from a **results list** | Hub list of amounts only | **Money filter mixes copy rows and amount edits** in one Library list | Money rows hold amounts only; Vault rows hold no amounts (amount rule) | One Update button per row; amount rule |

**Result.** Most hazards (H2, H3, H4) are row-anatomy hazards shared by every concept, so once the concept-independent rules apply they don't discriminate: those cells stay 4.
Only three hazards are structural and they move scores: H1 makes A's phone E3 a 3 (its whole retrieval path is a live list; desktop stays 4 because keyboard selection in the
palette is not position-sensitive), H5 makes B's phone E1 a 3, and H6 makes C's phone E4 a 3 (desktop 4: a mouse pointer on a wide list is less error-prone). No cell earns
a 5: copying secrets from lists always carries some wrong-row risk, and the item-naming toast only catches it after the fact. **R now varies in 5 of the 40 concept cells,
and the analysis shows why it doesn't vary more** rather than defaulting to 4.

### First pass, revised and critic's blind scores side by side
| Primary score | A | B | C | Hybrid | Hybrid lead over the next concept |
|---|---|---|---|---|---|
| Architect, first pass | 4.185 | 4.092 | 4.360 | 4.499 | 0.139 (over C) |
| **Architect, revised** | **4.218** | **4.146** | **4.331** | **4.433** | **0.102 (over C)**; 0.215 over A |
| Critic, blind (`reviews/critique.md` §1.2) | 4.24 | 4.24 | 4.22 | 4.37 | 0.13 (over A and B); 0.15 over C |

**What the numbers do and don't say.**
- The hybrid leads in every scoring, **by about 0.10–0.15**. That is a narrow lead from expert estimates, not dominance; the P5 timed tasks settle it.
- **A, B and C are effectively tied on retrieval.** In the critic's scoring they sit within 0.02; in the revised architect scoring C is 0.11 ahead of A and 0.19 ahead of B,
  and most of that gap is A's live-list error risk (H1) and B's facet split on E5. Neither margin is large enough to choose a structure on.
- **C was chosen as the base for the secondary criteria, not for retrieval speed**: learnability (one "home + everything + search" model), coverage of the 436 functions with
  one template, scalability, Android list-detail fit and the lowest build risk on the existing store (secondary sum 28 vs 21 and 20). The first pass's claim that C "wins E3, E5"
  (rationale K2) is withdrawn.
- **The hybrid's lead over C comes from E4 (weight 0.10)**, i.e. from Money as a hub: per-account balances for J6, one place to scan and reconcile, and (after this revision) the
  single home for bills. Its tap path to bulk update is the **same** as A's and C's (one tap from the landing screen).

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

### Sensitivity check (revised cells)
| Weighting | A | B | C | Hybrid |
|---|---|---|---|---|
| Owner-weighted (above) | 4.218 | 4.146 | 4.331 | **4.433** |
| Equal E weights (0.2 each) | 4.126 | 4.202 | 4.242 | **4.446** |
| Phone only | 4.150 | 4.070 | 4.240 | **4.350** |
| Desktop only | 4.320 | 4.260 | 4.468 | **4.558** |

Among the three pure concepts C leads under every weighting, but by ≤ 0.19 and, under equal weights, by only 0.04 over B. Its one clear weakness is **E4**, which is
exactly where B is strongest. The phone/desktop split (60/40) is owner question Q-3; with phone only, the order is unchanged.

---

## Recommendation: C as the base, with B's Money hub and A's search behaviour ("Library + Money")

**Take from C (structure), for the secondary criteria:** Home (attention + quick access) and one Vault library with type views that share one specification and one object
template. This is chosen for learnability, coverage, scalability, Android fit and build risk, **not** because it wins retrieval: on E1–E3 it is tied with A and B within the
precision of these estimates.

**Take from B (one hub, not the model):** **Money becomes a destination** of its own: balances with Update, "Update all", **every bill and due (the single bill list)**,
wallets and investments. E4 and J6 are the only jobs where a job hub clearly beats a filter (B 4.80 vs C 3.78 on E4, from V and D, not taps), and money is the one domain whose
*job* (reconcile balances, pay dues) genuinely cuts across five collections. Bank accounts and credit cards appear in Money (amounts) and in the Vault (details, **no amounts**),
and **both open the same detail**. This is the single place where B's duplication is accepted, and the amount rule keeps it teachable: *amounts in Money, details in the Vault*.

**Take from A (behaviour, not the structure):** search has its own tab on phone and a palette on desktop, with **default scope all, commands in results (last, never the default
row), inline copy on every result, ⌘K and `/` (scoped, can be turned off), and no query history**. Home has **no** second search field (the Search tab owns E1).

**Not taken:** A's tab-less single surface (browsing, Back and discoverability risks; live-list error risk on every copy). B's Access and Papers hubs (they split objects).

### Hybrid score (same method, revised)
| E | Phone T,V,D,R | Phone sub | Desktop T,V,D,R | Desktop sub | Combined | × w | Weighted |
|---|---|---|---|---|---|---|---|
| E1 | 5,5,5,4 | 4.80 | 5,5,5,4 | 4.80 | 4.800 | 0.25 | 1.200 |
| E2 | 5,4,4,4 | 4.35 | 4,4,4,4 | 4.00 | 4.210 | 0.20 | 0.842 |
| E3 | 4,4,4,4 | 4.00 | 5,5,5,4 | 4.80 | 4.320 | 0.30 | 1.296 |
| E4 | 5,5,5,4 | 4.80 | 5,5,5,4 | 4.80 | 4.800 | 0.10 | 0.480 |
| E5 | 4,4,4,4 | 4.00 | 4,5,4,4 | 4.25 | 4.100 | 0.15 | 0.615 |
| | | | | | | **Primary** | **4.433** |

Secondary for the hybrid: learnability 4 (one more tab, and accounts/cards appear in two places), scalability 5, coverage 5, privacy 4, Android/offline 5,
build risk 4 → **27 / 4.50**. The hybrid gives up a point of learnability against C to gain 0.102 on the primary score, all of it from E4.

**Honest caveat:** the scores are expert estimates; the proposer's revised numbers and the critic's blind numbers agree on the ranking of the hybrid and disagree on the order
of A, B and C, which confirms that the pure concepts are within noise of each other. E2 is capped at phone T5/V4/D4 for every concept because cards and bank accounts can't be
pinned (no field; FI-1); the revision adds the primary bank account to Quick access, which helps J2/J9 for one account but doesn't change the cell.

### How the recommendation avoids the old 13 destinations
| Old destination | Where it goes | Why that isn't a destination |
|---|---|---|
| Home | Home (new content: quick access + attention + money line; no KPIs, no category grid) | Retained as a job surface, not a menu |
| Documents, Vehicles, Notes, Passwords, Emails & mobile, Shared, Debit cards, Credit cards, Bank accounts | Vault type views (Cards merges debit + credit) | One list, one specification with a closed list of extensions, one template; not in primary navigation |
| Bills & Dates | **Bills → Money › Bills & dues** (with card bills); dates and birthdays → Vault › Dates | Bills get one home (critique R1) |
| Money | Money hub (owns amounts: balances, owed, and every bill and due) | One of 4 destinations; spans 5 collections |
| Settings | Avatar / sidebar footer | Utility, not primary navigation |

Primary navigation has **4 destinations** (Home, Vault, Money, Search), none of them a collection. Legacy collection URLs still resolve (to Vault
with a type filter) because protected code generates them. That is addressing, not navigation.
