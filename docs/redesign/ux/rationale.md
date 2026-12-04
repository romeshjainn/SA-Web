# Rationale: decisions, trade-offs, risks, open questions

Phase: P2 Define · WP4 · Author: Senior UX Architect · Date: 2026-12-04
Companion to `ia-concepts.md`, `information-architecture.md`, `navigation.md`, `screens.md`, `interaction-rules.md` and `wireframes.md`.

## 1. Key decisions

| # | Decision | Why | Evidence |
|---|---|---|---|
| K1 | **Four destinations: Home · Vault · Money · Search.** Settings behind the avatar | ≤5 peer destinations, no More menu. Each destination is a job, not a collection | Material/HIG tab-bar guidance, NN/g hidden-nav study (patterns §1); concept scoring |
| K2 | **One Vault library with type filters, one detail template** | One "find → open → act" model. Wins E3, E5, coverage, learnability | Concept C scores; OOUX; theme 5 (two open-item models) |
| K3 | **Money is a hub**, spanning bank accounts, credit cards, card bills, bill reminders and holdings | The only domain whose job cuts across 5 collections. E4 scored 3.41 as a filter vs 4.80 as a hub | Concept B vs C on E4; YNAB reconcile pattern |
| K4 | **Search: own tab on phone, palette on desktop, scope all, inline copy in results, commands, no history** | E1 is the owner's #1. Results that copy remove the need to open items | HIG search, NN/g scoped search, 1Password Quick Access (patterns §3) |
| K5 | **Inline copy on every row, everywhere: never hover-only, never behind ⋯** | Owner: nothing between the user and copy. J1 = 1 tap from Home for pinned/recent items | Bitwarden list copy; A-U4, C-U11 |
| K6 | **Cards and bank accounts use a two-line action strip** (Number · Expiry · CVV / Account no. · IFSC · All details) | J2 needs three values at checkout. Detail views were in the way | J2 friction; owner addition |
| K7 | **All carousels replaced by lists** | Random-access retrieval. No swipe-only browsing | C-U7; owner "no swipe-only" |
| K8 | **Existing collection URLs kept as Vault views (aliases, not redirects)** | Protected code generates them (`hrefForItem`, notifications). Offline shell warming comes from `allNavItems`. No `lib/` change | `lib/relations.ts:72-88,348`; `lib/reminders/plan.ts:83`; `lib/important-dates.ts:9`; `lib/ota/shell-urls.ts` |
| K9 | **Home = quick access + attention + one money line.** No KPIs, no launcher | Retrieval before management. The old Home repeated the menu | C-U29, C-U1; owner priorities |
| K10 | **Attention is display-only and shows non-empty groups only**, ordered by money risk → expiry → dates → security | One place for J4 that never promises reminders | Watchtower, NN/g alert fatigue; G1 #8; B4 fix via `getExpiringItems` |
| K11 | **Vehicle papers presented in Documents; card bills presented with bills** | G1 #9. Users think "my insurance paper", not "a vehicle sub-record" | B-P6, C-U6 |
| K12 | **My details** (`/me`) as a retrieval surface for personal facts, also hosting profile edit | J3 "my address / DOB / PAN" was spread over Settings, Contacts and Documents. Built from existing `buildPersonalDetails` (read-only) | PR-07/08; A-U20/21 |
| K13 | **Phone detail = full-screen page; edit replaces detail; never sheet-on-sheet** | Long details, deep links, Android Back | Android list-detail; HIG/NN/g sheet limits |
| K14 | **Single "Mark paid" verb** with state-dependent behaviour that performs only existing saves | Three verbs today (C-U4). The README explicitly allows this composition | README UI-composition example; CRD-10/11/12 |
| K15 | **Undo toast = 10 s store window; T3 = counts + backup + password + typed phrase, only in Settings** | R-DEST binding; B6, B17 | `lib/vault-store-core.ts:294` |
| K16 | **Copy calls `markAccessed`** (meta-only write) so "recently used" reflects real use, not just opening | Quick access quality without new data. `markAccessed` is an existing action whose meaning ("accessed") is unchanged | SHELL-51 |
| K17 | **Document "Remind me" relabelled "Show as expiring … before"** | The stored `reminderDays` really does drive the in-app expiry window (`getExpiringItems` uses it). The label stays honest without dropping the function | `lib/selectors.ts:96-114`; B2, G1 #8 |
| K18 | **Notify controls for reminders are shown only where they work (Android)** | No silent no-ops on web/PWA | B3 |

## 2. Alternatives rejected

| Alternative | Rejected because |
|---|---|
| Concept A as the structure (tab-less omnibox) | Browsing and management become second-class. Weak discoverability of Money, Shared and Vehicles. Odd Android Back on a single surface. Its *behaviour* was kept (K4) |
| Concept B as the structure (Access / Money / Papers hubs) | Splits objects by facet (two homes for an account or a passport). Abstract hub names. Poor scalability. Its Money hub was kept (K3) |
| Pure Concept C (Money as a filter) | E4 and J6 lose a home (E4 3.41 vs 4.80) |
| Five tabs including "Notes" or "Cards" | Brings back collection destinations. Notes are reachable in 2 taps (Vault filter) or 1 for capture. Cards are covered by quick access, search and the Vault |
| A "+" tab in the tab bar | Tab bars are for navigation (HIG). The FAB on Home/Vault is the capture action |
| Bottom sheets for item detail on phone | Long details, stacking (detail → edit → confirm), no clean Back or deep link |
| Server redirects from legacy routes to new paths | Offline and notification behaviour of a redirect inside the warmed PWA shell is unverified. Aliases cost nothing and change no `lib/` code |
| A facet sidebar inside the Vault on desktop | Would read as the old 13-item sidebar. Chips plus "All types" do the same job |
| Hold-to-confirm or countdown for T3 | R-DEST already chose typed phrase + password (accessibility, keyboard equivalent) |
| Per-field pinning ("Pin password to Home") | Needs data the contract lacks (FI-1) |
| Showing a security score tile | A number without a direct action (J13). The score is now a caption on the Security attention group |

## 3. Trade-offs accepted

1. **Bank accounts and credit cards appear in two places** (Vault for details, Money for balances). Both open the same detail, so the learning cost is low. The payoff is E4 and J6.
2. **Taller rows** for cards and bank accounts (action strip), so fewer fit on screen. Accepted: few such items, and checkout and payment speed matter more.
3. **Notes are one level deeper** than a dedicated tab (Vault → Notes). Capture stays 1 tap (FAB). Pinned notes appear on Home.
4. **Privacy-on notes need "Show note"** in the detail every time (G1 #5). This adds friction to a frequent job (J14), by owner decision.
5. **No query history in search.** Slightly slower repeat searches, in exchange for privacy. Recently used items cover most repeats.
6. **Lock is 2 taps on phone** (account menu) and 1 click on desktop. The phone top bar stays at three controls (fixes C-U30).
7. **"Still right" in Update all writes nothing** (no "confirmed at" field), so the "Updated N days ago" age doesn't reset when a balance is confirmed unchanged (FI-4).

## 4. Risks

| Risk | Mitigation |
|---|---|
| Ten Vault type chips are read as the old 13 destinations in disguise | Filters only (URL `?type`, one template, default All, no per-type page design); not in primary navigation; WP5 critique to test explicitly |
| Search index extension makes `vault-search.ts` larger and slower | Index only the listed fields; amounts and S1 never indexed; profile at P5 with sample data scaled up |
| `lib/nav.ts` restructure breaks `collectionMeta` (throws on a missing href) or offline warming | Keep every legacy href in `allNavItems`; add the new routes; orchestrator owns the change (D-2) |
| Honest clipboard toast can't be implemented without touching `lib/use-copy.ts` | Orchestrator ruling needed (D-1) |
| Users miss the Money hub's double role | Home money line + Update balances shortcut, and "Owed across N cards" link in the Cards view |
| Tap-count estimates are optimistic | Validate in the P5 prototype with timed tasks for E1–E5 |
| Scores are self-assessed by the proposer | WP5 independent critic re-scores blind |

## 5. Proposed removals and merges (owner approval required)

No function is dropped silently. Each item below changes or removes an **entry point or a control**. Where the function itself survives, the table says where.
| # | Catalogue IDs | Change | Function preserved? | Reason |
|---|---|---|---|---|
| RM-1 | SHELL-02, SHELL-03 | Old 5-item tab bar and navigation sheet **replaced** by the 4-item tab bar. Nav sheet removed | Yes. Every item is reachable via Vault, Money or the avatar. "Install app" moves to Settings › Offline + login | No More menu (owner) |
| RM-2 | SHELL-18 | Theme toggle **removed from the top bar** | Yes: Settings › Appearance + palette command | C-U30 (crowded phone top bar) |
| RM-3 | HOME-03 | "Balance %" KPI **removed** | Replaced by the masked "Net after card dues" amount | C-U1 (unexplained, unmasked %) |
| RM-4 | HOME-06, MON-02, BANK-01 ("Show/Hide balances") | Per-page amount eyes **removed** | Global privacy mode + per-value reveal | R-PRIV §3.1 (binding) |
| RM-5 | HOME-10 | Category launcher **removed** | Vault type chips | C-U29 (duplicates navigation) |
| RM-6 | HOME-01, HOME-02, HOME-08, HOME-09, HOME-12 | KPI strip, bills card, recent-activity feed and layout **merged** into Quick access + Attention | Yes (counts → attention groups; score → Security caption; recent → "recently used", via `getRecentItems` / `accessedAt`) | One attention list (J4) |
| RM-7 | DEB-01, NOTE-01 | Credit/Debit switch and Notes/Bills & dates tabs **replaced** by Vault chips (Cards kind chips; Notes and Bills & dates as separate types) | Yes | One navigation model |
| RM-8 | BANK-02, DEB-03, CRD-02, VEH-04 (+ their carousel keyboard ←/→/Home/End, drag, fling) | Carousels **removed** | Lists with keyboard row navigation. Card face kept in the detail header | C-U7; no swipe-only |
| RM-9 | VEH-05 | Inline vehicle detail **replaced** by the standard detail template | Yes | One detail model (B-P12) |
| RM-10 | ST-17 (Security entry) | Duplicate Delete account entry **removed** | Kept once: Settings › Data & backup › Danger zone | R-DEST "one place" |
| RM-11 | SH-02 | "Choose documents" (sends the user to Documents) **replaced** by an in-place document picker on Shared links | Yes, improved | A-U12 dead end |
| RM-12 | CRD-11 | Standalone "Clear amount owed" button **merged** into O-MARK-PAID ("Also set amount owed to ₹0") and the inline Owed edit | Yes | One verb for "I paid" (C-U4) |
| RM-13 | REM-13, REM-15 on web/PWA | Notify switch **hidden** where it can't work. Replaced by "Notifications work in the Android app" | Unchanged on Android | B3 (silent no-op) |
| RM-14 | PW-07 | Same-site accordion **replaced** by an expanded section label | Grouping is kept | A-U3 |
| RM-15 | SHELL-08 (FAB on Money, Bank, Cards… pages) | FAB only on Home and Vault (context-aware). Money uses its header "Add" | Yes | One capture entry per context; toasts don't cover the FAB |
| RM-16 | ST-09 trigger | "Stay unlocked?" confirm moves from choosing "Never" to the Stay-unlocked switch, with neutral styling | Yes | B7 |
| RM-17 | LK-02 (autofocus) | No autofocus on phone for the unlock field | Unlock unchanged | A-U23. **Owner may prefer autofocus here, since unlock is frequent** (Q-6) |

Relabelled, not removed: DOC-26 ("Show as expiring … before", K17), VEH-23 empty copy (no reminder promise), FILE-15 HEIC message.

## 6. Dependencies outside the UI layer (orchestrator ruling needed)

| # | Dependency | Needed for | Options |
|---|---|---|---|
| D-1 | Copy toast wording lives in `lib/use-copy.ts` (`copyText`), which the UI-composition rule doesn't let us change | R-PRIV §3.5 honest clipboard feedback (B5); naming the item in the toast | (a) allow a wording-only change in `lib/use-copy.ts`; (b) UI-layer components pass a label like "password for Gmail" (possible today, since `label` is a parameter) but the "Clipboard clears in 30s" line still needs (a) |
| D-2 | `lib/nav.ts` is orchestrator-owned. `allNavItems` feeds `collectionMeta` (throws if an href is missing) and offline shell warming | New routes `/vault`, `/cards`, `/search`, `/me` and the 4-item primary nav | Split into `primaryNav` + route registry, keeping every legacy href |
| D-3 | `components/layout/vault-search.ts` extension (reminders, holdings, file names, full numbers, personal facts, commands) | E1 coverage | Allowed by the README ruling. Listed for visibility |
| D-4 | Behaviour of client-side `replace` (e.g. `/settings/profile` → `/me`) inside the service-worker shell offline | Compatibility | Verify in P5 on PWA and Android |
| D-5 | Toast keyboard hotkey and duration config (Sonner) | Undo reachable by keyboard; 10 s lifetime | Verify the installed Sonner version's options in P5 |
| D-6 | Erase-vault behaviour offline | T3 copy ("needs a connection" or not) | Verify against `eraseAll` |
| D-7 | Counts for T3 (items, all file sources, active shares) come from store state. The device count for delete account needs the sessions API used by ST-10 | T3 step 1 | If not available inside the flow, omit devices rather than estimate |

## 7. Future-improvement candidates (data, logic or native changes; not designed around)
| # | Candidate | Would improve | Why out of scope |
|---|---|---|---|
| FI-1 | Per-field pins ("Pin this password / this PAN to Home") | E2, E3 (phone T4 → T5) | Needs field-level pin data |
| FI-2 | Usage counts (frequency, not just last access) | "Frequently used" ranking | Contract has only `accessedAt` / `lastUsedAt` |
| FI-3 | Durable dismiss or snooze for attention items | J4 calm | Needs persisted state |
| FI-4 | "Balance confirmed at" timestamp | "Still right" resets the age | New field |
| FI-5 | Last-backup date | T3 step 2, J12 attention ("No backup in 90 days") | Not recorded in the store |
| FI-6 | Biometric unlock / re-auth before reveal (LK-30) | Unlock speed, reveal safety | Auth and native change |
| FI-7 | Recently deleted / trash (30-day norm) | Recovery beyond 10 s | Store change. The UI must not imply a trash exists |
| FI-8 | Linkable and stored-relation support for reminders and holdings | Related items for bills | Contract (`lib/relations.ts`) |
| — | Existing F1–F8 (`discovery/future-improvements.md`): doc/vehicle reminders, HEIC conversion, private note flag, password history, share edit/extend, FLAG_SECURE, card payment → bank balance, SMS change log | — | As recorded |

## 8. What the UI deliberately does not show
- No "Remind me" or "Notify" for documents and vehicles, and no copy promising reminders (F1, B2, G1 #8). Expiry appears as status only.
- No Notify switch on web/PWA (B3).
- No HEIC preview promise. Instead: "Preview isn't available for HEIC photos. Download to view" (F2, B15).
- No "Recently deleted" link (FI-7). The undo toast is the only recovery, and its 10 s window is honest.
- No "Extend link" or "Edit link" on shares (F5).
- No private-note toggle (F3). Privacy mode governs all notes.
- No password history (F4).
- No automatic bank deduction on Mark paid (F7). Only an optional, manual "Update <account> balance" follow-up.
- No SMS change log (F8). Only a count toast with "View" → Money.
- No "frequently used" wording (FI-2). The UI says "recently used".
- No device biometric (FI-6).

## 9. Open questions for the owner
| # | Question | Default if not answered |
|---|---|---|
| Q-1 | **B18:** when you record a card payment without a statement, should the amount owed drop to 0 by default? (O-MARK-PAID has a checkbox "Also set amount owed to ₹0") | Checkbox **on** when the paid amount ≥ owed, otherwise off |
| Q-2 | **F7:** after Mark paid, may the "Update <account> balance" prompt **prefill** the balance minus the payment, for you to confirm? (That is a derived value, so it needs your approval) | No prefill. Empty field |
| Q-3 | Do you mostly use RomOS on the phone? The scoring weights phone 60 / desktop 40 | Keep 60/40 |
| Q-4 | Quick access holds 8 items. Cards and bank accounts can't be pinned (no field), so they appear only once recently used. Should your **primary bank account** always appear there? | No. Recently used only |
| Q-5 | Bulk delete of documents: undo (T1) up to 5 items, confirm (T2) above 5. OK? | 5 |
| Q-6 | Unlock field autofocus on phone: off (guideline) or on (unlock is frequent and the keyboard is needed anyway)? | Off (guideline) until you decide. Recommended alternative: on for the lock screen only, since its sole purpose is typing |
| Q-7 | Re-mask revealed values after 30 s. OK? | 30 s |
| Q-8 | Should wallets, cash and investments also appear in the Vault "All" list, or only in Money? | Money only (+ search) |
| Q-9 | Confirm that bank accounts and credit cards may appear in both Vault and Money (same detail) | Yes |
| Q-10 | Confirm the relabel of document "Remind me" to "Show as expiring … before" (it controls the Home expiry window, not a notification) | Yes |
| Q-11 | Tier assignments marked \* in the function catalogue (sharing occasional, privacy toggle frequent, recovery/backup rare) | As catalogued |
| Q-12 | Approve removals and merges RM-1 to RM-17 | — |

## 10. Verified vs assumed
**Verified in code for this work:** `useVault` action list (`lib/vault-store.tsx:39-52`); store undo window 10 s (`lib/vault-store-core.ts:294`);
`hrefForItem` and the `navItemByHref` coupling (`lib/relations.ts:72-88,348`); offline shell warming from `allNavItems` (`lib/ota/shell-urls.ts`);
notification paths (`lib/reminders/plan.ts:83`, `lib/important-dates.ts:9`); `getExpiringItems` uses `reminderDays` per document (`lib/selectors.ts:96-150`);
copy toast text in `lib/use-copy.ts:110-114`; contract fields (`lib/types.ts`: `favorite` on Credential and Document, `pinned`/`favorite`/`archived` on NoteItem, no favourite on
cards or accounts, `jointHolder` on BankAccount, `name` on DocumentFile, no frequency or confirmed-at fields); existing server-redirect precedent
(`app/(app)/investments-wallets/page.tsx`); Capacitor loads the remote app URL (`capacitor.config.ts`).
**Taken from the discovery package and WP1/WP2 without re-reading:** most behaviour details of individual screens, form fields, SMS behaviour,
share viewer internals.
**Assumed (to validate in P5):** tap counts and scores; service-worker handling of client-side `replace`; Sonner hotkey and duration options; erase-vault offline
behaviour; that `eraseAll` keeps profile, contacts and preferences as WP1 reports; performance of the extended search index.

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
