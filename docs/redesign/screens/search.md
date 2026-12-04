# Global search: implementation specification (S-SEARCH · O-SEARCH)

Phase 6 · Brief 04 §S1 · Author: Search Specialist · Date: 2026-12-04 · Status: **draft for orchestrator review**

**What this file owns:** the search engine (matching, index, scoring, grouping), result rows and actions on search surfaces, search states, the phone page,
and the field-by-field coverage table. **What it references instead of restating:** entry points and the desktop key table (`ux/navigation.md` §2.1, §2.4),
row anatomy (`ux/interaction-rules.md` §3), copy/reveal/re-mask (`interaction-rules.md` §6), order stability (§2.1), keyboard globals (§9), privacy classes
(`discovery/requirements-privacy.md` §2). If this file and those disagree, see §15; until the orchestrator rules, those files win for the topics they own.

**Markers.** **[V]** verified in code at the cited `file:line` on `redesign/romos` @ `225caa6`. **[A]** assumption, to be checked by the implementer. Classes:
**N** not sensitive · **S1** secret · **S2** identifier · **S3** money · **S4** personal record (R-PRIV §2) · **X** "label only": a value that is matched but never
echoed in any privacy mode, because it can hold an S1 secret the app cannot detect (custom-field values, credential and card notes).

**Constraint (README UI-composition rule, ruling D-3):** everything here is implementable in `components/**` (chiefly `components/layout/vault-search.ts` and the
search UI) by reading `useVault()` state, `useItemMeta()`, `useVaultSync()` and existing `lib/` helpers read-only. No `lib/` change, no new stored field, no new
value semantics. The only writes search performs are existing ones: `markAccessed`, the password `lastUsedAt` save, and the reminder Mark done/paid save (§8).

---

## 1. Baseline: today's engine [V]

| Aspect | Today | Source |
|---|---|---|
| Collections | The 8 linkable collections only (documents, vehicles, bankAccounts, debitCards, creditCards, credentials, contacts, notes). Reminders, holdings, shares, profile/facts are **not searched** | `vault-search.ts:220`; `lib/relations.ts:59`; `lib/vault-store-core.ts:27-39` |
| Normalisation | `NFKD`, strip combining marks U+0300–U+036F, lowercase | `vault-search.ts:52-54` |
| Tokens | Split on whitespace; empty query → no results; `MIN_QUERY_LENGTH = 1` | `vault-search.ts:49, 60-65, 215-216` |
| Match | **Every** token must be a substring of **some** indexed field (AND across tokens, OR across fields). Fields flagged `compact` also match with `[\s\-./·]` removed from both sides | `vault-search.ts:56-58, 202-205, 245-253` |
| Fields | Primary = title (w10) + subtitle (w4) from `describeItem`; secondary per collection; related-item titles (w1) | `vault-search.ts:227-237`; `lib/relations.ts:273-325` |
| Score | Σ over tokens of the **highest-weight** field that token matched; +20 title equals phrase, else +12 title starts with phrase, else +4 a title word starts with the first token | `vault-search.ts:245-266` |
| Match line | First token matched **outside** primary produces one line: `"<Label>: <snippet ±28 chars>"`, or `"Matches <label lowercased>"` when the field has no snippet or is private while masked | `vault-search.ts:50, 182-189, 207-212, 255-258` |
| Numbers | Document number full (compact, private). Cards and accounts: **last four only**. Contact phone compact | `vault-search.ts:88, 119, 132, 144, 164` |
| Grouping | One group per collection, sorted by score then title, sliced to `limitPerGroup` (default 10, total lost); **groups sorted by their best score** | `vault-search.ts:214, 281-287` |
| Privacy input | `masked: state.preferences.maskByDefault` (the synced preference) | `components/layout/command-search.tsx:74` |
| UI | cmdk `CommandDialog` (listbox, not grid), ⌘K/Ctrl+K toggle, groups: Recent (zero state) · results · Add · Go to. Enter opens; no inline actions; Esc closes | `command-search.tsx:51-60, 102-173` |
| Tests | `tests/dashboard/vault-search.test.ts`, incl. an assertion that **full card and account numbers do not match** | `vault-search.test.ts:109-113` |

## 2. Surfaces and entry points

Entry points are owned by `ux/navigation.md` §2.1 (phone: Search tab only; tablet/desktop: rail/sidebar field, ⌘K/Ctrl+K, `/`). Additional exact rules:

| Surface | Breakpoint | What it is |
|---|---|---|
| **S-SEARCH page** `/search` | < 768 | Page with a `search` landmark (§11). Not a combobox |
| **O-SEARCH palette** | ≥ 768 | Modal dialog, grid combobox (§10). Opened by the rail/sidebar search field, ⌘K/Ctrl+K, `/` |
| **Full results page** `/search` | ≥ 768 | Same page as phone, laid out in two panes at ≥ 1024 (results list · detail of the selected result; opening a result **replaces** history, IA §5.1 rule 4). Single pane at 768–1023 (opening navigates). Uses the list model (natural Tab order, no ↑/↓), not the grid |
| **"Elsewhere in your vault"** | all | Inline block in Vault views when the view filter has ≤ 3 local matches (navigation §2.1). Spec in §9.6 |

- The rail/sidebar "search field" is a **button styled as a field** ("Search RomOS", shortcut hint ⌘K / Ctrl K) that opens the palette; it is not a second text input
  (today's pattern, `command-search.tsx:82-90` [V]).
- ⌘K/Ctrl+K while the palette is open closes it (navigation §2.4). While another dialog or sheet is open it does nothing (interaction-rules §9).
- Opening the palette never changes the URL. Closing returns focus to the element that had it.
- A viewport crossing 768 px while the palette or page is open keeps the current surface until it is closed or navigated away from [decision].

## 3. Query handling

1. **Input:** `type="search"`, `autocomplete="off"`, `autocorrect="off"`, `autocapitalize="none"`, `spellcheck="false"`, `enterkeyhint="search"`, `maxLength=100`,
   font size ≥ 16 px on phone (no iOS zoom). Label "Search everything" (page) / "Search RomOS" (palette).
2. **Tokenise** with today's `searchTokens` (`vault-search.ts:60-65`) unchanged. Whitespace-only → zero state.
3. **Debounce:** results for a new query are computed and painted after the input has been idle **300 ms** (interaction-rules §2.1 rule 3). The previous results stay on
   screen meanwhile (no blanking, no spinner). If a pointer is down on the results when the timer fires, the update waits for `pointerup`/`pointercancel`.
4. **Index lifetime:** the per-record field list (§6) is built once per change of vault state, privacy-independent, and memoised on the state object identity; a query only
   scans it. The relation index (`buildRelationIndex`) is built once per state, not per query (today it is per query, `vault-search.ts:217`) [decision; perf].
5. **Query in the URL (privacy rule, new) [decision, owner question Q-S1]:** the page writes `q` with `replace` (IA §5.1 rule 4) **unless the query is sensitive-looking**:
   after removing `[\s\-./·]`, any token is ≥ 6 characters long and contains ≥ 4 digits (card, account, Aadhaar, PAN, policy, chassis numbers). Such a query is kept in UI
   memory only and any existing `q` is removed with `replace`. Reason: URLs persist in browser history outside the encrypted vault, and "no query history" is a rule
   (navigation §2.2). `type` is always written. The page `<title>` is always "Search · RomOS" and never contains the query.
6. "See all results" / ⌘Enter navigates to `/search` carrying the query (in `q` when allowed by rule 5, otherwise in shell memory) and the active `type`.

## 4. Matching algorithm (exact)

For each search document *d* (one per result row candidate, §6) with indexed fields *F(d)*, and query tokens *t₁…tₙ*:

1. A field *f* matches token *t* if `normalize(f.text).includes(t)`, or, when *f* is `compact` and `compact(t) ≠ ""`, `compact(normalize(f.text)).includes(compact(t))`
   (today's `fieldMatches`, `vault-search.ts:202-205`). Substring anywhere, no prefix requirement, **no fuzzy or typo tolerance**, no stemming, no synonyms except the
   explicit command synonyms (§8.5) and personal-fact aliases (§6.10).
2. *d* matches iff **every** token matches at least one field of *d*.
3. Fields with empty or whitespace-only text are not indexed (`vault-search.ts:193-199`).
4. Never indexed under any mode: every S1 value and every S3 value (§12). Date fields are not indexed (§6, decision D-S4).

## 5. Scoring, ranking and grouping

### 5.1 Score (today's formula, kept) [V `vault-search.ts:245-266`]
`score(d) = Σᵢ max{ weight(f) : f ∈ F(d), f matches tᵢ }` plus one title bonus: **+20** if `normalize(title) === tokens.join(" ")`, else **+12** if it starts with that
phrase, else **+4** if any whitespace-separated title word starts with *t₁*. Weights per field are in §6.

### 5.2 Order within a group
1. score, descending; 2. **active before inactive** (inactive = archived note, completed reminder, revoked or ended share, expired document per its existing expiry
status); 3. **most recent activity** first: `max(meta.accessedAt, meta.updatedAt)` from `useItemMeta()` (`lib/vault-store-core.ts:52` [V]); 4. title, `localeCompare`;
5. result key (determinism). Steps 2–3 are new tie-breakers [decision D-S2: frequent retrieval wins ties, G1 #2].

### 5.3 Groups and their fixed order
Groups appear in this **fixed order** (navigation §2.2 "Vault order", extended for the new kinds); empty groups are omitted:

| # | Group heading | Contains | `type=` value (IA §5.2) |
|---|---|---|---|
| 0 | **Top match** | One row, see 5.4 | — |
| 1 | My details | Personal facts | **none exists** (§15 C-7): group shown only when no type chip is active |
| 2 | Passwords | credentials | `logins` |
| 3 | Cards | creditCards + debitCards, merged and ranked together; kind shown in the subtitle | `cards` |
| 4 | Documents | documents + vehicle papers (G1 #9) | `documents` |
| 5 | Bank accounts | bankAccounts | `bank` |
| 6 | Notes | notes (both note and link types; archived included, labelled) | `notes` |
| 7 | Emails & phones | contacts | `contacts` |
| 8 | Dates | reminders without `bill` (dates and birthdays) | `dates` |
| 9 | Vehicles | vehicles | `vehicles` |
| 10 | Shared links | shares | `shared` |
| 11 | Bills & dues | reminders with `bill` (`lib/important-dates.ts:44` rule [V]) | `money` |
| 12 | Wallets & investments | holdings | `money` |
| 13 | Commands | §8.5; always last, never the default row | `settings` filters to "Go to <settings section>" commands only |

- **Caps:** with no type chip, each group shows its **5** best rows, followed by a "Show all N <heading>" row when N > 5 (N = the group's full count). The engine returns
  every match and the full count; the UI caps (today's `slice` loses the total, `vault-search.ts:283`).
- With a type chip active: that chip's groups only, **uncapped**, no Top match; above ~200 rows the list virtualises (interaction-rules §2).
- Why fixed order instead of today's best-score order: stable positions while typing and a predictable place for each type. Best-first is preserved by Top match.

### 5.4 Top match
Shown only when no type chip is active **and** matches span ≥ 2 object groups. It is the highest-scoring object across all groups (same tie-breakers as 5.2, then
group order). It is rendered once, under the heading "Top match", with its full row anatomy, and is **omitted from its own group's visible rows** (the group's "Show all N"
still counts it; a group left with no visible row is omitted). Commands are never eligible; personal facts are. Enter in the palette's Editing mode opens the Top match (or the first object row when there is no Top match); this satisfies navigation §2.4 "opens the first object".

### 5.5 Type chips
Toggle buttons (`aria-pressed`, interaction-rules §2.2), shown only once a query has results, one per **non-empty** chip value, in group order, each with its count
("Passwords 3"; name "Passwords, 3 results"). Single selection: pressing a chip presses it and un-presses any other; pressing the pressed chip un-presses it (back to
all). The pressed chip shows a visible "×". The selection persists while the query changes; if the pressed chip's count becomes 0 it stays visible as "Passwords 0"
with the no-results state scoped to it ("Nothing in Passwords matches “q”" + "Search all types").

## 6. Index and coverage, field by field (single source)

Columns: **Stored** = `lib/types.ts` line [V]. **Today** = indexed today (`vault-search.ts` line) [V]. **Redesign** = indexed after this spec, all achievable by UI-layer
change: weight · `c` = compact · match label. **Future BL** = needs a future business-logic or data change, with the reason. **Shown** = what a result may display
(title, subtitle or match line) per privacy mode: *on* / *off*. "Label only" = `Matches <label>` in both modes. Primary fields (title w10, subtitle w4) never produce
a match line because they are already visible. Fields not listed under a collection do not exist on that type.

### 6.1 Passwords (`Credential`, `types.ts:285-302`) · href `/passwords?id=` (`lib/relations.ts:348` [V])
| Field | Stored | Today | Redesign | Future BL | Shown |
|---|---|---|---|---|---|
| name | :287 | Title (`relations.ts:309`) | Title w10 | — | Title (N) |
| url | :288 | Host w6 "Website" (`:152`); subtitle fallback | Same | — | Host snippet (N) |
| username | :289 | w5 "Username" (`:153`); subtitle (`relations.ts:310`) | Same | — | Subtitle (N) |
| password | :292 | No | **Never (S1)** | — | Never |
| category | :293 | w2 raw id (`:154`) | Same | — | — |
| notes | :295 | w1 "Notes", private, no snippet (`:155`) | w1 "Notes", **X** | — | Label only |
| customFields label / value | :296 | label w2 snippet; value w2 private compact (`:67-72`) | Same; value **X** | — | Label snippet (N) / label only |
| contactId, recoveryContactId | :290-291 | No | Not indexed [decision: D-CONTACT "Used in" covers it] | — | — |
| favorite, createdAt, updatedAt, passwordChangedAt, lastUsedAt, id | :286, 294, 297-300 | No | Not indexed (dates, flags) | — | — |
| links | :301 | Related titles w1 (`:232-237`) | Same | — | "Related to: <title>" (N) |

### 6.2 Cards: credit (`CreditCard`, `:312-338`) and debit (`DebitCard`, `:267-281`) · hrefs `/credit-cards?id=`, `/debit-cards?id=`
| Field | Stored | Today | Redesign | Future BL | Shown |
|---|---|---|---|---|---|
| nickname | cc :314 · dc :270 | Title (`relations.ts:297, 302`) | Title w10 | — | Title |
| bank / bankName (credit) | :315-316 | w6 (`:139`) | Same | — | Subtitle |
| bank via `accountId` (debit) | :269 | w6 from linked account (`:127-129`) | Same, **+ linked account nickname w3 "Account"** (new) | — | "Account: <nickname>" (N) |
| number | cc :318 · dc :271 | **Last four** w5 (`:132, 144`) + subtitle ending (`relations.ts:297, 303`) | Last four w5 **+ full number w5 `c` "Card number"** (new; navigation §2.2) | — | Subtitle `•••• 4821` always. Match line: *on* "Matches card number" / *off* "Card number: <formatted full number>" (G2 #5) |
| cvv | cc :320 · dc :273 | No | **Never (S1)** | — | Never |
| expiry | cc :319 · dc :272 | No | Not indexed (date) | — | Inline action label "Expiry 12/28" (N, R-PRIV §2) |
| network | cc :321 · dc :274 | w3 (`:130, 141`) | Same | — | — |
| tier | cc :322 · dc :275 | w2 "Variant" (`:131, 142`) | Same | — | Snippet (N) |
| holder (credit only) | :317 | w3 "Card holder" (`:140`) | Same | — | Snippet (N) |
| rewards (credit) | :333 | w2 "Rewards" (`:143`) | Same | — | Snippet (N) |
| notes (credit) | :335 | w1 private (`:145`) | w1 "Notes", **X** | — | Label only |
| customFields | cc :336 · dc :279 | as 6.1 | as 6.1 | — | as 6.1 |
| creditLimit, outstanding, availableCredit, minimumDue, annualFee, atmLimit, posLimit, balanceHistory, statements[].amount | :324-327, 334, 277-278, 232, 308 | No | **Never (S3)** | — | Never (no amount on any search row, §7.1) |
| statements (dates, paidOn), statementDay, dueDay, autopay, autopayAccountId, contactless, balanceUpdatedOn | :328-332, 304-310, 323, 276, 231 | No | Not indexed. Statements are reached through their card (navigation §2.3) | — | Status "due / expired / expires soon" per row anatomy |
| links | cc :337 · dc :280 | Related w1 | Same | — | Related to |

### 6.3 Bank accounts (`BankAccount`, `:239-263`) · href `/bank-accounts?id=`
| Field | Stored | Today | Redesign | Future BL | Shown |
|---|---|---|---|---|---|
| nickname | :243 | Title + ending (`relations.ts:289`) | Title w10 | — | Title (incl. `•••• 1234`) |
| bank / bankName | :241-242 | w7 (`:113`) | Same | — | Subtitle |
| type | :244 | w3 (`:114`); subtitle "Savings account" | Same | — | Subtitle |
| holder / jointHolder | :245-246 | w3 / w2 snippet (`:115-116`) | Same | — | Snippet (N) |
| accountNumber | :247 | **Last four** w5 (`:119`) | Last four w5 **+ full number w5 `c` "Account number"** (new) | — | *on* "Matches account number" / *off* "Account number: <full>" |
| ifsc | :248 | w4 snippet (`:118`) | Same | — | Snippet (N) |
| micr, swift | :249-250 | No | **w2 snippet "MICR" / "SWIFT"** (new) [A: public bank codes like IFSC; confirm in `ux/privacy-security.md`] | — | Snippet (N) |
| branch | :251 | w3 snippet (`:117`) | Same | — | Snippet (N) |
| branchAddress | :252 | No | **w2 snippet "Branch address"** (new) | — | Snippet (N) |
| customerId | :253 | w2 private (`:121`) | w2 `c` "Customer ID", S2 | — | *on* "Matches customer ID" / *off* "Customer ID: <value>" |
| upiId | :254 | w3 private (`:120`) | w3 "UPI ID", S2 (R-PRIV §2) | — | *on* "Matches UPI ID" / *off* "UPI ID: <value>" |
| nominee | :255 | No | **w2 "Nominee", S4** (new) | — | *on* "Matches nominee" / *off* snippet |
| balance, balanceHistory | :257, 232 | No | **Never (S3)** | — | Never |
| openedOn, primary, balanceUpdatedOn, id | :256, 258, 231 | No | Not indexed; Primary shown as status text in the subtitle | — | "Primary" (N) |
| mobileId, emailId | :259-260 | No | Not indexed [decision, as 6.1 contactId] | — | — |
| customFields, links | :261-262 | as 6.1 | as 6.1 | — | as 6.1 |

### 6.4 Documents (`VaultDocument`, `:115-134`; `DocumentFile`, `:93-103`) · href `/documents?id=`
| Field | Stored | Today | Redesign | Future BL | Shown |
|---|---|---|---|---|---|
| title | :118 | Title (`relations.ts:278`) | Title w10 | — | Title |
| type (+ customTypeLabel) | :117, :129 | Type label w6, custom label w6 (`:83-84`); subtitle | Same | — | Subtitle |
| holder | :119 | w4 snippet (`:86`) | Same, N [A: a holder *name* is N; R-PRIV S4 "holder details" read as DOB/address; confirm in privacy-security.md] | — | Snippet / row subtitle |
| number | :120 | w5 `c` private, no snippet (`:88`) | Same, S2, label "Document number" | — | Row subtitle `•••• 7781` always. Match: *on* "Matches document number" / *off* "Document number: <full>" |
| issuer | :121 | w4 snippet (`:87`) | Same | — | Snippet (N) |
| issuedOn, expiresOn, reminderDays | :122-123, 131 | No | Not indexed (dates) | Document reminders deferred (G1 #8) | Expiry status per row anatomy |
| values (type-specific) | :124 | w2 private `c`, label "Document details" (`:89`) | w2 `c`, S4, **label = the field's own label** from `getDocumentType(type).fields` (fallback "Document details") (changed) | — | *on* "Matches <field label>" / *off* "<Field label>: <value>" |
| customFields | :125 | as 6.1 | as 6.1 | — | as 6.1 |
| files[].name | :126 → :95 | No | **w3 "File name", S4** (new; J10) [decision D-S3: file names can embed numbers] | — | *on* "Matches file name" / *off* "File name: <name>" |
| file **contents** (PDF text, image text) | not in state (encrypted blobs, `wrappedKey` :102) | No | **Not indexable** | **Yes**: needs decryption of every file plus text extraction/OCR and a stored derived index (new data, new security model) | — |
| files[] kind, sizeKb, pages, mime, sizeBytes, sha256, wrappedKey | :96-102 | No | Never (technical) | — | — |
| tags | :128 | w5 "Tag" snippet (`:74-76`) | Same | — | Snippet (N) |
| set | :130 | w5 "Set" snippet (`:85`) | Same | — | Snippet (N) |
| favorite, updatedAt, id | :132, 127 | No | Not indexed | — | — |
| links | :133 | Related w1 | Same | — | Related to |

### 6.5 Vehicle papers (`VehicleDocument`, `:144-151`, inside `Vehicle.documents` :202) · **new result kind** · href `/vehicle?id=<vehicle>&paper=<paper>` (IA §5.2)
Today paper titles only make the *vehicle* match (`vault-search.ts:106`). Redesign: each paper is its own row in **Documents**; the vehicle row stops indexing paper titles.
| Field | Stored | Today | Redesign | Future BL | Shown |
|---|---|---|---|---|---|
| title | :147 | On vehicle, w3 "Vehicle document" (`:106`) | **Title w10** of the paper row | — | Title |
| kind | :146 | No | **w6**, label from `documentKinds[kind].label` (`lib/vehicles.ts:112-119` [V]) | — | Subtitle "<vehicle name> · <kind label>" |
| owning vehicle title, registrationNumber | :157-159, :164 | — | **w5 "Vehicle"** (title) and **w4 `c` "Vehicle"** (reg. no.), so "swift insurance" matches | — | Subtitle (N) |
| file.name | :148 → :95 | No | w3 "File name", S4 (as 6.4) | — | as 6.4 |
| addedOn, expiresOn | :149-150 | No | Not indexed (dates) | Vehicle reminders deferred (G1 #8) | Expiry status |
| file contents | — | No | Not indexable | as 6.4 | — |

### 6.6 Vehicles (`Vehicle`, `:153-205`) · href `/vehicle?id=`
| Field | Stored | Today | Redesign | Future BL | Shown |
|---|---|---|---|---|---|
| nickname (or make + model) | :157 | Title (`relations.ts:282-283`) | Title w10 | — | Title |
| registrationNumber | :164 | w8 `c` (`:97`) + subtitle | Same | — | Subtitle (N) |
| make, model, variant | :158-160 | w6 "Model" snippet (`:98`) | Same | — | Snippet |
| fuel, colour | :162-163 | w2 snippet (`:99-100`) | Same | — | Snippet |
| type, tone, year, specs | :155-156, 161, 165 | No | Not indexed [decision: year collides with last-four searches; specs low value] | — | — |
| registration.chassisNumber / engineNumber | :170-171 | w3 private `c` (`:103-104`) | Same, S2 | — | *on* "Matches chassis number" / *off* "Chassis number: <full>" |
| registration.rto, vehicleClass | :167, 172 | No | **w2 "RTO"**, **w1 "Vehicle class"** snippet (new) | — | Snippet |
| registration dates | :168-169 | No | Not indexed (dates) | — | Renewal status |
| ownership.owner | :175 | w3 snippet (`:105`) | Same | — | Snippet |
| ownership.dealer / financer | :178-179 | No | **w2 "Dealer" / "Financer"** snippet (new) | — | Snippet |
| ownership.serial, purchasedOn | :176-177 | No | Not indexed | — | — |
| insurance.provider | :182 | w4 "Insurer" (`:101`) | Same | — | Snippet |
| insurance.policyNumber | :183 | w3 private `c` (`:102`) | Same, S2 | — | *on* "Matches policy number" / *off* full |
| insurance.plan | :184 | No | **w2 "Plan"** snippet (new) | — | Snippet |
| insurance.idv, premium | :185-186 | No | **Never (S3)** (money stored as text) | — | Never |
| insurance.ncb, validTill | :187-188 | No | Not indexed | — | — |
| puc.certificateNumber | :191 | No | **w3 `c` "PUC certificate number", S2** (new) | — | *on* label only / *off* full |
| puc.centre | :192 | No | **w1 "PUC centre"** snippet (new) | — | Snippet |
| service.workshop | :199 | No | **w2 "Workshop"** snippet (new) | — | Snippet |
| service.odometerKm, dates | :196-198 | No | Not indexed | — | — |
| documents[] | :202 | Titles w3 (`:106`) | **Moved** to paper rows (6.5) | — | — |
| customFields, links | :201, 204 | as 6.1 | as 6.1 | — | as 6.1 |

### 6.7 Emails & phones (`Contact`, `:394-403`) · href `/emails-mobile?id=`
| Field | Stored | Today | Redesign | Future BL | Shown |
|---|---|---|---|---|---|
| value | :397 | Title + w8, `c` for phones (`:164`; `relations.ts:316`) | Same | — | Title, **never masked** (G1 #4) |
| label | :398 | w5 + subtitle (`:162`) | Same | — | Subtitle |
| kind | :396 | w1 "mobile phone" / "email" (`:163`) | Same | — | — |
| note | :400 | w2 snippet (`:165`) | Same | — | Snippet (N) |
| primary | :399 | No | Not indexed; "Primary" in the subtitle | — | Status |
| addedOn, id, links | :401-402 | Related only | Same | — | Related to |

### 6.8 Notes (`NoteItem`, `:354-370`) · href `/notes?id=`
| Field | Stored | Today | Redesign | Future BL | Shown |
|---|---|---|---|---|---|
| title | :357 | Title (`relations.ts:322`) | Title w10 | — | Title (always visible, G1 #5) |
| type | :356 | Subtitle "Note" / site | Same | — | Subtitle |
| content | :358 | w2 snippet private (`:175`) | Same, S4 per G1 #5 | Private-note flag would be a data change (R-PRIV P-3 (c)) | *on* **"Matches note text"** / *off* "Note: …snippet…" |
| checklist[].text | :367, :352 | w2 snippet private (`:176`) | Same | — | *on* "Matches note text" / *off* "Checklist: <item>" |
| url, siteName | :359-360 | w3 / w4 snippet (`:171-172`) | Same | — | Snippet (N) |
| tags | :361 | w5 "Tag" (`:174`) | Same | — | Snippet |
| category | :368 | w3 snippet (`:173`) | Same | — | Snippet |
| archived | :365 | No (archived notes match) | Not indexed; ranks as inactive (5.2); subtitle prefixed "Archived" | — | Status |
| pinned, favorite, createdAt, updatedAt | :362-366 | No | Not indexed (Pins live on Home) | — | — |
| links | :369 | Related w1 | Same | — | Related to |

### 6.9 Dates and Bills (`Reminder`, `:374-390`) · **new** · href `reminderHref(id)` = `/notes/dates?id=` (`lib/important-dates.ts:67-69` [V]; a bill renders in Money context, IA §5.3)
Kind is derived, not stored: **bill** if `bill` is present, **birthday** if `birthday` is present, else **date** (`lib/important-dates.ts:44-45` [V]).
| Field | Stored | Today | Redesign | Future BL | Shown |
|---|---|---|---|---|---|
| title | :376 | No | **Title w10** | — | Title |
| derived kind | :378, :384 | No | **w1** "bill" / "birthday" / "date" | — | Subtitle marker |
| note | :380 | No | **w2 "Note", S4** [decision: bill notes often hold account or consumer numbers] | — | *on* "Matches note" / *off* snippet |
| urls | :382 | No | **w3 "Link"**, host via `domainOf` (`lib/notes.ts:45` [V]) | — | Snippet (N) |
| files[].name | :381 | No | **w3 "File name", S4** | — | as 6.4 |
| date, birthday, time, repeat, alertDays, notify | :377-379, 383, 385-386 | No | Not indexed (dates) [decision D-S4; the Dates view filter keeps its own date matching, `important-dates.ts:123-128`] | — | Subtitle "when · repeats" via `reminderWhen` |
| bill.amount | :384 | No | **Never (S3)** | — | **Not shown** on search rows (§7.1) |
| completedAt | :387 | No | Not indexed; completed = inactive (5.2), subtitle "Done" / "Paid" | — | Status |
| files contents | — | No | Not indexable | as 6.4 | — |

### 6.10 My details (personal facts) · **new** · source `buildPersonalDetails` via `usePersonalDetails()` (`lib/personal/details.ts:211-288`, provider `lib/vault-store.tsx:304` [V])
Facts are derived from `Profile` (`types.ts:20-30`), contacts and owner-matched documents. One result row per `PersonalFact` (`details.ts:40-47`).
| Field | Stored | Today | Redesign | Future BL | Shown |
|---|---|---|---|---|---|
| fact label (`factMeta[key].label`, e.g. "PAN", "blood group") | derived, `details.ts:59-145` | No | **Title w10** (sentence case) | — | Title |
| aliases ("dob", "aadhar", "my pan", "blood type"…) | `details.ts:59-145`, module-private | No | Matched only through exported `matchFactKey(query)` (`details.ts:172-180`): if the **whole** query maps to the fact's key, the fact matches with score **30** | Token-level alias matching would need the alias list exported from `lib/personal` (a `lib/` change) | — |
| value | derived | No | **Not indexed** (values are found through their source records) | — | Per class (below) |
| source | derived text | No | Not indexed | `PersonalFact` carries no source-document id (`details.ts:40-47`): opening the exact source needs a `lib/personal` change; search opens `/me` | Subtitle (N) |
| Profile.vaultId, memberSince | :28-29 | No | Not indexed (account metadata, Settings) | — | — |

Fact value display [A pending `ux/privacy-security.md`]: **S2** aadhaar, pan, passport, drivingLicence, voterId → *on* `•••• 1234` / *off* full. **S4** dateOfBirth, gender,
bloodGroup, fatherName, placeOfBirth, address → *on* `••••` / *off* value. **N** fullName, email, phone, altPhone (G1 #4), city, country, nationality, passport and licence
dates and place of issue → shown. Do **not** use `factPreview` for display: it masks phone numbers (`details.ts:322`), contrary to G1 #4 (§15 C-9).

### 6.11 Wallets & investments (`Holding`, `:342-348`) · **new** · href `/money?id=` (IA §5.2)
| Field | Stored | Today | Redesign | Future BL | Shown |
|---|---|---|---|---|---|
| name | :345 | No | **Title w10** | — | Title |
| kind | :344 | No | **w6**, label `addKinds[kind].label` ("Wallet", "Cash", "Mutual fund", "Stock", `lib/money.ts:65-72` [V]) | — | Subtitle |
| amount, invested, balanceHistory | :346-347, 232 | No | **Never (S3)** | — | Never |
| balanceUpdatedOn, id | :231, 343 | No | Not indexed | — | — |

### 6.12 Shared links (`Share`, `:218-226`; `ShareLink`, `:105-113`) · **new** · href `/shared?id=`
| Field | Stored | Today | Redesign | Future BL | Shown |
|---|---|---|---|---|---|
| documentIds → document titles | :221 | No | **Title** = `shareHeading(documents).title` (`lib/shares.ts:37-44` [V]) w10; each shared document's title **w6 "Document"** | — | Title |
| link.recipient | :112 | No | **w5 "Shared with"**, display via `shareRecipient` (`shares.ts:46-48`) | — | Subtitle "recipient · expiry" |
| status | :223 | No | w1 ("active", "expired", "revoked") via `shareStatus` | — | Status; revoked/expired = inactive |
| link.url | :107 | No | **Never indexed or displayed** (bearer token) | — | Copied only by "Copy link" (active shares) |
| link dates, views, allowDownload, fileIds, endedAt, activity (device, location) | :108-111, 222, 224-225, 209-216 | No | Not indexed | — | — |

### 6.13 Not searchable at all
`Preferences` (`:411-414`), `ItemMeta` (accessed/updated times), sync state, session data, recovery key and share passwords (not in vault state; `NewShare.password`
is an input only, `lib/vault-store-core.ts:46-50` [V]). **Undecryptable records** (`useVaultSync().undecryptable`, `lib/vault-store.tsx:59, 330` [V]) are absent from
state and therefore unsearchable (§9.4).

## 7. Result rows

### 7.1 Anatomy
Every object result uses **its row anatomy from `interaction-rules.md` §3** (type mark, title, subtitle, status, inline actions, missing-value slots), with two
search-specific rules:
1. **Match line:** when the match came from outside title/subtitle, the subtitle line is replaced by the match line (§6 "Shown"). One line, truncated at the end, never
   wraps. Only the first such token produces it (today's `match ??=`, `vault-search.ts:257`).
2. **No amounts on search rows**, for any kind (extends the amount rule, interaction-rules §3 [R3]): bill rows show "when · Bill" (no amount), holdings show the kind.
   Amounts are viewed in Money and details [decision D-S5; deviation from the bill row's "amount (S3)" subtitle, §15 C-8].

Additional kinds not in interaction-rules §3: **vehicle paper** (title · "<vehicle> · <kind>" · expiry status · no inline action; the row opens the paper),
**holding** (title · kind · no inline action; opens in Money), **command** (icon · label · optional shortcut hint · single cell).

### 7.2 Display of numbers and personal values
All values in rows (subtitles, match lines, revealed values) render through the shared `SensitiveValue` family (R-PRIV §3.6) with the class shown in §6. The privacy
input is **the privacy mode in force on this device** (G2 #3, device-local, D-8, as specified by `ux/privacy-security.md`), **not** `preferences.maskByDefault`
directly as today (`command-search.tsx:74`). Toggling privacy while search is open re-renders match lines immediately and clears any reveal (R-PRIV §4).

## 8. Result actions

### 8.1 Open
Activating a row (phone: the row link; palette: the item cell; Enter in Editing mode: the Top match) navigates to the result's href (§6). The palette closes first;
focus moves to the opened detail's heading (interaction-rules §9). From a dirty form the navigation goes through O-DISCARD (navigation §2.4). If the record no longer
exists, the destination shows the list + toast "That <type> isn't in your vault anymore" (IA §5.3). Personal-fact rows open `/me`. Commands run (§8.5 below).

### 8.2 Inline actions on search rows
| Kind | Actions (left → right) | Value used (no reveal needed) |
|---|---|---|
| Password | **Username · Password**, then **Open site** when `url` exists | username; password; opens `url` in a new tab / external browser |
| Card | **Number · Expiry ‖ CVV** (CVV separated, interaction-rules §3) | full number; expiry; cvv |
| Bank account | **Account no. · IFSC · All details** | accountNumber; ifsc; the block defined for D-BANK (incl. UPI ID when present, G2 #9) |
| Document | **Show number · Copy number** | number (Show = per-value reveal, one at a time, re-mask per interaction-rules §6) |
| Contact | **Copy** | value |
| Note (type note) | none (opens) | — |
| Link note | **Copy link · Open link** | url |
| Vehicle | **Copy reg. no.** | registrationNumber |
| Vehicle paper, holding | none (opens) | — |
| Date / birthday | **Mark done** | — |
| Bill | **Mark paid** | — |
| Share (active only) | **Copy link** | link.url |
| Personal fact | **Copy** | `factText(fact)` (`details.ts:315-317`: dates formatted) |

Missing values keep their slot as focusable `aria-disabled` with the reason ("No CVV") per interaction-rules §3.

### 8.3 What each action writes (only existing writes)
| Action | Effect | Source of the existing path |
|---|---|---|
| Any copy or Open site/link on a record | `copyText(value, label)` (`lib/use-copy.ts:105-121`) with the honest clipboard wording of interaction-rules §6, then `actions.markAccessed(collection, id)` (throttled to once per 60 s per record, `vault-store-core.ts:295, 727-732` [V]). Vehicle papers mark the owning vehicle. Facts and commands mark nothing | `lib/vault-store.tsx:49, 290` |
| Password copy, Open site | additionally `actions.save("credentials", { ...current, lastUsedAt: nowIso() })`, identical to today | `components/passwords/passwords-view.tsx:136-139, 235, 242` [V] |
| Mark done / Mark paid (reminders) | exactly today's completion save `withCompleted(reminder, at, at)` + Undo toast | `components/important-dates/important-dates-view.tsx:118-130`; `lib/important-dates.ts:158` [V] |
Copy toasts name field and item ("Copied card number for HDFC Regalia"; facts: "Copied PAN from My details"). In the palette the toast is mirrored in the dialog's
own live region (navigation §2.4). Inline actions **never** close the palette (FP-23). Inline actions resolve the record from **current** state at activation; if it is
gone: toast "That <type> isn't in your vault anymore", nothing copied. Target resolution per interaction-rules §2.1 rule 4 (pointerdown row = pointerup row).
Note: `recentlyUsed` (`getRecentItems`, `lib/selectors.ts:169-197` [V]) only covers the 8 linkable collections, so copying from a bill, holding or share does not surface it in Recently used.

### 8.4 Copy shortcut ⌘⇧C / Ctrl+Shift+C (palette only; navigation §2.4)
Copies the active row's (Editing mode: the Top match's) **non-secret primary value**: login → username · card → number · bank account → account number · document →
number · contact → value · link note → URL · vehicle → registration number · personal fact → value · active share → link. Anything else (note, date, bill, holding,
paper, command): announce "Nothing to copy for <title>", no clipboard write. **Never** the password or CVV.

### 8.5 Commands
The command set is owned by navigation §2.2 (no destructive command ever). Matching uses §4 over the command label (w10) and its synonyms (w6). Proposed synonyms
[decision; extend freely, never add a command]: Update balances → "balance, update money, bulk"; Move money → "transfer"; Add <type> → "new, create, save"; Generate
password → "generator, random, strong"; Undo last change → "undo, revert"; Lock vault → "lock, sign out" [not sign out itself]; Turn privacy on/off → "privacy, hide,
mask, show numbers"; Export backup → "backup, download, export"; Theme → "dark, light, appearance, theme"; Go to <view> → the view name and its route word;
Go to <settings section> → section label (`components/settings/settings-sections.ts:7-14` [V]: Profile, Security, Privacy, Reminders, Appearance, Data & backup, Offline, About).
- Only the applicable variant is offered ("Turn privacy off" while on). "Undo last change" appears only when something is undoable. Unavailable commands (offline,
  server-dependent) stay focusable `aria-disabled` with the reason.
- Commands are **never** the Top match, never the default active row, and "Turn privacy off" is never auto-selected (navigation §2.2).
- Running a command closes the palette first, then opens its overlay or route (one overlay at a time, interaction-rules §1 rule 5).

## 9. States

### 9.1 Zero state (empty query)
Order per `screens.md` S-SEARCH: **Go to** (every Vault view in Vault order, My details, Money, Bills & dues; phone: two-column link grid; palette: rows) ·
**Recently used** (5, from `getRecentItems(state, meta, 5)` [V `selectors.ts:169`], full row anatomy with inline copy, **frozen** while visible, interaction-rules §2.1)
· **Suggested commands** (Add…, Update balances, Generate password). No pins, no query history.

### 9.2 Empty vault
All collections empty: "Your vault is empty" + Add commands + "Add sample data" (the existing sample-data action, `components/settings/sample-data-button.tsx` [V exists]).

### 9.3 No results
Heading "Nothing matches “q”" · hint "Check spelling, or try a name, bank, tag, last 4 digits or a word from a note" · when the query is all digits after removing
`[\s,.₹]`: "Amounts aren't searchable. Try the name" · **Add “q” as a note** (opens O-CAPTURE prefilled; palette closes first) · **Clear search**. With a chip pressed,
see 5.5. Matching commands still show (a query can match only commands; then the object area shows this state above the Commands group).

### 9.4 Undecryptable records
When `useVaultSync().undecryptable > 0`, the no-results state adds: "N items couldn't be read on this device and can't be searched" [decision: honest coverage].

### 9.5 Loading, locked, offline, error
- **Loading** (`phase === "loading"`): input accepted; skeleton rows of the real anatomy (`aria-hidden`, container `aria-busy`); the query runs when `ready`; the count
  is announced once (navigation §2.2).
- **Locked:** the gate replaces the shell; the palette ceases to exist; a non-sensitive `q` survives in the page URL (EP-LOCK); reveals reset.
- **Offline:** fully functional (local state). Server-dependent commands per 8.5.
- **Store error:** search shows the shell's error state; no partial index is presented as complete [A: shell owns it].
- **Sync change while open:** results recompute under the 300 ms / pointer rule; the active row is kept by key; if it disappeared, the active position moves to the row
  now at the same index (or the last row).

### 9.6 "Elsewhere in your vault" (inside Vault views)
Runs the same engine over every group except the current view's; shows up to **3** rows ranked by score across groups (5.2 tie-breakers), heading "Elsewhere in
your vault (N)" with N = all matches outside the view, then "Search everywhere for “q”" → `/search` with the query (rule 3.5). Same rows and inline actions as §8.

## 10. Desktop and tablet palette (O-SEARCH)

The structure and key table are **owned by navigation §2.4** (modal dialog "Search RomOS", combobox + `role="grid"` popup, Editing/Navigating modes, Esc, Tab, ⌘Enter,
⌘K, announcements, focus return, "Open" vs "Open site"). Additions and clarifications:
- **Layout:** top-centre, ≈ 640 px wide (screens.md), max height 70 dvh; rows top to bottom: input · type chips (Tab-reachable toggle buttons, outside the grid) ·
  grid · footer (key hints with ⌘ on Apple, Ctrl elsewhere; "See all results"; Close). Footer notes that Ctrl+K replaces the browser shortcut while RomOS has focus.
- **Grid rows:** group heading rows (one non-interactive cell, skipped by ↑/↓); object rows (item cell + one cell per inline action, §8.2; disabled slots are cells
  with `aria-disabled`); "Show all N <heading>" rows (one cell; Enter presses that group's chip and moves the active cell to the first row of the filtered list);
  command rows (one cell).
- **↓ from Editing** activates the Top match's item cell (or the first object row). ↑ on the first row returns to Editing. ↓ on the last row stays (no wrap;
  today's cmdk `loop` is dropped, `command-search.tsx:109`).
- **Pointer:** hover styles only; it never moves the active cell (no announcement churn). Click = activate that cell.
- **Reveal in the grid:** "Show number" toggles in place; reveals obey interaction-rules §6 and are all cleared when the palette closes.
- **Announcements** (dialog-internal polite live region): count 500 ms after typing stops ("7 results: 1 top match, 2 passwords, 3 cards, 1 command"); active cell
  ("HDFC NetBanking, password, button, 2 of 3"); copy confirmations.
- **Implementation note [A]:** cmdk ^1.1.1 (`package.json:25` [V]) implements a listbox, not a grid combobox; the implementer either builds the grid on the existing
  `components/ui/command` primitives' styling or replaces cmdk usage in the palette. No new dependency without owner approval.

## 11. Phone page (S-SEARCH, < 768)

- **Chrome (≤ 3 rows):** top bar (title "Search", privacy switch, sync, avatar) · input row (search icon, input, **Clear search** 44 × 44 visible when non-empty;
  clearing keeps focus and keyboard) · type chips row (horizontal scroll, only with results).
- **Focus:** entering via the Search tab with an empty query focuses the input (the one allowed phone autofocus, navigation §2.1). When the tab restores an existing query,
  results show and the keyboard stays down [decision D-S6: the user returns to act on results]. Re-tapping the active tab clears the query and type, scrolls to top
  and focuses the input (navigation §1 "root" rule).
- **Keyboard key "Search"/Enter:** closes the keyboard; opens nothing.
- **Scrolling** the results (first `touchmove` beyond 10 px) blurs the input so the keyboard closes.
- **Results** are ordinary page content: `h2` per group, list items with a row link + sibling buttons (interaction-rules §2, §3); "Show all N <type>" is a button
  that presses the chip, scrolls to top and moves focus to the group heading.
- **Status:** a polite live region announces "7 results" / "No results" 500 ms after typing stops.
- **Back (Android)**: first press closes the keyboard; the next leaves Search to the previous screen; the query is kept for the next visit (navigation §2.5, §6 item 9).
- **Opening a result** pushes the detail (`?id=`); Back returns to `/search` with query, chip and scroll position restored.
- **Layout:** designed at 375, works at 320: action strips use a second line and wrap to a third at 200 % text (interaction-rules §3); touch targets ≥ 44 px, ≥ 8 px apart.

## 12. Sensitive-field rules (summary of this spec)

| Rule | Detail |
|---|---|
| Never indexed | S1: `Credential.password`, `CreditCard.cvv`, `DebitCard.cvv`. S3: every amount (§6.2, 6.3, 6.6 idv/premium, 6.9 bill.amount, 6.11). Share `link.url` |
| Matched but never echoed (X) | custom-field values, credential notes, credit-card notes: always "Matches <label>" |
| S2 identifiers | Full numbers are matched (new for cards and accounts). Rows always show the masked form `•••• 4821`; the match line shows "Matches <label>" with privacy on, the formatted value with privacy off. Probing digits reveals nothing new: the same device can reveal the value with one tap |
| S4 | Note text, checklist, document values, file names, nominee, reminder notes, fact values: "Matches <label>" with privacy on; snippet or value with privacy off |
| N | Shown in both modes (names, banks, tags, hosts, usernames, emails, phones) |
| Privacy source | Device privacy mode (G2 #3), not the synced flag (§7.2) |
| Persistence | No query history. `q` in the URL only when not sensitive-looking (§3.5). `<title>` never contains the query. Nothing about queries is stored or logged |
| Copy | Never requires reveal; honest clipboard wording (interaction-rules §6) |

## 13. Implementation outline (UI layer only)

- `components/layout/vault-search.ts` (orchestrator-owned shared file; assignment by the orchestrator): extend `fieldsFor` per §6; add the new result kinds (vehicle
  papers, reminders split into dates/bills, holdings, shares, facts) with a search-local kind union (no change to `LinkableCollection`, `lib/types.ts:52-60`); precompute
  per-state documents (§3.4); return `{ top?: SearchResult; groups: { id, heading, total, results }[] }` with groups in §5.3 order and **no slicing**; add a
  `privacyClass` per field instead of today's `private`/`snippet` pair so §6 "Shown" is computed in one place; keep `normalizeSearch`, `searchTokens`, `compactText`.
- Commands: matched in the UI module with the same tokens and §4 rule.
- UI tests to update (they assert markup/engine, not domain logic): `tests/dashboard/vault-search.test.ts` — `:109-113` (full card/account numbers now match, and are
  not echoed with privacy on), `:70-73` ("Matches note" → "Matches note text"), `:115-120` (group order is fixed; Top match), `:122-126` (cap moves to the UI; engine
  returns totals). Add tests for each new kind, S1/S3 exclusion, X-fields never echoed, sensitive-looking query rule and fact alias matching.

## 14. Acceptance checks

1. Every row of §6 behaves as specified for privacy on and off (matrix per R-PRIV §4), including: a full card number finds the card and the match line says
   "Matches card number" with privacy on; a password, a CVV and any amount find nothing.
2. "rc-front", "electricity", "mutual fund", "blood group", "dob", "swift insurance" each return the expected kind (J10).
3. Group order is fixed; Top match appears only across ≥ 2 groups; Enter opens it; commands are never active by default.
4. Inline copy from search writes only `markAccessed` (+ `lastUsedAt` for passwords) and names field and item; the palette stays open.
5. Palette meets the navigation §2.4 key table with a screen reader (grid announced, live region inside the dialog); phone page passes the Back sequence.
6. A sensitive-looking query never appears in the URL, history or `<title>`.
7. 320 / 375 / 768 / 1024 / 1280 layouts, 200 % text, both themes, reduced motion.

## 15. Contradictions and open questions (reported, not edited)

| # | Where | Conflict | This spec follows |
|---|---|---|---|
| C-1 | `ux/flows.md` E1 phone step 1 | "Or tap the search field at the top of S-HOME" vs navigation §2.1 / screens S-HOME "Home has no search field" | navigation |
| C-2 | flows E1 phone step 2 | Zero state "Pinned (≤4) · Recently used (≤8)" vs navigation §2.2 "Recently used (5)… Pins are not repeated" | navigation |
| C-3 | flows E1 phone step 5 | Back "first press clears the query, the second returns to Home" vs navigation §2.5 / §6 item 9 (closes keyboard, then leaves; query kept) | navigation |
| C-4 | flows E1 desktop step 3 | "⌘C copies the primary value (password…)" vs navigation §2.4 / interaction-rules §9 (⌘⇧C, non-secret only, ⌘C unchanged) | navigation |
| C-5 | flows E1 edge paths | Empty vault "Not specified" and the "hint doesn't say" amounts aren't searchable: stale after FP-22 was resolved (flows §5.1) | navigation §2.2 |
| C-6 | navigation §2.3 Card row | Lists "holder" for cards; `DebitCard` has no holder (`types.ts:267-281`) | credit only |
| C-7 | IA §5.2 `type` values | No value for My details; navigation §2.3 indexes facts | facts only with no chip; needs an IA value (e.g. `me`) |
| C-8 | interaction-rules §3 bill row | Subtitle includes amount (S3); this spec shows no amounts in search (D-S5) | owner/orchestrator to confirm |
| C-9 | `lib/personal/details.ts:322` vs G1 #4 | `factPreview` masks phone numbers; G1 says phones are never masked | G1 #4 (helper not used) |
| C-10 | R-PRIV §3.1 and interaction-rules §6 privacy row | "backed by `maskByDefault`" / "owner question FP-5" vs G2 #3 (per device) | G2 #3 (S2 is propagating) |
| C-11 | navigation §2.2 grouping vs today's code | "Vault order" groups vs code's best-score group order (`vault-search.ts:287`) | navigation + Top match (D-S1) |
| C-12 | navigation §2.2/§2.4, IA `q`, flows EP-LOCK | `q` always in the URL vs no-history rule; full numbers can land in browser history | §3.5 heuristic; **Q-S1** below |
| C-13 | `vault-search.test.ts:109-113` | Test asserts full card/account numbers do **not** match; navigation §2.2 requires they do | navigation (test updated, §13) |

**Owner questions:** **Q-S1** Keep `q` out of the URL only for sensitive-looking queries (this spec), or never write `q` at all (stronger privacy; loses query survival
across lock and reload)? **Q-S2** Confirm no amounts on search rows, including bills (D-S5). **Q-S3** Add a `type` value for My details (IA, orchestrator).

**Decisions made here:** D-S1 Top match · D-S2 tie-breakers (active, recency) · D-S3 file names treated as S4 · D-S4 dates not indexed · D-S5 no amounts on search rows
· D-S6 no autofocus on tab restore with a query · plus §3.5 URL rule, X class, new non-sensitive fields (MICR, SWIFT, branch address, RTO, dealer, financer, plan,
workshop, PUC centre), debit-card account nickname, vehicle papers as rows.

## 16. Verified vs assumed

**Verified [V]:** every `lib/types.ts` field and line in §6; today's engine behaviour and lines (§1); `describeItem` titles/subtitles (`lib/relations.ts:273-325`) and
`hrefForItem` (`:348-350`); collections in state (`lib/vault-store-core.ts:27-44`); `markAccessed` throttle (`:295, 727-732`); `useVaultSync().undecryptable`;
`PersonalFact` shape, aliases, `matchFactKey`, `factPreview` masking phones (`lib/personal/details.ts`); reminder kind rule and href (`lib/important-dates.ts:44-45, 67-69`);
reminder completion path (`important-dates-view.tsx:118-130`); password `lastUsedAt` save on copy/open (`passwords-view.tsx:136-139`); `documentKinds`, `addKinds`,
`shareHeading`, `shareRecipient`, `domainOf` exports; cmdk/sonner/vaul present in `package.json`; existing tests.
**Assumed [A]:** sensitivity of MICR/SWIFT (N), document holder (N) and the fact class split (pending `ux/privacy-security.md`); store-error rendering owned by the shell;
the cmdk grid gap and its remedy; performance adequate for a personal vault (low thousands of records) with per-state precomputation (not measured); the `D-BANK`
"All details" block content (owned by screens.md).
