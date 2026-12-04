# Rationale: decisions, trade-offs, risks, open questions

Phase: P2 Define · WP4 · Author: Senior UX Architect · Date: 2026-12-04 · **Revised 2026-12-04 (brief 02b; G2 propagation, brief 04 S2; see § Revision logs at the end)**
Companion to `ia-concepts.md`, `information-architecture.md`, `navigation.md`, `screens.md`, `interaction-rules.md`, `wireframes.md`, `privacy-security.md` and `responsive-behavior.md`.

## 1. Key decisions

| # | Decision | Why | Evidence |
|---|---|---|---|
| K1 | **Four destinations: Home · Vault · Money · Search.** Settings behind the avatar | ≤5 peer destinations, no More menu. Each destination is a job, not a collection | Material/HIG tab-bar guidance, NN/g hidden-nav study (patterns §1); concept scoring |
| K2 | **One Vault library with type views that share one specification (closed list of per-type extensions), one detail template** | One "find → open → act" model. Chosen for the **secondary criteria** (learnability, coverage, scalability, Android fit, build risk), **not** retrieval speed: on E1–E3 A, B and C are within the precision of the estimates (revised scoring and the critic's blind scores, `ia-concepts.md`) | Secondary criteria 28 vs 21/20; OOUX; theme 5 (two open-item models) |
| K3 | **Money is a hub and the single home for amounts and bills**: bank accounts, credit cards, every bill and due, holdings | The only domain whose job cuts across 5 collections. E4 3.78 as a filter vs 4.80 as a hub (from per-account scanning and discoverability; the tap path to bulk update is the same 1 tap). Justified only with the amount rule and one bill list (critique 4.6) | Revised scoring; YNAB reconcile pattern; G1 #9 |
| K4 | **Search: own tab on phone, palette on desktop, scope all, inline copy in results, commands, no history** | E1 is the owner's #1. Results that copy remove the need to open items | HIG search, NN/g scoped search, 1Password Quick Access (patterns §3) |
| K5 | **Inline copy on every row, everywhere: never hover-only, never behind ⋯** | Owner: nothing between the user and copy. J1 = 1 tap from Home for pinned/recent items | Bitwarden list copy; A-U4, C-U11 |
| K6 | **Cards and bank accounts use a two-line action strip** (Number · Expiry ‖ CVV, CVV separated / Account no. · IFSC · All details), word labels everywhere | J2 needs three values at checkout. Detail views were in the way. Separation and labels cut wrong-field copies (E3 error-risk analysis) | J2 friction; TT-01, TT-02 |
| K7 | **All carousels replaced by lists** | Random-access retrieval. No swipe-only browsing | C-U7; owner "no swipe-only" |
| K8 | **Existing collection URLs kept as Vault views (aliases, not redirects)** | Protected code generates them (`hrefForItem`, notifications). Offline shell warming comes from `allNavItems`. No `lib/` change | `lib/relations.ts:72-88,348`; `lib/reminders/plan.ts:83`; `lib/important-dates.ts:9`; `lib/ota/shell-urls.ts` |
| K9 | **Home = quick access + attention + one money line.** No KPIs, no launcher | Retrieval before management. The old Home repeated the menu | C-U29, C-U1; owner priorities |
| K10 | **Attention is display-only and shows non-empty groups only**, ordered by money risk → expiry → dates → security | One place for J4 that never promises reminders | Watchtower, NN/g alert fatigue; G1 #8; B4 fix via `getExpiringItems` |
| K11 | **Vehicle papers presented in Documents; card bills presented with bills** | G1 #9. Users think "my insurance paper", not "a vehicle sub-record" | B-P6, C-U6 |
| K12 | **My details** (`/me`) as a **read-only view** of personal facts whose rows open their source (profile form, document, contact); account metadata in Settings | J3 "my address / DOB / PAN" was spread over Settings, Contacts and Documents. Built from existing `buildPersonalDetails` (read-only) | PR-07/08; A-U20/21 |
| K13 | **Phone detail = full-screen page; edit replaces detail; never sheet-on-sheet** | Long details, deep links, Android Back | Android list-detail; HIG/NN/g sheet limits |
| K14 | **Single "Mark paid" verb** with state-dependent behaviour that performs only existing saves | Three verbs today (C-U4). The README explicitly allows this composition | README UI-composition example; CRD-10/11/12 |
| K15 | **Undo follows the store (ruling D-10):** persistent undo + "Undo last change" for changes without file/share cleanup; the real 10 s deadline, bound to the store's timer, for deletes with files or live links; lock commits. **T3** = counts + backup + password + typed phrase, a page, only in Settings | R-DEST binding; B6, B17; WCAG 2.2.1 (UN-01) | `lib/vault-store-core.ts:294, 600-612, 706-713, 867-885` |
| K19 | **The amount rule: amounts in Money and the detail, details copied in the Vault** | One rule users can learn; removes the old Money/Bank/Credit duplication of balances | Critique R3; a11y usability risk 3 |
| K20 | **Copy safety: lists never move under a finger or focus** (frozen order, tap resolved at pointer-down, re-rank after 300 ms idle) | E3 carries the most weight and the most error risk | Critique R5; TT-06; FP-7, FP-8 |
| K16 | **Copy calls `markAccessed`** (meta-only write) so "recently used" reflects real use, not just opening | Quick access quality without new data. `markAccessed` is an existing action whose meaning ("accessed") is unchanged | SHELL-51 |
| K17 | **Document "Remind me" relabelled "Show as expiring … before"** | The stored `reminderDays` really does drive the in-app expiry window (`getExpiringItems` uses it). The label stays honest without dropping the function | `lib/selectors.ts:96-114`; B2, G1 #8 |
| K18 | **Notify controls for reminders are shown only where they work (Android)** | No silent no-ops on web/PWA | B3 |
| K21 | **Privacy mode is per device** (device-local UI preference, on by default; synced `maskByDefault` untouched) | Turning privacy off at the desk must not unmask the phone in public | Owner G2 #3; ruling D-8; every reader is in `components/` (`privacy-security.md` §2.2) |
| K22 | **Back never leaves the app except at Home** (double press) and the lock screen; Search is pushed so Back returns to where it was opened | Predictable Back; no unexpected exits | Owner G2 #8; `lib/native/back-navigation.ts` verified (`navigation.md` §6.0) |

## 2. Alternatives rejected

| Alternative | Rejected because |
|---|---|
| Concept A as the structure (tab-less omnibox) | Browsing and management become second-class. Weak discoverability of Money, Shared and Vehicles. Odd Android Back on a single surface. Its *behaviour* was kept (K4) |
| Concept B as the structure (Access / Money / Papers hubs) | Splits objects by facet (two homes for an account or a passport). Abstract hub names. Poor scalability. Its Money hub was kept (K3) |
| Pure Concept C (Money as a filter) | E4 and J6 lose a home (E4 3.41 vs 4.80) |
| Five tabs including "Notes" or "Cards" | Brings back collection destinations. Notes are reachable in 2 taps (Vault filter) or 1 for capture. Cards are covered by quick access, search and the Vault |
| A floating "+" over lists (first pass) | Covered the copy column on every list (TT-03, critique 4.3). Replaced by Home's left-aligned Add and the Vault top-bar Add |
| Keeping bills in both Money and Vault (first pass) | Reproduced the old "bills in three places" problem (critique 4.1). Money is the single bill list |
| A Home search field plus the Search tab (first pass) | Two of four tabs opened on near-identical content and three look-alike inputs (critique 4.4). Kept as P5 hypothesis H-1 only |
| A "+" tab in the tab bar | Tab bars are for navigation (HIG). Home's Add and the Vault top-bar Add are the capture actions |
| Bottom sheets for item detail on phone | Long details, stacking (detail → edit → confirm), no clean Back or deep link |
| Server redirects from legacy routes to new paths | Offline and notification behaviour of a redirect inside the warmed PWA shell is unverified. Aliases cost nothing and change no `lib/` code |
| A facet sidebar inside the Vault on desktop | Would read as the old 13-item sidebar. Chips plus "All types" do the same job |
| Hold-to-confirm or countdown for T3 | R-DEST already chose typed phrase + password (accessibility, keyboard equivalent) |
| Per-field pinning ("Pin password to Home") | Needs data the contract lacks (FI-1) |
| Showing a security score tile | A number without a direct action (J13). The score is now a caption on the Security attention group |

## 3. Trade-offs accepted

1. **Bank accounts and credit cards appear in two places** (Vault for details, Money for amounts). Both open the same detail, whose header names its context. The amount rule keeps the split teachable. The payoff is E4 and J6.
2. **Taller rows** for cards and bank accounts (action strip), so fewer fit on screen. Accepted: few such items, and checkout and payment speed matter more.
3. **Notes are one level deeper** than a dedicated tab (Vault → Notes). Capture stays 1 tap (Home's Add). Pinned notes appear on Home.
4. **Privacy-on notes need "Show note"** in the detail every time (G1 #5). This adds friction to a frequent job (J14), by owner decision.
5. **No query history in search.** Slightly slower repeat searches, in exchange for privacy. Recently used items cover most repeats.
6. **Lock is 2 taps on phone** (account menu) and 1 click on desktop. The phone top bar stays at three controls (fixes C-U30).
7. **"No change" in Update all writes nothing** (verified: no existing save refreshes `balanceUpdatedOn` without a value change, `lib/balances.ts:21-36,70-72`), so the age is labelled "Last changed" and a checked row says "Checked · no change" for the session only (FI-4).
8. **Vault paths cost one more tap when the Vault last showed another type** (remembered state). Accepted: search and Quick access cover the very frequent jobs.
9. **Undo for deletes with files or live links still has a 10 s deadline** (store behaviour, not changeable in the UI layer). The toast states it honestly; a longer window is FI-9.

## 4. Risks

| Risk | Mitigation |
|---|---|
| Ten Vault type chips are read as the old 13 destinations in disguise | One S-VAULT specification with a closed list of extensions; ≤ 3 chrome rows; zero-count chips off the phone row; not in primary navigation; capped "All" overview. P5 test |
| Search index extension makes `vault-search.ts` larger and slower | Index only the listed fields; amounts and S1 never indexed; profile at P5 with sample data scaled up |
| `lib/nav.ts` restructure breaks `collectionMeta` (throws on a missing href) or offline warming | Keep every legacy href in `allNavItems`; add the new routes; orchestrator owns the change (D-2) |
| Honest clipboard toast can't be implemented without touching `lib/use-copy.ts` | Orchestrator ruling needed (D-1) |
| Users miss the Money hub's role | Home money line + Update balances; Needs-you bill rows and "Show all" go to Money; the Cards view's "Next bill" section header links to Money › Bills & dues |
| Removing Home's search field slows E1 for users who start on Home | **P5 hypothesis H-1:** timed E1 tasks with and without a Home search field (and with an omnibox at the bottom of Home, critique alternative b); keep the variant that wins |
| Tap-count estimates are optimistic | Validate in the P5 prototype with timed tasks for E1–E5, with remembered and not-remembered Vault states |
| Scores are self-assessed by the proposer | WP5 critic re-scored blind; both scorings are shown side by side (`ia-concepts.md`). The lead is ≈ 0.10–0.15, so P5 timed tasks decide |

## 5. Proposed removals and merges (owner approval required)

No function is dropped silently. Each item below changes or removes an **entry point or a control**. Where the function itself survives, the table says where.
| # | Catalogue IDs | Change | Function preserved? | Reason |
|---|---|---|---|---|
| RM-1 | SHELL-02, SHELL-03 | Old 5-item tab bar and navigation sheet **replaced** by the 4-item tab bar. Nav sheet removed | Yes. Every item is reachable via Vault, Money or the avatar. "Install app" moves to Settings › Offline + login | No More menu (owner) |
| RM-2 | SHELL-18 | Theme toggle **removed from the top bar** | Yes: Settings › Appearance + palette command | C-U30 (crowded phone top bar) |
| RM-3 | HOME-03 | "Balance %" KPI **removed** | Replaced by the masked "Net after card dues" amount | C-U1 (unexplained, unmasked %) |
| RM-4 | HOME-06, MON-02, BANK-01 ("Show/Hide balances") | Per-page amount eyes **removed** | Global privacy mode + per-value reveal | R-PRIV §3.1 (binding) |
| RM-5 | HOME-10 | Category launcher **removed** | Vault type chips | C-U29 (duplicates navigation) |
| RM-6 | HOME-01, HOME-02, HOME-04, HOME-05, HOME-08, HOME-09, HOME-12 | KPI strip, bills card, **card-bill grid and bill card**, recent-activity feed and layout **merged** into Quick access + Needs you | Mostly. Counts → Needs-you groups; score → Security caption; card bills → Needs-you rows (overdue and ≤ 7 days) with the **full list, incl. later bills, "Check autopay" and "Previous bill not paid", in Money › Bills & dues**. **Lost, disclosed:** the "recently added/updated" feed. "Recently used" (`accessedAt`) replaces it, so items added or edited on another device, or added without being opened, don't surface on Home; partial substitute: the existing "Recently updated" sort in Documents and Notes | One attention list (J4); critique R8, G-5, G-16 |
| RM-7 | DEB-01, NOTE-01 | Credit/Debit switch and Notes/Bills & dates tabs **replaced** by Vault chips (Cards kind chips; Notes and Dates as separate types; bills move to Money › Bills & dues) | Yes | One navigation model |
| RM-8 | BANK-02, DEB-03, CRD-02, VEH-04 (+ their carousel keyboard ←/→/Home/End, drag, fling) | Carousels **removed** | Lists with keyboard row navigation. Card face kept in the detail header | C-U7; no swipe-only |
| RM-9 | VEH-05 | Inline vehicle detail **replaced** by the standard detail template | Yes | One detail model (B-P12) |
| RM-10 | ST-17 (Security entry) | Duplicate Delete account entry **removed** | Kept once: Settings › Data & backup › Danger zone | R-DEST "one place" |
| RM-11 | SH-02 | "Choose documents" (sends the user to Documents) **replaced** by an in-place document picker on Shared links | Yes, improved | A-U12 dead end |
| RM-12 | CRD-11 | Standalone "Clear amount owed" button **merged** into O-MARK-PAID ("Also set amount owed to ₹0") and the inline Owed edit | Yes | One verb for "I paid" (C-U4) |
| RM-13 | REM-13, REM-15 on web/PWA | Notify switch **hidden** where it can't work. Replaced by "Notifications work in the Android app" | Unchanged on Android | B3 (silent no-op) |
| RM-14 | PW-07 | Same-site accordion **replaced** by an expanded section label | Grouping is kept | A-U3 |
| RM-15 | SHELL-08 (FAB on Money, Bank, Cards… pages) | The floating FAB is **replaced**: Home has a labelled Add (left-aligned, never over a copy column); Vault type views have a top-bar "Add <type>" that opens that type's form; Money uses its header and section Adds | Yes (context-aware add kept) | Covered copy buttons (critique R4, TT-03) |
| RM-16 | ST-09 trigger | "Stay unlocked?" confirm moves from choosing "Never" to the Stay-unlocked switch, with neutral styling | Yes | B7 |
| RM-17 | LK-02 (autofocus) | **Withdrawn (owner G2 #1):** autofocus kept on the lock screen only | Unlock unchanged | A-U23 vs FP-20 / critique 4.10 |
| RM-18 | MON-07 | Money row ⋯ menu **replaced** by row → detail (Edit, Delete) plus a trailing **Update** button for the amount | Yes, in the detail | No row overflow menus; separates "edit amount" from "open" (TT-05, G-8) |
| RM-19 | SHELL-31 | Overlay model **replaced**: phone detail = full-screen page, forms = pages/panes, one overlay at a time, T3 a page | Yes | K13; G-9 |
| RM-20 | PW-15, CT-11, DOC-20, NOTE-20, REM-11, VEH-21, MON-10, BANK-14, DEB-12, CRD-15 | **Confirm dialogs removed** from these ten single-item deletes (R-DEST T1, G1-approved): delete is immediate with an undo toast naming cascades. **CT-11:** the pre-delete impact list moves to D-CONTACT's always-expanded "Used in" section (visible before deleting) and the toast. **DOC-20:** verified that share revocation is part of the delete's scheduled cleanup (`cleanupFor`, `vault-store-core.ts:600-612`), so links keep working during the 10 s undo window and are revoked when it ends (or at once on lock); Undo inside the window restores document and links. **Owner decision** (§9) | Yes, with undo | R-DEST T1; G-10 |
| RM-21 | SHELL-28 (part) | Haptic on **opening Quick add** dropped (opening isn't a confirmation). Money-moved keeps a haptic (it is a save) | Yes, except that haptic | Consistent haptic set (B-P19); G-15 |

Relabelled or merged, not removed: DOC-26 ("Show as expiring … before", K17), VEH-23 empty copy (no reminder promise), FILE-15 HEIC message, **DOC-15** (document face and number share one reveal, G-14), **"Logins" → "Passwords"** (IA-01), **"Bills & dates" → "Dates"** (bills moved to Money, R1), notes' **"Favorites" → "Starred"** (no collision with "Pin to Home"), **"Still right" → "No change"**, **Attention → "Needs you"** on Home.

## 6. Dependencies outside the UI layer (orchestrator ruling needed)

| # | Dependency | Needed for | Options |
|---|---|---|---|
| D-1 | Copy toast wording lives in `lib/use-copy.ts` (`copyText`), which the UI-composition rule doesn't let us change | R-PRIV §3.5 honest clipboard feedback (B5); naming the item in the toast | (a) allow a wording-only change in `lib/use-copy.ts`; (b) UI-layer components pass a label like "password for Gmail" (possible today, since `label` is a parameter) but the "Clipboard clears in 30s" line still needs (a) |
| D-2 | `lib/nav.ts` is orchestrator-owned. `allNavItems` feeds `collectionMeta` (throws if an href is missing) and offline shell warming | New routes `/vault`, `/cards`, `/search`, `/me` and the 4-item primary nav | Split into `primaryNav` + route registry, keeping every legacy href |
| D-3 | `components/layout/vault-search.ts` extension (reminders, holdings, file names, full numbers, personal facts, commands) | E1 coverage | Allowed by the README ruling. Listed for visibility |
| D-4 | Behaviour of client-side `replace` (e.g. `/settings/profile` → `/me`) inside the service-worker shell offline | Compatibility | Verify in P5 on PWA and Android |
| D-5 | Toast hotkey and duration config (Sonner 2.0.8: Alt+T verified by WP5; `duration: Infinity` per the a11y review) | Persistent U-open toasts; U-timed toasts bound to the store timer rather than Sonner's pausable one | Verify in P5 without forking Sonner |
| D-6 | Erase-vault behaviour offline | T3 copy ("needs a connection" or not) | Verify against `eraseAll` |
| D-7 | Counts for T3 (items, all file sources, active shares) come from store state. The device count for delete account needs the sessions API used by ST-10 | T3 step 1 | **Specified:** show "signed out on N devices" when the sessions list is available in the flow; otherwise "every device", never an estimate. Erase kept-list verified (`KEPT_ON_ERASE`, `vault-store-core.ts:145`) |

## 7. Future-improvement candidates (data, logic or native changes; not designed around)
| # | Candidate | Would improve | Why out of scope |
|---|---|---|---|
| FI-1 | Per-field pins ("Pin this password / this PAN to Home") and **pins for cards and bank accounts** | E2, E3 (phone T4 → T5); Quick access stability | Needs pin data on those types / fields |
| FI-2 | Usage counts (frequency, not just last access) | "Frequently used" ranking | Contract has only `accessedAt` / `lastUsedAt` |
| FI-3 | Durable dismiss or snooze for attention items | J4 calm | Needs persisted state |
| FI-4 | "Balance confirmed at" timestamp (confirm a balance without changing it) | "No change" resets the age | New field or save path (verified: none exists today) |
| FI-5 | Last-backup date | T3 step 2, J12 attention ("No backup in 90 days") | Not recorded in the store |
| FI-6 | Biometric unlock / re-auth before reveal (LK-30) | Unlock speed, reveal safety | Auth and native change |
| FI-7 | Recently deleted / trash (30-day norm) | Recovery beyond 10 s | Store change. The UI must not imply a trash exists |
| FI-8 | Linkable and stored-relation support for reminders and holdings | Related items for bills | Contract (`lib/relations.ts`) |
| FI-9 | Longer undo window for deletes with files or share links (`finalizeDelayMs` is a store option) | WCAG 2.2.1 time limit on those deletes | `lib/` change |
| FI-10 | ~~Device-local privacy override~~ | — | **Adopted, no longer a future candidate:** G2 #3 made privacy mode per device (`privacy-security.md` §2) |
| — | Existing F1–F8 (`discovery/future-improvements.md`): doc/vehicle reminders, HEIC conversion, private note flag, password history, share edit/extend, FLAG_SECURE, card payment → bank balance, SMS change log | — | As recorded |

## 8. What the UI deliberately does not show
- No "Remind me" or "Notify" for documents and vehicles, and no copy promising reminders (F1, B2, G1 #8). Expiry appears as status only.
- No Notify switch on web/PWA (B3).
- No HEIC preview promise. Instead: "Preview isn't available for HEIC photos. Download to view" (F2, B15).
- No "Recently deleted" link (FI-7). The undo toast and "Undo last change" (this session) are the only recovery; deletes with files or links say their real 10 s deadline.
- No "Extend link" or "Edit link" on shares (F5).
- No private-note toggle (F3). Privacy mode governs all notes.
- No password history (F4).
- No automatic bank deduction on Mark paid (F7). Only an optional, manual "Update <account> balance" follow-up.
- No SMS change log (F8). Only a count toast with "View" → Money.
- No "frequently used" wording (FI-2). The UI says "recently used".
- No amounts in the Vault (amount rule) and no bills in the Vault.
- No "balance confirmed" claim: "No change" writes nothing and says so (FI-4).
- No "Last backup" line (FI-5).
- No device biometric (FI-6).

## 9. Owner questions (G2 decisions recorded; the rest still open)
Each question has a recommendation. The last column holds the **owner decision** where G2 (`decisions-g2.md`) settled it, otherwise the default the design uses until the owner answers.
Section-D items from brief 02b are marked **(D)**. Still open: FP-3, Q-2, Q-4 (default Show), Q-5, Q-7–Q-11, and Q-12/Q-13 (RM-1…RM-21 and the RM-20 confirm removals, awaiting the owner in `removals-review.md`).
New open questions from brief 04 S2: `privacy-security.md` §10 (O-1…O-5) and `navigation.md` §6.3 (N-1).

| # | Question | Options | Recommendation | Decision (G2) / default until answered |
|---|---|---|---|---|
| Q-6 **(D)** | **Phone unlock autofocus (RM-17, LK-02).** Should the master-password field on S-LOCK get focus (and the keyboard) automatically on phone? | **For autofocus** (critic, FP-20): unlock comes before every frequent job, the screen's only purpose is typing the password, and it saves a tap on every auto-lock and hide-lock. **Against** (A-U23, mobile guideline): the keyboard pops over the "Forgot password" / "Sign out" options and announces focus unexpectedly | Autofocus **on S-LOCK only**; no autofocus on any other phone form | **Decided (G2 #1):** autofocus on S-LOCK only, every size; RM-17 withdrawn |
| FP-2 **(D)** | **Lock wipes unsaved work.** The gate unmounts the app on lock, so dirty forms and open sheets are lost. Keep drafts across lock? | Keep wipe-on-lock (today), or keep drafts in memory/storage through lock | **Keep wipe-on-lock** (keeping decrypted drafts beyond the unlocked session conflicts with `docs/ARCHITECTURE.md`); say it honestly in Settings › Security › Auto-lock ("Unsaved changes are discarded when RomOS locks"), show the post-unlock notice, keep forms short | **Decided (G2 #2):** keep wipe-on-lock, honest Settings line, notice after unlock (`privacy-security.md` §6–§7) |
| FP-3 **(D)** | **"Lock when hidden: Immediately"** locks on every app switch, which breaks copy-and-switch (J1/J2) and may lock during camera capture or the file picker | Keep the option with honest wording; or remove "Immediately" | **Keep it with honest wording** ("Switching apps, even to paste a password or take a photo, locks RomOS") and a **P5 device check** on Android/PWA of whether camera, file chooser and share sheet hide the WebView | Honest wording |
| FP-5 **(D)** | **Privacy mode is synced** (`maskByDefault`): turning it off at the desk turns it off on the phone too | (a) keep synced with a clear label ("Applies on all your devices"); (b) make it a device-local UI preference (ruling D-8 allows non-sensitive device preferences in `localStorage`) | **(b) device-local**, defaulting to on for every new device: the risk is showing amounts in public on a device the owner didn't touch; (a) is acceptable if labelled | **Decided (G2 #3):** per device, device-local UI preference (D-8), on by default; synced `maskByDefault` untouched (`privacy-security.md` §2) |
| Q-1 **(D)** | **B18: owed set to ₹0** when recording a card payment without a statement, if the paid amount ≥ owed (O-MARK-PAID checkbox "Also set amount owed to ₹0") | Ticked by default when paid ≥ owed; or always unticked | Ticked when paid ≥ owed, unticked otherwise; the toast says what happened | **Decided (G2 #4):** ticked by default when paid ≥ owed |
| Q-3 **(D)** | **Phone/desktop weighting 60/40** in the scoring | Confirm, or e.g. 80/20 | Confirm your real split; the ranking doesn't change with phone-only weights (`ia-concepts.md` sensitivity) | **Decided (G2 #7):** 60/40 confirmed |
| Q-5 **(D)** | **Bulk delete threshold**: documents deleted together are T1 (undo) up to N, T2 (confirm) above N | 5, or another number | 5 | 5 |
| Q-13 **(D)** | **T1 confirm removals (RM-20):** ten single-item deletes (PW-15, CT-11, DOC-20, NOTE-20, REM-11, VEH-21, MON-10, BANK-14, DEB-12, CRD-15) lose today's confirm dialog in favour of immediate delete + undo | Approve; or keep confirms on some (e.g. contacts used elsewhere, documents with share links) | Approve: undo is safer than a confirm users click through (R-DEST T1, G1); contacts show their impact before deleting, and document links survive the undo window (verified) | Approved per R-DEST/G1 |
| Q-14 **(D)** | **CRD-04: credit card number follows privacy mode (S2)** instead of being always masked; with privacy off, the full number is visible without a tap. Passwords and CVV stay always concealed (G1 #3) | Follow privacy (one S2 rule, R-PRIV §2); or keep credit numbers always masked (an exception to the one-rule principle) | Follow privacy (consistency with debit cards and R-PRIV) | **Decided (G2 #5):** follows privacy mode; passwords and CVV stay hidden |
| Q-15 **(D)** | **B16: joint holder.** G1 #10 decided "display when stored". Make it an optional **editable** field in F-BANK? (The validator already supports it: `lib/banks.ts:120,179`) | Display only; or display + optional edit | Display + optional edit (no new data, existing validator and `save`) | **Decided (G2 #6):** display + optional edit, never mandatory |
| Q-2 | **F7:** after Mark paid, may the "Update <account> balance" prompt **prefill** the balance minus the payment, for you to confirm? (A derived value) | Prefill; or empty | Empty (no computed money values without your approval) | Empty |
| Q-4 | **Primary bank account in Quick access** (answered by brief 02b A18, owner may still reverse) | Show; or recently used only | Show (existing `primary` flag) | **Show** (changed from "No") |
| Q-7 | Re-mask time for revealed values (now a device-local setting with 30 s / 2 min / when I leave the screen) | — | 30 s default, pause on focus, Keep shown | 30 s |
| Q-8 | Wallets, cash and investments in the Vault "All" overview, or only in Money? | — | Money only (+ search) (amount rule) | Money only |
| Q-9 | Bank accounts and credit cards in both Vault (details) and Money (amounts), same detail | — | Yes, with the amount rule | Yes |
| Q-10 | Relabel document "Remind me" to "Show as expiring … before" (it controls the Home expiry window, not a notification) | — | Yes | Yes |
| Q-11 | Tier assignments marked \* in the function catalogue (sharing occasional, privacy toggle frequent, recovery/backup rare) | — | As catalogued | As catalogued |
| Q-12 | Approve removals and merges **RM-1 to RM-21** | — | Approve | — |
| Q-16 | **Double back to exit** (SHELL-30) on Android: keep, or drop (Material discourages it; it blocks the predictive-back home preview at Home) | Keep; drop | Keep (existing behaviour, announced), but P5 checks predictive back in the Capacitor shell | **Decided (G2 #8):** keep, at Home only; Back from any sub-screen goes to the previous screen and never exits (`navigation.md` §6) |
| Q-17 | "All details" / "Share details" block for bank accounts: include the UPI ID when stored? (Today it isn't included) | Include; exclude | Include (it's what payers ask for) | **Decided (G2 #9):** include when stored, plus its own copy action in D-BANK |

## 10. Verified vs assumed
**Verified in code for this work:** `useVault` action list (`lib/vault-store.tsx:39-52`); store undo window 10 s (`lib/vault-store-core.ts:294`);
`hrefForItem` and the `navItemByHref` coupling (`lib/relations.ts:72-88,348`); offline shell warming from `allNavItems` (`lib/ota/shell-urls.ts`);
notification paths (`lib/reminders/plan.ts:83`, `lib/important-dates.ts:9`); `getExpiringItems` uses `reminderDays` per document (`lib/selectors.ts:96-150`);
copy toast text in `lib/use-copy.ts:110-114`; contract fields (`lib/types.ts`: `favorite` on Credential and Document, `pinned`/`favorite`/`archived` on NoteItem, no favourite on
cards or accounts, `jointHolder` on BankAccount, `name` on DocumentFile, no frequency or confirmed-at fields); existing server-redirect precedent
(`app/(app)/investments-wallets/page.tsx`); Capacitor loads the remote app URL (`capacitor.config.ts`).
**Taken from the discovery package and WP1/WP2 without re-reading:** most behaviour details of individual screens, form fields, SMS behaviour,
share viewer internals.
**Verified for the 02b revision:** undo semantics (`cleanupFor` 600-612, `finalizeDelayMs` 294, undo early-return and refusal 706-713, dispose runs pending cleanups
867-885, `endSession` cancels them 847-851, all `lib/vault-store-core.ts`); erase kept-list `KEPT_ON_ERASE` = contacts, profile, preferences (:145) and `eraseAll` revokes
active shares through `cleanupFor` (:825-835); no existing save refreshes `balanceUpdatedOn` without a value change (`lib/balances.ts:9-36,70-72`, `components/money/balance-input.tsx:22-24`,
`components/money/use-update-balance.ts:65-70`, `components/money/money-item-form.tsx`); `Profile` fields (`lib/types.ts:20-31`); `jointHolder` validation (`lib/banks.ts:120,179`).
**Verified for the G2 propagation (brief 04 S2):** every `maskByDefault` reader is a UI component and no `lib/` module reads it (`privacy-security.md` §2.2); device-preference
conventions and cross-tab sync (`lib/vault/preferences.ts`); device wipe contents (`components/account/wipe-device-data.ts:26-44`); lock-screen autofocus (`components/lock/lock-screen.tsx:94`);
Android back handler order, same-path skip, Home fallback, 2 s exit and native-only installation (`lib/native/back-navigation.ts`, `components/layout/android-back-handler.tsx:15-28`);
Tailwind default breakpoints (`node_modules/tailwindcss/theme.css:327-331`); manifest orientation lock still present (`app/manifest.ts:14`).
**Assumed (to validate in P5):** tap counts and scores; service-worker handling of client-side `replace`; Sonner `duration: Infinity` and binding a toast to the store timer;
erase-vault offline behaviour; that lock disposes the store (inferred from the gate unmounting the app, `vault-gate.tsx:83-84`, and UN-04); performance of the extended search
index; whether `updateProfile` accepts an empty email (G-18); camera/file-picker visibility in the Capacitor shell (FP-3).

## Orchestrator rulings (2026-12-04)
| # | Ruling |
|---|---|
| D-1 | **Approved (a).** `lib/use-copy.ts` may get a wording-only change (toast text, item label) to satisfy R-PRIV §3.5. Clipboard-clearing *behaviour* is unchanged unless the owner decides SF-3. Orchestrator-owned change. |
| D-2 | **Approved.** `lib/nav.ts` is split into a primary-nav definition and a route registry. Every legacy href stays in the registry (`collectionMeta`, offline warming); new routes are added. Orchestrator-owned. |
| D-3 | Confirmed allowed under the UI-composition rule. Privacy-safe snippets are mandatory. |
| D-4 – D-7 | Accepted as P5 verification items; tracked in `qa/` once P5 starts. |
| D-8 | **Approved.** Device-local, non-sensitive UI preferences (e.g. re-mask timeout, single-key shortcut toggle) may be kept in `localStorage`. `docs/ARCHITECTURE.md` already allows "non-sensitive device preferences" there. No vault data or sensitive values, and the data contract is unchanged. |
| D-9 | **Approved.** Remove the PWA `orientation: "portrait-primary"` lock in `app/manifest.ts` (WCAG 1.3.4), together with the RomOS manifest rename. The Android shell's orientation is native (`android/`, out of scope); logged as a P5 check. |
| D-10 | **Verified fact for undo design:** the store's undo expires only when the delete scheduled cleanup (files/shares) (`lib/vault-store-core.ts:706-713`); other undos never expire while the store is alive. Undo UI must follow this, not a fixed timer. |

## Revision log (brief 02b, 2026-12-04)
Inputs: `reviews/critique.md` (R1–R10, §1.3, §4), `reviews/a11y-usability.md` (IDs KB/SR/UN/SE/CH/LD/NV/TT/FM/DS/MO/ST/IA, usability risks 1–10, top 10), `flows.md` §5 (FP-1…FP-31),
`preservation-map.md` §3 (G-1…G-24), `defects-coverage.md` flags, rulings D-1…D-10. Files changed: `ia-concepts.md`, `information-architecture.md`, `navigation.md`, `screens.md`,
`interaction-rules.md`, `wireframes.md`, `rationale.md`, `flows.md`, `preservation-map.md`, `defects-coverage.md`. All IDs kept (screen, RM, Q, D, FI, K); new IDs: K19, K20,
RM-18…RM-21, Q-13…Q-17, FI-9, FI-10, O-EDIT-PINS.

### A. Structural changes (brief 02b §A)
| # | Change | Where | Finding |
|---|---|---|---|
| A1 | **Bills have one home: Money › Bills & dues** (card bills + bill reminders, every status, no 30-day cap). Vault chip "Bills & dates" → **"Dates"** (dates, birthdays). Needs-you bill rows and "Show all" → `/money#due`. `/notes/dates?id=` and legacy bill filters render Money context (no redirect); `/credit-cards?id=` unchanged | IA §3–7, §5.2–5.4; screens S-MONEY, S-VAULT[dates]; navigation §1, §4; flows J5; map REM/CRD/HOME rows | Critique R1, 4.1; B-P11; G1 #9 |
| A2 | **Amount rule** (K19): no balances, owed totals or bill amounts on Vault rows/headers; Cards view loses "Owed across N cards"; amounts in Money and the detail with one Update control | IA §8; interaction-rules §3; screens S-VAULT[bank], [cards]; wireframes | Critique R3, 4.6; usability risk 3 |
| A3 | **One S-VAULT specification** with a closed list of per-type extensions; ≤ 3 chrome rows at 375 (top bar, filter, one chip row); **"Filters · N"** instead of second chip rows; **"All types"** fixed outside the scroller; capped "All" overview (pinned + 3 recent per type + "All N"); "no per-type page design" claim corrected | screens S-VAULT; navigation §1; interaction-rules §2.2; ia-concepts C section; wireframes W6, W9 | Critique R2, 4.2; CH-01, CH-02, CH-03; FP-18; usability risks 1, 2 |
| A4 | Floating FAB removed: **Home has a labelled, left-aligned Add**; Vault type views have a **top-bar "Add <type>"**; toasts push list padding so no row action is covered (RM-15 rewritten) | navigation §1, §3; interaction-rules §8; screens S-SHELL, O-CAPTURE; wireframes W1, W6, W10 | Critique R4, 4.3; TT-03 |
| A5 | **Copy safety** (K20): frozen order while visible, tap resolved at pointer-down, re-rank after 300 ms idle; mark-paid rows stay in place; CVV separated from Number/Expiry; word labels; **E3 error-risk analysis** written | interaction-rules §2.1, §3; ia-concepts error-risk section | Critique R5, 4.5; TT-01, TT-02, TT-06; FP-7, FP-8 |
| A6 | Password rows get inline **Open site** (second line) when a URL exists; palette "Open" = item, "Open site" = site | interaction-rules §3; navigation §2.4; screens S-VAULT[logins], D-LOGIN | FP-1 |
| A7 | **Undo per D-10**: U-open (persistent + "Undo last change") vs U-timed (real 10 s deadline bound to the store timer); focus after undo; lock/sign-out commits pending undos (verified `vault-store-core.ts:867-885`) with a notice; K15, §8, EP-UNDO, B11, B17 rewritten | interaction-rules §7.2; rationale K15; flows EP-UNDO; defects B11, B17 | UN-01 (blocker), UN-02, UN-03, UN-04, UN-05; D-10 |
| A8 | **Desktop palette = modal dialog + grid combobox** with Editing/Navigating modes, Enter per cell, status inside the dialog, stays open after inline actions; **phone search = plain results page**; `/` rule (view filter in Vault, search elsewhere, never in widgets/dialogs, can be turned off, D-8); **⌘⇧C, never the password**; commands last and never the default row | navigation §2.1, §2.2, §2.4, §2.5; interaction-rules §9; screens S-SEARCH; wireframes W4, W5 | KB-04 (blocker), KB-01, KB-02, KB-05, SR-08, SE-01, SE-02; G-3; FP-23 |
| A9 | **Focus table** for every transition; split view Enter → detail, Esc/"Back to list" → row; page titles, landmarks, skip links | interaction-rules §9, §12, §13 | KB-06 (blocker), KB-07, KB-08, KB-09, ST-02 |
| A10 | **Reveal rules**: one reveal per screen; privacy on clears all; 30 s re-mask pauses on focus/hover with "Keep shown" (device-local timeout, D-8); per-class SR strings incl. partial S2; toggle button with constant name; **switch "Privacy mode"**; **single money values revealable while privacy is on** | interaction-rules §6; navigation §5; screens S-SHELL, S-SET-PRIVACY, S-HOME, S-MONEY, S-MONEY-UPDATE | SR-01, SR-02, SR-03, SR-04, SR-05, SR-06; FP-4, FP-6, FP-19 |
| A11 | **Missing-value states**: slot keeps position, visible reason ("No CVV"), focusable `aria-disabled`, detail "Add <field>" alert; "disabled with a reason" replaced by focusable `aria-disabled` + visible text everywhere; **T3 button always enabled, validates on press** | interaction-rules §3, §7.3, §8; screens conventions; wireframes W4b, W6a, W12 | a11y #9; ST-01; DS-01; FP-11 |
| A12 | **One overlay at a time**: T3 is a page on desktop too, Export its only dialog; Back/Esc blocked with an announcement during busy operations; B14 one rule (parent draft kept) | interaction-rules §1.5, §7.3; navigation §6.2; screens O-T3-*, O-EXPORT, F-CARD-DEBIT | FP-12, FP-13; DS-04; B14/F-3 |
| A13 | **History model per platform**: tab switch = replace; detail/edit push (replace in split); Android back order with step 0; desktop browser follows history; iOS standalone always shows ‹ Back; Search Back leaves (query kept) | navigation §6 | NV-02, NV-03, SE-01 |
| A14 | **Reflow**: 320 px, short viewports (sticky elements unstick), scroll padding for sticky bars, safe-area top, desktop split keeps the list ≥ 375 px (rail auto-collapse), **no orientation lock** (D-9) | interaction-rules §14; navigation §1 | LD-01, LD-02, LD-03, LD-04, FM-03, NV-04; D-9 |
| A15 | **"Still right" → "No change"**, honest: verified that **no existing save path refreshes `balanceUpdatedOn` without a value change** (`lib/balances.ts:21-36,70-72`; `balance-input.tsx:24`; `use-update-balance.ts:65-70`), so it writes nothing, shows "Checked · no change" for the session, the age is labelled "Last changed"; Enter on empty = No change; FI-4 kept | screens S-MONEY-UPDATE, S-HOME; IA §7.1; flows J7; wireframes W8b | FP-15, FP-16; critique E4; usability risk 5; FM-07 |
| A16 | **Search duplication**: Home's search field removed (Search tab owns E1; P5 hypothesis H-1 tests the alternatives); Search zero state gets its own role (Go to, Recently used, commands; no pins); Vault filters show **global results inline** at ≤ 3 local matches | navigation §2.1–2.2; IA §7.1; screens S-HOME, S-VAULT; rationale §4 | Critique R6, 4.4; IA-02 |
| A17 | **`/me` read-only view**: rows open their source (F-PROFILE at `/me?edit=1`, document, contact); account metadata → Settings index; phone entry = Vault chip "My details" (+ account menu, search); G-18 kept within the contract (`lib/types.ts:20-31`); B8 mismatch rule | screens S-ME, F-PROFILE, S-SETTINGS; navigation §5; IA §2–4; map PR rows | Critique R9, 4.7; G-18; F-2 |
| A18 | **Primary bank account in Quick access by default** (existing `primary` flag); Pinned and Recently used as labelled sub-groups; cards/accounts **not pinnable** (no field; FI-1 widened); Q-4 default changed to Show; O-EDIT-PINS added | IA §7.1; screens S-HOME, §5; rationale Q-4, FI-1 | Critique R8, 4.8; usability risk 6; FP-31 |
| A19 | Naming: "Logins" → **"Passwords"** (ID `S-VAULT[logins]` kept); "Needs you" only on Home; notes "Favorites" → "Starred" | navigation §1; IA §7.2; screens S-VAULT[notes] | IA-01; critique 4.8 |
| A20 | Smaller rules: Mark paid as labelled trailing button; Money rows: trailing Update, row opens detail; toast says what Mark paid did; detail header shows context; deleted-elsewhere stays on the detail; another device's edit notice; required-field wording, error summary, visible labels (no placeholder-only), desktop form focus; context-menu key; reduced-motion jumps for programmatic scroll; loading semantics; offline announcements; tab-bar semantics and badge name | interaction-rules §2–§12; navigation §1, §8 | TT-04, TT-05, usability risk 4, ST-03, ST-04, ST-05, FM-01, FM-02, FM-04, FM-05, KB-11, MO-01, NV-01; FP-28 |

### B. Preservation gaps (brief 02b §B)
Every gap now has a resolution column in `preservation-map.md` §3. Summary: **G-2** PR-07 in F-VEHICLE + custom fields · **G-3** one `/` rule · **G-4** "Generate password"
command + desktop empty pane · **G-5** HOME-04/05 into RM-6; full card-bill list with autopay and carried-over markers in Money · **G-6** debit expiry stats in the Debit section
header · **G-7** garage summary in the Vehicles section header · **G-8** MON-07 = **RM-18** · **G-9** SHELL-31 = **RM-19** · **G-10** ten confirm removals = **RM-20** (CT-11 impact
list visible before deleting; DOC-20 revocation **verified** to wait for the cleanup window) · **G-11** Make primary in D-BANK ⋯, Copy summary in D-CARD, live links in D-DOC
Sharing → D-SHARE · **G-12** Go-to commands for every view · **G-13** Shared links chip = live links · **G-14** DOC-15 listed as merged · **G-15** Quick-add-open haptic dropped =
**RM-21**, Money moved keeps a haptic · **G-16** RM-6 discloses the lost "recently added/updated" view · **G-17** tickable checklist items on note rows · **G-18** routed to source
documents (contract) · **G-19** owner Q-14 · **G-20** flows cross-checked · **G-22** badge rule confirmed · **G-23** Money section Adds and the minimal form · **G-24** dots dropped,
"last used" subtitle · G-1, G-21 unchanged (informational / P5). **RM-6** and **B14** done (A1, A12). Map re-counted (§1.1) and the completeness check re-run: **436/436**.

### C. Scoring narrative and R-DEST gaps (brief 02b §C)
| Change | Where | Finding |
|---|---|---|
| Critic's blind scores shown next to the first-pass and revised scores; margins stated (hybrid +0.10 over C revised, +0.13–0.15 in the critic's scoring); "C wins E3, E5" withdrawn; **C chosen for the secondary criteria**, not retrieval; E4 tap parity stated | ia-concepts scoring and recommendation; rationale K2, K3, §4 | Critique R10, §1.3–1.4 |
| R re-scored with a rubric and a six-hazard analysis; R now varies where structure differs (A E3 phone 3, B E1 phone 3, C E4 phone 3) and the analysis explains why most hazards don't discriminate | ia-concepts error-risk section | Critique §1.3 (5); brief §C |
| Cell changes: B E3 D up, C/hybrid E3 phone D and E5 D down, A/C E4 T up; revised totals A 4.218, B 4.146, C 4.331, hybrid 4.433 | ia-concepts | Critique §1.3 (1)–(4) |
| T3 counts: delete account shows "signed out on N devices" when the sessions list is available, otherwise "every device", never an estimate | interaction-rules §7.3; screens O-T3-DELETE; rationale D-7 | Critique R10; D-7 |
| Erase "kept" list **verified**: `KEPT_ON_ERASE` = contacts, profile, preferences (`vault-store-core.ts:145`); `eraseAll` revokes active shares via `cleanupFor` (:825-835); copy now says "your profile, emails & phones, and preferences" | interaction-rules §7.3; wireframes W12; defects B6 | Critique R10 |

### D. Owner questions
Listed in §9 with options and recommendations, not decided: Q-6 (RM-17 autofocus), FP-2, FP-3, FP-5, Q-1, Q-3, Q-5, Q-13 (T1 confirm removals), Q-14 (CRD-04), Q-15 (B16), plus
Q-2, Q-4 (default changed by A18), Q-7–Q-12, Q-16 (double back to exit), Q-17 (UPI in the bank details block).

### Findings not applied, or applied differently (with evidence)
| Finding | What was asked | What I did instead | Why |
|---|---|---|---|
| a11y top-10 #9 / FM-06 | "Dirty forms survive auto-lock" | Not applied; behaviour stated honestly, post-unlock notice, owner question FP-2 recommending wipe-on-lock | Keeping decrypted drafts beyond the unlocked session conflicts with `docs/ARCHITECTURE.md` (brief 02b §D says the same). The gate unmounts the app on lock (`vault-gate.tsx:83-84`) |
| a11y usability risk 7 | Notes re-mask only on close/lock, not on the 30 s timer | Not applied as an exception; notes use the general rule, which now pauses on focus/hover and offers "Keep shown" | A per-type exception breaks R-PRIV's one-rule principle (R-PRIV §3.6); "Keep shown" solves the long-note case for every type |
| a11y usability risk 3 (part) | D-BANK opened from the Vault shows the balance read-only with "Edit in Money" | Not applied; the detail shows the amount with the same Update control in both contexts, and its header names the context | Brief 02b A2 places amounts in "Money (and the item's detail)"; two variants of one detail would break the one-template rule (K2, R-PRIV §3.6) |
| Critique 4.5 / R5 (part) | Disable row copy buttons during the reorder frame | Replaced by: the action fires only if the same row is under the pointer at pointer-down and pointer-up; plus 300 ms idle re-rank and frozen recency lists | Disabling buttons on every keystroke flickers, changes their state for screen readers and still fails for a tap already in flight; resolving the target at pointer-down closes the actual race |
| FP-11 (control choice) | Keep the button disabled with the reason as its accessible name | Focusable `aria-disabled` slot with **visible** reason text | a11y #9 / ST-01: a disabled button can't be focused and a name-only reason is invisible to sighted users |
| UN-05 | "N more changes" button that expands the toast stack | One visible undo toast; older U-open changes reachable through "Undo last change"; U-timed toasts never hidden before their deadline | Stacked toasts above the tab bar would cover rows again (critique 4.3); the command keeps every live undo reachable without a stack |
| Critique §1.3 (2) | B's E3 = 4.25 (D5 on phone) | B E3 phone D raised to 4, desktop to 5 (B E3 = 4.08) | The same reason that caps C and the hybrid at phone D4 applies to B's Access sub-lists (chips at 375); scoring them differently would repeat the inconsistency the critic flagged |
| Critique R6 option (b) / 4.4 | Omnibox at the bottom of Home and drop the Search tab | Not chosen; the Search tab stays and Home loses its field; option (b) is part of P5 hypothesis H-1 | A 3-tab layout changes K1 and the Android Back model on the strength of estimates; the brief asks for a decision plus a test hypothesis, not a structural swap |
| Critique R9 (placement) | My details entry "in every Vault view header" | A **"My details" chip** in the Vault chip row (plus All's first row, account menu, search) | A header button would add a fourth chrome row at 375 (brief A3 caps it at 3); a chip is a link like the other chips (CH-01) |
| Critique R8 (RM-17) | Reverse RM-17 (autofocus on S-LOCK) | Listed as owner question Q-6 with both sides, recommendation = autofocus on S-LOCK only | Brief 02b §D: do not decide |
| NV-03 | Consider dropping double back to exit | Kept (SHELL-30), announced; owner question Q-16 | It is an existing function the owner uses; dropping it would be a removal needing approval. Predictive-back behaviour in the Capacitor shell is unverified (P5) |
| KB-03 | ⌘B / Ctrl+B conflicts with bold and Firefox bookmarks | Kept SHELL-06, active **only when focus is outside text fields** | Existing function; outside fields the bold conflict doesn't exist. The Firefox bookmarks-sidebar override remains (noted) |
| KB-02 (part) | Ctrl+K overrides the browser's web-search shortcut | Kept, with a footer note; ignored while any dialog or sheet is open | ⌘K is the established palette convention (patterns §3); the a11y review's own recommendation was to mention the override |
| FP-5 (direction) | Owner decision; flows leaned to "accept and state it" | Still an owner question; my recommendation is **device-local** | D-8 now allows a device-local preference, which removes the "unhide on the phone from the desk" risk without data changes |
| a11y usability risk 9 | Zero-count chips only on tablet/desktop, or after a divider | Applied the first option | — (accepted; listed here only because the first pass deliberately showed zero-count chips, citing Apple's guidance; their empty states remain reachable through "All types") |

## Revision log G2 propagation (brief 04 S2, 2026-12-04)
Inputs: `decisions-g2.md` (nine binding owner decisions), brief 04 S2, code verification listed in §10. `removals-review.md` was not edited (RM items still awaiting the owner).
New files: **`privacy-security.md`** (P7 user-facing privacy and security spec) and **`responsive-behavior.md`** (P8 responsive spec). New IDs: K21, K22; open questions O-1…O-5 (`privacy-security.md` §10) and N-1 (`navigation.md` §6.3).

| # | Change | Where | Source |
|---|---|---|---|
| G2-1 | S-LOCK autofocus on every size; RM-17 withdrawn; phone unlock back to 1 + t; recovery-screen autofocus raised as O-4 | interaction-rules §5.5, §13; screens S-LOCK; flows X3, summary table, §0.1b, FP-20; preservation LK-02; privacy-security §6.3; §9 Q-6 | G2 #1 |
| G2-2 | Lock discards unsaved work: Settings line "Unsaved changes are discarded when RomOS locks.", notice after unlock with wording per case, item remembered by ID in memory only. Rule **moved** from interaction-rules §5.7 to privacy-security §7 (pointer left) | interaction-rules §5.7, §13; screens Conventions "Locked", S-SET-SECURITY; navigation §8; flows EP-LOCK, X3, J9 edge path, FP-2; §9 FP-2 | G2 #2 |
| G2-3 | Privacy mode per device: device-local preference (D-8), on by default, existing devices start on (O-1), not seeded from or written to `maskByDefault`; notifications follow the device's own setting; reset on delete account / clear local data recommended (O-2). Scope rule **moved** to privacy-security §2 (interaction-rules §6 points there) | interaction-rules §6; screens S-SHELL, S-SET-PRIVACY; navigation §5; flows J6, J11, X1, FP-5; summary; §9 FP-5; FI-10 adopted; K21 | G2 #3 |
| G2-4 | "Also set amount owed to ₹0" ticked by default when paid ≥ owed | screens O-MARK-PAID; flows J5; defects B18/F-5; preservation CRD-12; §9 Q-1 | G2 #4 |
| G2-5 | Credit card number follows privacy mode (S2), passwords and CVV always hidden | interaction-rules §6 "Global mode"; screens D-CARD; preservation CRD-04, G-19; privacy-security §3; §9 Q-14 | G2 #5 |
| G2-6 | Joint holder shown when stored and optionally editable, never mandatory | screens D-BANK, F-BANK; flows J9 bank edge path; defects B16/F-4; preservation BANK-18; §9 Q-15 | G2 #6 |
| G2-7 | 60/40 weighting confirmed | responsive-behavior header; summary; §9 Q-3 | G2 #7 |
| G2-8 | Android Back: double press to exit at Home only; every sub-screen goes back; Search is now **pushed** (resolves the old conflict between "tab switch = replace" and "Search Back → previous screen"); pushed-page step added; overlay pages without a route are closed by the back handler; today's handler verified (native-only, same-path skip → detail/edit Back must use component handlers); installed PWA behaviour stated and overlay Back raised as N-1; phone invariant "Home below every tab root" | navigation §6.0–§6.3, §1.1; flows EP-BACK; preservation SHELL-29/30; §9 Q-16; K22 | G2 #8 |
| G2-9 | UPI ID in the bank-details block when stored, with its own Copy in D-BANK | interaction-rules §3 bank row; screens S-VAULT[bank], D-BANK; flows J9, FP-25; preservation BANK-08; §9 Q-17 | G2 #9 |
| S2-1 | **Navigation authority**: navigation.md declares itself the single source; new §1.1 lists how Home (dashboard), Search, Vault, Documents, Money, Bills & dues, My details and Settings are reached and what Back does from each | navigation header, §1.1 | Brief 04 S2 |
| S2-2 | interaction-rules §14 (reflow, short screens, orientation, safe areas, split width) **moved** to responsive-behavior.md; pointer left | interaction-rules §14; responsive-behavior §4–§8 | Brief 04 S2 (one source) |
| S2-3 | Clipboard wording rule **moved** to privacy-security §5 (interaction-rules §6 "Copy feedback" points there); S-SET-PRIVACY copy line points there | interaction-rules §6; screens S-SET-PRIVACY | Brief 04 S2 (one source) |
| S2-4 | Consistency fix outside G2: flows E1 still described a Home search field and pins in the Search zero state (both removed in 02b A16) | flows E1 steps 1–2 | 02b A16; `navigation.md` §2.2 |
| S2-5 | Contradiction recorded, not edited: R-PRIV §3.1 says privacy mode is backed by `maskByDefault`; G2 #3 supersedes it | privacy-security §0 | G2 #3 |
| S2-6 | **Search authority:** navigation §2.2–§2.5 reduced to navigation-level invariants with pointers to `screens/search.md` (§3, §5, §6, §9–§11); screens S-SEARCH already points to navigation, which now points onward | navigation §2.2–§2.5 | Coordinator input; search.md §15 |
| S2-7 | flows E1 aligned to search.md / navigation: no Home search field (C-1), zero state = Go to + Recently used (5) + commands, no pins (C-2), Android Back closes keyboard then leaves keeping the query (C-3), ⌘⇧C non-secret only, ⌘C unchanged (C-4), empty-vault and amounts hint resolved by FP-22 (C-5), Top match + fixed group order (C-11) | flows E1 | search.md §15 C-1…C-5, C-11 |
| S2-8 | navigation §2.3 listed "holder" for debit cards; `DebitCard` has none (`lib/types.ts:267-281`). Table removed in favour of search.md §6 | navigation §2.3 | search.md C-6 |
| S2-9 | IA `/search` `type` values: **`me` for My details proposed, not decided** (owner/orchestrator question Q-S3) | IA §5.2 | search.md C-7 |
| S2-10 | Bill rows keep their amount in Money and Home; **search rows never show amounts** (D-S5), pending owner question Q-S2 | interaction-rules §3 bill row, §6 Search row | search.md C-8 |
| S2-11 | `factPreview` (`lib/personal/details.ts:322`) masks phone numbers against G1 #4: the UI must not use it for emails/phones; `lib/` untouched | privacy-security §3 | search.md C-9 |
| S2-12 | `q` in the URL: number-like queries are kept out of the URL (search.md §3.5), pending owner question Q-S1; IA §5.1 rule 4, §5.2, navigation §2.2, flows E1 and EP-LOCK wording aligned | IA §5.1, §5.2; navigation §2.2; flows E1, EP-LOCK | search.md C-12 |
| S2-13 | Test to update at implementation (no edit now): `tests/dashboard/vault-search.test.ts:109-113` asserts full card/account numbers do **not** match; the redesign requires they do. Also the UI tests listed in `privacy-security.md` §2.4 that seed `maskByDefault` | — (implementation note) | search.md C-13; G2 #3 |
