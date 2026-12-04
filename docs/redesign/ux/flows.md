# User flows — recommended architecture ("Library + Money")

Phase: P2 Define · WP4 · Author: Interaction designer · Date: 2026-12-04
Read with: `screens.md` (screen IDs), `navigation.md`, `interaction-rules.md`, `information-architecture.md`, `wireframes.md`, `rationale.md`,
`discovery/jtbd.md`, R-PRIV (`discovery/requirements-privacy.md`), R-DEST (`discovery/requirements-destructive-actions.md`).
**No visual styling.** These flows describe steps, states and behaviour only.

---

## 0. How to read this document

### 0.1 Counting rules
| Symbol | Meaning |
|---|---|
| `(n)` | Running tap/click count. One tap = one touch or click on a control. Choosing an option inside an open select counts as a tap |
| `+t` | Typing a few characters (search query, amount, phrase). Not counted as taps |
| `↵` | Keyboard Enter / Next. **Not counted**, the same as in the inventories |
| `⇄` | Switch to another app (browser, shop, camera) and back. Not counted as a tap, but listed because it is where lock and clipboard problems happen |
| `⌘` | ⌘ on Mac, Ctrl elsewhere |

- **Start point:** vault unlocked, data exists, phone on **S-HOME**, desktop on S-HOME with the sidebar expanded. Exceptions are stated.
- **"Today"** counts come from the inventories' "Top tasks" sections (`inventory-a.md` §8, `inventory-b.md` §2, `inventory-c.md` §11) and `jtbd.md`. They are
  **code-derived estimates, not measurements**. Where the inventories give no count, the number here is my estimate and is marked `~`.
- **"New"** counts are **design estimates** for an architecture that is not built yet. They must be validated with timed tasks in the P5 prototype (`rationale.md` §4).
- "Vault remembered" means the Vault tab reopens the last type view used (`navigation.md` §1, "Tabs restore their own last URL").

### 0.1a Revision 02b (2026-12-04): how to read older step text
The architecture was revised after this document was written (`rationale.md` § Revision log). Step text below has been updated where a tap count or a behaviour changed;
where older wording survives, read it with these substitutions (tap counts are unchanged by them):
- **"FAB (+)"** on Home = Home's labelled **Add** button (left-aligned, same 1 tap). In a Vault type view the capture entry is the top-bar **Add** ("Add password"), which opens that
  type's form directly (same 1 tap).
- **Bills** (card bills and bill reminders) live only in **Money › Bills & dues**; Vault › Bills & dates is now **Vault › Dates** (dates and birthdays). Needs-you "Show all" for
  bills goes to Money. Same counts.
- **Logins** view = **Passwords** view (same route `/passwords`). **"No change"** = **"No change"**. Row copy buttons have word labels (Username, Password).
- **Mark paid / Mark done** is a labelled trailing button; the row stays in place, struck through, with "Paid · Undo" until you leave the screen.
- Tap counts for Vault paths are given as **remembered / not remembered** where they differ (critique 4.9).

### 0.1b G2 decisions (2026-12-04): how to read affected step text
Owner decisions in `decisions-g2.md` are binding. Lines below that still mention an owner question read as follows (rewritten where the behaviour or a tap count changed):
- **Privacy mode is per device** (G2 #3): it never changes another device. Wherever a flow says privacy changes apply "on every device" or "on all devices", read "on this device" (sign-out wording in T3 flows is unaffected).
- **S-LOCK autofocuses the master-password field on every size** (G2 #1): phone unlock is **1 + t**, as today.
- **Locking discards unsaved work** (G2 #2), with the Settings line and the notice after unlock (`privacy-security.md` §7).
- **Mark paid without a statement:** "Also set amount owed to ₹0" is ticked by default when paid ≥ owed (G2 #4).
- **Credit card numbers follow privacy mode** (G2 #5). **Joint holder** is shown when stored and optionally editable (G2 #6). **UPI ID** is in the bank-details block and has its own Copy (G2 #9).
- **Android Back:** double press to exit only at Home; every sub-screen goes back one screen (G2 #8, `navigation.md` §6).

### 0.2 Shared edge paths (apply to every flow unless the flow says otherwise)
Each flow lists only the edge paths that behave differently, or that matter most for that job. These shared definitions are referenced as `[EP-x]`.

| ID | Situation | Behaviour (from the architecture) |
|---|---|---|
| **EP-PRIV** | Privacy on (default) | S2 shown as `•••• 4821`, S3 as `₹ ••••`, S4 as `••••` with the label visible. S1 is always `••••••••`, even with privacy off. **Copy never needs reveal.** Reveal = toggle "Show <field>", **one value per screen** (a new reveal re-masks the previous one; privacy on clears all), re-masks on close, navigation, lock, app hidden or after 30 s; the countdown pauses on focus/hover and offers "Keep shown". Single money values can be shown while privacy stays on (`interaction-rules.md` §6) |
| **EP-COPY** | Any copy | Toast + live region "Copied <field> for <item>". Clipboard line: "Clears in 30 s" only when clearing is guaranteed, otherwise "Clear your clipboard when you're done" (D-1 approved). Button shows a check for 1.5 s. Haptic on phone. Copy calls `markAccessed` (feeds "recently used"). Failure: toast "Couldn't copy <field>" (SHELL-25) |
| **EP-LOCK** | Vault locks mid-flow (idle timer, app hidden, Lock in another tab) | S-LOCK replaces the shell. **The URL stays as it was**, so after unlock the same screen renders (list filter, `?q=` when present, `?id=`, `&edit=1`; number-like search queries are never in the URL, `screens/search.md` §3.5, Q-S1). Reveals are reset. **Verified in code:** the gate renders the app only while unlocked (`components/lock/vault-gate.tsx:83-84`), so everything not in the URL is lost: open sheets (capture, mark paid, share), form edits, upload queue, scroll position. **Revised:** after unlock a notice says what was discarded; pending undos became final when the store was disposed (`vault-store-core.ts:867-885`). Drafts are not kept (owner decision G2 #2; `privacy-security.md` §7) |
| **EP-OFFLINE** | No connection | The store is local, so retrieve, copy, reveal, edit, mark paid and balance updates work. The sync icon shows "Offline · N pending". Server actions stay focusable (`aria-disabled`) with the visible reason "Needs a connection": create/revoke share, sessions, delete account, sign out |
| **EP-EMPTY** | No items of that type | One sentence of purpose + the type's add action (`screens.md` per view) |
| **EP-NORES** | Filter or search finds nothing | In-view filter: global matches appear inline first ("Elsewhere in your vault (N)"), then "Nothing matches “q” here" + Clear + "Search everywhere". Global search: "Add “q” as a note" |
| **EP-MISSING** | The item lacks the value the flow needs | **Specified (revised):** the slot keeps its position, shows "No CVV", is focusable `aria-disabled` and announces "No CVV saved for <item>"; the detail shows an "Add CVV" alert (`interaction-rules.md` §3) |
| **EP-BACK** | Android back | Innermost first (`navigation.md` §6): keyboard → menu → confirm (closes **without acting**) → file viewer → sheet (dirty capture → "Discard draft?") → selection mode → edit form (discard guard) → detail → list (scroll and filter restored) → Search leaves (query kept) → non-root tab → Home → "Press back again to exit" (**Home only**, G2 #8). **Busy operations** (share upload, export, restore, erase, unlock): Back does nothing and announces "…Please wait" |
| **EP-DIRTY** | Leaving a form with unsaved changes | Neutral O-DISCARD "Discard changes to <item>?" · **Keep editing** (default) · Discard. Swipe-to-dismiss is disabled while dirty. `beforeunload` guard on web |
| **EP-SYNC** | The same item was changed on another device | Store keeps one edit and shows the existing toast "An item was edited on two devices…", naming which edit was kept (SHELL-22). Notes have the conflict banner Keep mine / Use theirs / Save as new (NOTE-23). An item deleted elsewhere while open → the detail **stays** and shows "This item was deleted on another device" + Back to list (revised, ST-05) |
| **EP-UNDO** | T1 action (delete, mark paid, balance edit, archive) | No confirm. **Revised per ruling D-10:** deletes **without** files or live share links and every non-delete T1 action → persistent undo toast (until closed or replaced) and "Undo last change" for the session; deletes **with** files or live share links → the toast states the real 10 s deadline, bound to the store's timer, then "Too late to undo: the files were removed". Cascade named. Lock or sign-out makes pending undos final. Balance and mark-paid undo keep the store refusal "Can't undo. A balance has changed since then." |

---

## 1. Key experiences E1–E5

### E1 · Global search across the entire vault
**Trigger:** "I know it's in there somewhere." Very frequent entry point for J1, J2, J3 and J10.

**Phone**
1. Tap **Search** tab (1) → S-SEARCH opens with the keyboard up (one of the allowed phone autofocus cases). Home has no search field (02b A16; P5 hypothesis H-1).
2. Zero state (no query): Go to shortcuts · Recently used (5, frozen) · suggested commands; no pins, no query history (`screens/search.md` §9.1). Each row already has its inline copy actions, so a repeat job can finish here with (2).
3. Type `+t`. Results appear as a single **Top match** (when matches span ≥ 2 types) followed by groups in a fixed order, ≤5 per group, "Show all N <type>" (`screens/search.md` §5.3–5.4, D-S1). Type chips appear once there are results.
4. Act inline: e.g. **Copy password** (2). Or tap the row (2) → the object's detail (D-*) in its Vault view.
5. Android back: the first press closes the keyboard; the next leaves Search for the screen it was opened from; the query is kept for the next visit (`navigation.md` §6.2 step 10; `screens/search.md` §11).

**Desktop**
1. Press `⌘K` (or `/` outside a text field) → O-SEARCH palette, input focused. Or click the sidebar search field (1).
2. Type `+t`. `↓/↑` moves the active result, `→/←` moves among its inline actions, `Enter` opens or runs the focused action.
3. `⌘⇧C` / `Ctrl+Shift+C` copies the active result's **non-secret** primary value (username for a login, never the password; card/account/document number; contact value). `⌘C` keeps its normal meaning. A password is copied with the row's **Password** action (→ then Enter). **0 clicks.**
4. `⌘Enter` opens `/search?q=` as a full two-pane page. `Esc` clears the query, a second `Esc` closes.

**Taps:** today 3+t (search → result → lands in the module → scroll → copy, `inventory-c.md` T5) → new **2+t** phone, **0 clicks** desktop (`⌘K`, `+t`, `⌘⇧C` for non-secret values; ↓ → Enter for the password).

**Privacy:** S1 never indexed. S3 (amounts) never indexed. S2 matches are shown masked (`•••• 4821`). S4 and note-body matches show only "Matches <field label>" / "Matches note text" while privacy is on. No query history is stored.

**Feedback:** copy per EP-COPY. Result count announced politely ("7 results").

**Edge paths**
- *No results* → "Nothing matches “q”" + "Check spelling, or try a name, bank, tag, last 4 digits or a word from a note" + (all-digit query) "Amounts aren't searchable. Try the name" + **Add “q” as a note** (prefills O-CAPTURE) + Clear search (FP-22 resolved; `screens/search.md` §9.3).
- *Store still loading* → skeleton rows. Typed input is kept and runs when the store is ready.
- *Locked* → [EP-LOCK]. The query is back after unlock when it is in the URL; **sensitive-looking queries (number-like) are kept out of the URL** and are lost on lock (`screens/search.md` §3.5; owner question **Q-S1** pending). Search itself is unavailable while locked.
- *Offline* → works fully (local index).
- *Result deleted on another device after the list rendered* → open → toast "That <type> isn't in your vault anymore", list stays (B13 fix).
- *Empty vault* → "Your vault is empty" + Add commands + "Add sample data" (FP-22 resolved; `screens/search.md` §9.2).

---

### E2 · Quick access to frequently used information
**Trigger:** opening the app for the same few things (main Gmail, net banking, PAN, the card used most).

**Phone**
1. App opens on S-HOME. Quick access shows ≤8 rows: **pinned** first (`favorite` on logins and documents, `pinned` on notes), then **recently used** (`accessedAt` / `lastUsedAt`).
2. Each row has its type's inline actions (login: Copy username · Copy password; card: Number · Expiry · CVV; document: Reveal number · Copy number; bank: Account no. · IFSC · All details). **Copy** (1).
3. Tap a row (1) → its detail.

**Desktop:** S-HOME left column = Quick access rows with the same always-visible actions (never hover-only). Click a copy action (1). Right-click → context menu repeating the row actions + Open, Edit, Pin.

**Managing pins:** open the detail → ⋯ → **Pin** (occasional). "Edit pins" on Home links to the filtered lists (**destination unspecified**, see FP-31).

**Taps:** today 2 (Passwords tab → pinned tile key, `inventory-a.md` T1 best case; only passwords) → new **1** for any pinned or recently used item.

**Privacy:** login rows show username (not sensitive, G1 #4) and never the password. Card and document rows show `•••• last4`. Note rows show "Note hidden" while privacy is on.

**Edge paths**
- *Nothing pinned or used yet* → "Pin logins, documents and notes to see them here" + shortcuts Logins, Cards, Documents.
- *Cards and bank accounts can't be pinned* (no field; FI-1) → they appear only after recent use (Q-4).
- *Rows reorder after a copy.* Copy calls `markAccessed`, so a recently used row can jump to the top between "Copy username" and "Copy password". **Flow hazard, FP-7.**
- *Pinned item deleted on another device* → row disappears on the next render. Tapping a stale row → toast "isn't in your vault anymore".
- [EP-LOCK], [EP-OFFLINE] standard.

---

### E3 · Copying passwords, card details and bank information
E3 is the union of three jobs. Each has a full flow below: **passwords → J1**, **card details → J2**, **bank details → this section** (J9 covers *sharing* bank details).

**Copy account number + IFSC (to get paid)**

*Phone*
1. If the account was recently used: on S-HOME, **Account no.** (1) ⇄ paste → **IFSC** (2) ⇄ paste. Or **All details** (1) copies the formatted block once.
2. Otherwise: **Vault** tab (1) → **Bank accounts** chip (2; skipped if Vault remembered Bank) → row action strip **Account no.** (3) → **IFSC** (4), or **All details** (3).
3. Search path: **Search** (1) `+t` "hdfc" → **Account no.** (2) → **IFSC** (3).
4. Everything else (UPI ID, customer ID, branch, MICR, SWIFT, joint holder) is in D-BANK: row tap → field **Copy**.

*Desktop:* Vault → Bank accounts chip → row actions (2–3 clicks), or `⌘K` `+t` → `→` to IFSC → `Enter` (0 clicks).

**Taps:** today 3 + swipes through the carousel (`inventory-c.md` T8) → new **1–3**, no swipes.

**Privacy:** account number S2 `•••• 1234`. No balance on Vault rows (amount rule). UPI ID (own Copy, G2 #9) and customer ID S2 inside D-BANK. "All details" copies the full, unmasked block (explicit user intent; contents defined in `screens.md` S-VAULT[bank], FP-25 resolved).

**Edge paths:** *no IFSC saved* → [EP-MISSING]. *Joint holder* only shown when stored (G1 #10), editable as an optional field (G2 #6). [EP-OFFLINE] works. [EP-LOCK] after ⇄ if hide-lock is "Immediately" (FP-3).

---

### E4 · Updating bank balances conveniently
Full flow under **J7** (bulk "Update all" with "No change"). Single-balance path:

*Phone:* **Money** tab (1) → tap the row's amount or **Edit** (2) → field starts empty with "Enter new balance" when hidden `+t` ↵ → inline "Saved · Undo". **2 taps.**
*Desktop:* Money (1) → amount (2) `+t` ↵.
Today (a) More → Money → row → type → Enter = 3 (`inventory-c.md` T2) → new **2**.

---

### E5 · Finding, previewing and sharing documents
**Trigger:** "Send my passport scan to the visa agent", or "show the insurance at the checkpoint".

**Phone**
1. Find: **Search** (1) `+t` "passport" → tap the result (2). Or Vault (1) → **Documents** chip (2) → row (3). Or the pinned row on Home (1).
2. D-DOC opens: number (copy/reveal) · expiry status · **inline file preview** with thumbnails `[front] [back]` · **Open full screen** · **Download** · **Share…**.
3. Preview: the first file shows inline at 0 extra taps. Tap **Open full screen** (3) → O-FILE-VIEWER: **Previous / Next** buttons (swipe is only an extra), zoom buttons (pinch and double-tap are extras), Download, Close. Back closes the viewer first.
4. Share: **Share…** (4) → O-SHARE (full-screen page): files included (all ticked) · expiry presets 1 h / **24 h (default)** / 7 d / 30 d / Custom · "For" (optional) · Allow download · Extra protection (password, view limit, collapsed) → **Create link** (5) → progress (encrypting → uploading; close is blocked) → result "Link ready · expires in 24 hours" · **Copy link** (6) or **Share via…** (6) → system share sheet.

**Desktop:** `⌘K` `+t` → `Enter` opens D-DOC in the split pane → preview inline → **Share…** (1) → O-SHARE dialog → **Create link** (2) → **Copy link** (3).

**Taps:** find + preview today 3–4 (`inventory-b.md` T1, detail drawer) → new **2–3**. Share today 5–6 including opening (`inventory-b.md` T5) → new **4–5** (from a pinned row: open 1 → Share 2 → Create 3 → Copy 4).

**Privacy:** number S2 on the row, the detail and the document face. One reveal covers the face and the field (B-P20 fix). Details section (holder, DOB, address) S4. The share password (S1) is never shown after creation.

**Feedback:** "Link ready" result panel. Copy link per EP-COPY (and a pasting-later warning: SH-06 clipboard clear applies). Haptic on link created.

**Edge paths**
- *Offline* → **Create link** disabled with "Needs a connection". Files not yet uploaded are unticked and disabled in O-SHARE (SH-16).
- *HEIC file* → preview panel "Preview isn't available for HEIC photos. Download to view" (no conversion promise).
- *File not cached offline* → "This file isn't available offline" on open or download.
- *Locked during upload* → [EP-LOCK]: the share is not created, and O-SHARE is gone after unlock (not in the URL). The user starts again; the notice after unlock says "RomOS locked, so the share link for Passport wasn't created" (`privacy-security.md` §7.2; G2 #2).
- *Back while encrypting/uploading* → close is blocked today. The Android back order doesn't say what Back does in that state (FP-13).
- *Share placement:* W9b shows a visible **Share…** button; the `screens.md` template puts Share in ⋯. E5 needs the visible button (FP-9).
- Capture and revoke are in **J9 / "Document lifecycle"** below.

---

## 2. Jobs J1–J16

### J1 · Copy username + password and open the site (phone) — very frequent
**Trigger:** a sign-in form on the phone (browser or another app).

**Phone, pinned or recently used login (best case)**
1. On S-HOME, Quick access row "Gmail": **Copy username** (1) ⇄ paste into the site.
2. Return to RomOS (Home is still shown; the order of recently used rows may have changed: FP-7) → **Copy password** (2) ⇄ paste.
3. **To open the site from RomOS** there is no row action. Tap the row (3) → D-LOGIN → Website **Open ↗** (4) ⇄ browser. Return → **Copy username** (5) → ⇄ → **Copy password** (6) → ⇄. If the user opens the site first, the order is: row (1) → Open (2) ⇄ → Copy username (3) ⇄ → Copy password (4) ⇄. **4 taps, 3 app switches.**

**Phone, any login**
- Search: **Search** (1) `+t` "gmail" → **Copy username** (2) ⇄ → **Copy password** (3) ⇄. To open the site: tap the result (2) → **Open** (3) → Copy username (4) → Copy password (5).
- Vault: **Vault** (1; Vault remembered Logins) → **Copy username** (2) → **Copy password** (3). Same-site logins are expanded under a section label ("amazon.in · 2 logins"), so no accordion tap.

**Desktop**
1. `⌘K` `+t` "gmail" → active row → `→` Copy username `Enter` → `→` Copy password `Enter` (or `⌘C` for the password). **0 clicks.**
   Whether the palette **stays open** after an inline copy is not specified (FP-23). It must, or the second copy needs `⌘K` again.
2. Open site: in the palette the inline actions are "Copy username → Copy password → Open". **"Open" is ambiguous** (open item vs open website, FP-1). Mouse: Home quick access row → click Copy username (1) → Copy password (2); row → D-LOGIN pane → **Open ↗** (3).

**Taps:** copy both: today 3–4 typical; username copy is missing on phone rows, so both values need the detail: tab → row → copy U → copy P = 4 (`inventory-a.md` T1) → new **2** (pinned/recent), **3** (Vault remembered) / **4** (Vault not remembered: Vault → Passwords chip → U → P), **3+t** (search). With "open site": today ~5 (tab → row → Open → U → P) → new **3** (pinned/recent: Username → Password → **Open site**, all on the row; revised, FP-1), 4 / 5 from the Vault, 4+t from search.

**Privacy at each step:** row shows name, username (not sensitive), host and health marker. The password never appears in lists. In D-LOGIN it is `••••••••` even with privacy off (G1 #3). Reveal (eye) shows it for 30 s, one value. Copy needs no reveal. Notes and custom fields in D-LOGIN are S4 (custom fields labelled like PIN/CVV are S1).

**Feedback:** "Copied username for Gmail", then "Copied password for Gmail · Clear your clipboard when you're done" (unless clearing is guaranteed). Copying the password replaces the username on the clipboard, which is why each value needs its own ⇄. Haptic on every copy. Copy writes `lastUsedAt` (existing).

**Edge paths**
- *Hide-lock "Immediately"* (LK-26): every ⇄ locks the vault. On return: S-LOCK → tap field (1) `+t` → **Unlock** (2) → the same screen (Home or `/search?q=gmail`), then the next copy. J1 becomes 2 + 2×2 = **6 taps + 2 password entries**. Verified: `lib/vault/auto-lock.ts` locks at once when the grace period is 0. See FP-3.
- *Clipboard cleared before paste* (slow site, 30 s): only when clearing is guaranteed. The user copies again (1 tap). Clearing behaviour depends on owner decision SF-3 (orchestrator ruling D-1).
- *Login has no username / no URL* → [EP-MISSING]: Copy username disabled "No username saved"; Open hidden in D-LOGIN.
- *Unsafe URL* → "This link can't be opened safely. Edit it to fix." (PW-12, kept).
- *Weak/reused password* → the health marker is on the row, and the D-LOGIN alert section is expanded. It doesn't block copying.
- *Privacy on vs off* → no difference for J1 (S1 is masked either way).
- *Android back* from D-LOGIN → the list or Home it came from, scroll restored.
- *Offline* → works. `lastUsedAt` write queues for sync.
- *Sync conflict* (password changed on desktop a minute ago) → the store holds the merged item. The row copies whatever is current. No special path.

---

### J2 · Copy card number + expiry + CVV at checkout — frequent
**Trigger:** a payment page on the phone.

**Phone, recently used card**
1. S-HOME Quick access card row, action strip on its second line: **Number** (1) ⇄ paste.
2. **Expiry 12/28** (2) ⇄ paste. (The expiry is visible on the row, so reading it is also fine.)
3. **CVV** (3) ⇄ paste.

**Phone, any card**
1. **Vault** (1) → **Cards** chip (2; skipped if Vault remembered Cards) → kind chips All · Credit · Debit (All by default, both sections expanded) → card row → **Number** (3) → **Expiry** (4) → **CVV** (5).
2. Search: **Search** (1) `+t` "regalia" or the last 4 → **Number** (2) → **Expiry** (3) → **CVV** (4).
3. From D-CARD (if open for other reasons): Number · Expiry · CVV · Name on card each have Copy, plus **Copy summary**.

**Desktop:** `⌘K` `+t` → `⌘C` (number) → `→` Expiry `Enter` → `→` CVV `Enter`. **0 clicks.** Mouse: Vault → Cards → three row buttons = 4–5 clicks.

**Taps:** today credit 3 taps + k carousel swipes, **expiry not copyable**; debit 5 taps + swipes (`inventory-c.md` T4) → new **3** (recent) · **4** (Vault remembered) / **5** (not remembered) · **4+t** (search). No swipes. Expiry copy now exists for credit cards (CRD-05 / C-U11 fix).

**Privacy at each step:** row shows bank, nickname, `•••• 4821`, kind, expiry (not sensitive) and status. CVV is S1: never shown in lists; `•••` in D-CARD even with privacy off; reveal is one value for 30 s. The full number is S2: in D-CARD, one reveal covers the card face and the number field. Owed and limit are S3.

**Feedback:** three copy toasts naming the field and card ("Copied CVV for HDFC Regalia"). Each copy replaces the previous clipboard value.

**Edge paths**
- *CVV or expiry not saved* (common for cards added from the Money path or by scan, which never reads the CVV) → [EP-MISSING]. **Undefined in `screens.md`** (FP-11). The strip must not shift or collapse, or the next tap lands on the wrong button.
- *Card expired* → status "Expired" on the row. Copy still works (the user may need the old number for a refund).
- *Hide-lock "Immediately"* → each ⇄ locks: 3 copies become 3 + 3 unlocks (FP-3).
- *Card not recently used* (cards can't be pinned, FI-1) → Vault or search path.
- *Many cards* → list with sections and a filter field ("Filter cards"), no carousel.
- *Offline* → works.
- *Android back* from D-CARD → Cards list.

---

### J3 · Find a document number or personal fact and copy it — frequent
**Trigger:** a government form, KYC, or a counter clerk asking "passport number?".

**Phone: passport number**
1. **Search** (1) `+t` "passport" → the document row shows `•••• 7781` with **Reveal number · Copy number**.
2. To paste: **Copy number** (2) ⇄ paste.
3. To read aloud: **Reveal number** (2) → the full number shows on the row for 30 s ("Hides in 30 s"). Re-reveal is 1 tap.
   Alternatives: Home pinned row (1); Vault (1) → **Documents** chip (2) → Identity section (expanded) → Copy (3).

**Phone: personal fact (address, DOB, PAN)**
1. **Search** (1) `+t` "address" → My details fact row → **Copy** (2).
2. Or avatar (1) → **My details** (2) → fact → **Copy** (3). Or Vault (1) → "All" view's first row **My details** (2) → Copy (3).
3. S-ME shows each fact's source document; tap **source** → D-DOC.

**Desktop:** `⌘K` `+t` "passport" → `⌘C` (0 clicks). Reveal: `→` to Reveal `Enter`. S-ME is a two-column page from the avatar menu.

**Taps:** today 3–4 + typing (`inventory-b.md` T1, collapsed groups, two separate reveals) → new **2+t** (search) · **3** (Vault remembered) / **4** (not) · **1** (pinned). Personal fact: not counted in the inventories (today it sits in Settings › Profile and Contacts, ~4) → new **2+t** / **3**.

**Privacy at each step:** document number S2 on the row and in the detail. DOB and address S4 (`••••` with the label). ID numbers on S-ME S2. A search match on an S4 field shows "Matches <field>". With privacy off, S2/S4 are shown and the reveal button is not needed.

**Feedback:** "Copied passport number for Passport". Reveal announces "Passport number shown. Hides in 30 seconds"; re-mask is announced.

**Edge paths**
- *Document has no number* ("Missing number" status) → Copy disabled with "No number saved" + the detail's alert "Add number" → F-DOC focused on Number. [EP-MISSING]
- *Several matching passports* (family members) → each row shows the holder. The owner's own documents also appear in S-ME.
- *30 s re-mask while dictating* → re-reveal is one tap (Q-7). The clipboard may also clear while a slow government form loads (SF-3).
- *Expired document* → status "Expired" and S-ME label "expired". Copy still works.
- *Privacy toggled on while a value is revealed* → **not specified** whether active reveals are cleared (FP-6). Assumed: yes.
- [EP-LOCK] re-masks. [EP-OFFLINE] works.

---

### J4 · See what needs my attention — daily
**Trigger:** opening the app.

**Phone:** S-HOME, below Quick access: **Needs you** groups in fixed order, only non-empty groups: Overdue and due today · Due in the next 7 days · Expiring soon · Coming up · Security ("Score 72 · 3 things to fix") · This device (Android permission). ≤3 rows per group + "Show all N". 0 taps to see.
- Bill rows: leading **Mark paid** control (J5).
- Expiring rows: tap → D-DOC / D-VEHICLE / D-CARD ("Expires in 12 days", no "remind me").
- Security: **Fix** → `/passwords?filter=attention` (J13) or `/settings/security`.
- Overdue count also shows as the only tab badge (Home).

**Desktop:** right column of S-HOME, same groups.

**Taps:** today 0 but incomplete (no expiring documents, `jtbd.md`) → new **0**, complete.

**Privacy:** bill amounts S3 masked. Item names shown. The security score is not sensitive.

**Edge paths:** *nothing due* → one line "Nothing needs you". *No durable dismiss* (FI-3): a group can be collapsed for the session only. *Web/PWA* → no notification promises; dates rows carry no Notify control. *Card bill with no recorded statement* → whether it appears here and what amount it shows is **not specified** (FP-24).

---

### J5 · Mark a card bill (or utility bill) paid — weekly/monthly
**Trigger:** "I just paid the HDFC card" or "electricity is paid".

**A. Card bill with a recorded statement**
*Phone:* S-HOME › Needs you › "Regalia card bill ₹ •••• 2 d late" → **Mark paid** (1). Done.
Same control on S-MONEY › Bills & dues (the single bill list) and D-CARD's Bill block.
*Desktop:* the same row in Home's right column → **Mark paid** (1).
- Stored result: the existing CRD-10 save (statement and older open ones paid, owed reduced by the amount, floored at 0).
- Feedback: the row updates in place, haptic, toast "HDFC Regalia bill marked paid · Undo" (persistent until closed, [EP-UNDO]). If the card has an autopay account, the toast also offers **Update HDFC Savings balance** (manual entry, no computed value, F7).

**B. Card bill with no recorded statement**
*Phone:* row shows the due date and "No amount yet" (assumed wording, FP-24) → **Mark paid** (1) → O-MARK-PAID bottom sheet "Record payment": Amount (prefilled from owed) · Paid on (today) · **Also set amount owed to ₹0** (on when the amount ≥ owed: owner decision G2 #4) → **Save** (2).
If owed is unknown, type the amount `+t`.
*Desktop:* **Mark paid** (1) → popover → **Save** (2).
- Stored result: exactly today's "Add bill + Already paid" save (CRD-12), plus CRD-11's save when the checkbox is on. Nothing new is stored (README UI-composition ruling).
- Feedback: as in A.

**C. Utility bill (Reminder of type bill)**
S-HOME › Needs you → **Mark paid** (1). A recurring bill advances: toast "Next one is due 4 Jan · Undo". Non-recurring: moves to Completed (collapsed in Money › Bills & dues) when the user next opens the list; until then it stays in place struck through.

**Follow-up "Update <account> balance"** (from the toast): **specified (revised, FP-10):** opens S-MONEY with that account's Update field open and empty ("New balance"); Back returns. +1 tap +t.

**Taps:** A: today 1 → new **1**. B: today 3+t (Add bill → type → Already paid → Save) and owed is left unchanged (B18), so clearing owed is another 1–2 taps on the card page → new **2** (or 2+t). C: today 2 from the Bills & Dates module (`inventory-b.md` T3) → new **1** from Home.

**Privacy:** amounts S3 on rows and in the sheet. With privacy on, the prefilled amount field in O-MARK-PAID is **masked and starts as `₹ ••••`**. It reveals on the eye button or when the user types a replacement (R-PRIV §3.7). Focus doesn't reveal it.

**Edge paths**
- *Wrong row tapped* → Undo ([EP-UNDO], no deadline for mark paid). The row stays in place with "Paid · Undo" until the user leaves the screen (revised, FP-8).
- *Undo after a balance changed* (SMS update in between) → "Can't undo. A balance has changed since then."
- *Android back in O-MARK-PAID* → closes the sheet, nothing saved. A dirty sheet (amount edited) → "Discard draft?" (neutral).
- *Locked with the sheet open* → [EP-LOCK]: the sheet is gone after unlock, nothing saved.
- *Offline* → works (local), syncs later.
- *Card with no statement day or due day* → no bill status; D-CARD says "Add both days to see bill status".
- *Paying the card doesn't change the bank balance* (F7). The toast's optional follow-up is the only link. No automatic deduction.

---

### J6 · Check how much money I have — frequent
**Trigger:** "Can I afford this?"

**Phone**
1. S-HOME money line: "Net after card dues ₹ ••••" · "Updated 3 days ago" · **Update balances**. With privacy **off**: the amount is visible, **0 taps**.
2. With privacy **on** (default): **Show amount** on the money line (1) reveals that one value while privacy stays on (FP-4 resolved). The top-bar privacy switch (1) shows every S2–S4 value **on this device only** (G2 #3).
3. Detail: tap the line or **Money** tab (1) → S-MONEY headline + breakdown "In accounts, wallets and investments" − "Owed on cards" + per-section rows.

**Desktop:** Home right column money line, or Money in the sidebar (1).

**Taps:** today ~3 (More → Money → per-page eye, which resets on navigation; `inventory-c.md` T1) → new **0** (privacy off) · **1** (Home money line: Show amount, privacy stays on; revised, FP-4) · **2** (Money tab + Show amount on one account row).

**Privacy:** S3 everywhere, including derived figures (utilisation %, totals). No per-page eye (RM-4).

**Edge paths:** *no money items* → "Add a bank account or wallet to see your money in one place" + Add. *No credit cards* → the label stays "Net after card dues" with a single breakdown line. *Stale balances* → "Updated N days ago" never resets after confirming balances unchanged (FP-15). *SMS update arrived* (Android) → toast "N balances updated from SMS · View".

---

### J7 · Update all balances in one go, incl. "No change" (E4) — weekly
**Trigger:** "I've just looked at my bank apps."

**Phone**
1. S-HOME money line → **Update balances** (1). (Or Money tab (1) → **Update all** (2).)
2. S-MONEY-UPDATE: one row per bank account, credit card (amount owed), wallet, cash and investment: name · "was ₹ •••• · 3 d" · **New value** field · **No change**. Sticky footer: "Net after card dues ₹ ••••" · **Done**.
3. Tap the first field (2). No autofocus on phone. `+t` new balance ↵ → row shows "✓ Saved · Undo", focus moves to the next row's field.
4. Unchanged account: **No change** (+1). It writes nothing, marks the row "Unchanged" and moves focus on. Verified in code: retyping the same value doesn't write either (`components/money/balance-input.tsx:24`, `changedAmount` returns nothing for an equal amount).
5. Repeat for each row. Leaving a field (blur), hiding the app or leaving the screen also saves a typed value (existing).
6. **Done** (3) → back to S-MONEY (or where the user came from), with a summary toast "4 balances updated".

**Desktop:** Home → **Update balances** (1) → first field (2) → `+t` `Enter` (save + next) … `Tab` reaches **No change** → `Space`. **Done** (3). `Esc` in a field cancels that field's edit.

**Taps:** today 5 for one account via Quick update (More → Money → Quick update → field → Done; `inventory-c.md` T2), and the same 5 for N accounts with Enter-to-next → new **3** for any N; "No change" = +1 tap per unchanged row on touch, **0** with the keyboard (Enter on an empty field, revised FP-16). "No change" writes nothing and the row says "Checked · no change" (verified: no existing save refreshes the date without a value change).

**Privacy at each step:** with privacy on, "was" shows `₹ ••••` and the field is empty with "Enter new balance". **Focus never reveals the old value** (R-PRIV §3.7, fixes today's reveal-on-focus). The footer total is S3. **There is no per-row reveal of the "was" value**, so with privacy on the user can't check whether a balance is "still right" without turning privacy off globally (FP-4).

**Feedback:** inline "✓ Saved · Undo" per row (no toast per row). Haptic on save. One summary toast on Done. Undo per row keeps the store's refusal rule.

**Edge paths**
- *Enter on an empty field* → **not specified** (FP-16). Recommended: equal to No change (advance, no write).
- *Invalid amount* → inline error under the field, focus stays.
- *SMS update arrives during the session* (Android) → the row's "was" changes. A later Undo may be refused ("A balance has changed since then"). An SMS update can later override a manual value (existing, `inventory-c.md` T2).
- *Locked mid-session* → values already committed (saved on blur/hide) are kept, because the hide-save runs before the lock. A value typed but not committed when the idle timer fires is lost ([EP-LOCK]). After unlock: `/money/update` renders again.
- *Android back* → saves the focused value (unmount save), then returns. No discard prompt, since every row saves itself.
- *Offline* → works. Rows sync later.
- *Nothing to update* → "Add a bank account or wallet" link.
- *Credit card owed > limit* → the existing warning is kept.
- *No change doesn't refresh "Updated 3 d ago"* (FI-4) → the Home line looks stale after a full reconcile (FP-15).

---

### J8 · Save a new important item — occasional
**Login (phone)**
1. FAB (+) on Home (1) → O-CAPTURE bottom sheet → **Login** (2) → F-LOGIN full-screen page. On S-VAULT[logins] the FAB opens F-LOGIN directly (1).
2. Website `+t` (name and category auto-filled) → Password: **Paste** (3) or **Generate** (3) → O-GENERATOR inline → **Use this password** (4).
3. Username: personal-detail chip "Use ravi@mail.com · profile" (4/5) or the contact picker.
4. **Save login** (5/6) → D-LOGIN opens, toast "Netflix saved", haptic.

**Credit card (phone):** Vault › Cards → **Add** (1). With kind All, the form starts with Credit card / Debit card (revised, FP-17: +1 tap); with a kind chosen it opens directly. → F-CARD-CREDIT → Issuing bank (2–3) → **Scan card** (4) → O-SCAN inline panel (number + expiry; never the CVV) → CVV `+t` → **Add card** (5) → D-CARD.

**Document:** see J9 "Document lifecycle", step A.

**Desktop:** sidebar **New** (1) → popover → type (2) → form in the detail pane (or a dialog from Home) → Save.

**Taps:** login today 4–6 + typing, detail doesn't open after save (`inventory-a.md` T3) → new **4–6 + t**, detail opens. Card today ~4–5 → new ~5 (with scan). Document today 8–10 → new ~7 (see J9).

**Privacy:** password, CVV and PIN-like custom fields start masked. Typing shows characters only as typed (or via the eye). Focus doesn't reveal.

**Edge paths:** *validation* → first invalid field focused, its section opens, text errors. *Duplicate/reuse warnings* kept. *Unsaved* → [EP-DIRTY]. *"Add a bank account first"* (debit form) → F-BANK opens as the next page through the discard guard and returns (B14). *Locked mid-form* → **the draft is lost** ([EP-LOCK], FP-2). *Offline* → saves locally.

---

### J9 · Share a document (and bank details); later revoke — monthly (unranked)

#### Document lifecycle: add from the phone camera (front + back) → preview → share with expiry → later revoke

**A. Add (phone)**
1. FAB on Home (1) → O-CAPTURE → **Document** (2) → F-DOC full-screen page. (On S-VAULT[documents] the FAB opens F-DOC directly: 1.)
2. **Type** comes first because it drives the fields (interaction-rules §5.2): Type select (3) → "Passport" (4).
3. Files: **Take photo** (5) ⇄ camera (rear) → capture the front → back in F-DOC, upload row with progress. **Take photo** (6) ⇄ camera → capture the back. The camera takes one shot per launch (FILE-01; platform behaviour, unchanged).
4. Before saving, the file list shows thumbnails with move earlier, remove and preview (FILE-04); help text "Add the front and back. The first file shows first."
5. Number `+t` (required for passport) with personal-detail suggestions. Expiry date. "Show as expiring … before" (sets the Home window; **not** a notification).
6. **Save document** (7) → D-DOC opens with the inline preview of the front, toast "Passport saved", haptic. (Or **Save and add another**.)

**B. Preview** (inside D-DOC): front shows inline; thumbnails [front] [back] (tap = switch the inline frame); **Open full screen** (1) → O-FILE-VIEWER with Previous/Next buttons.

**C. Share with expiry:** D-DOC → **Share…** (1) → O-SHARE: both files ticked · expiry **24 h** default (tap 7 days = +1) · For: "Visa agent" `+t` · Allow download → **Create link** (2) → "Link ready · expires in 24 hours" → **Copy link** (3) or **Share via…** (3).

**D. Later revoke**
*Phone, browse:* Vault (1) → chip row: **Shared links** is the last chip and off-screen at 375, so **All types** (2) → **Shared links** (3) → Active tab → row "Passport · Visa agent" (4) → D-SHARE → **Revoke link** (5) → O-CONFIRM "Revoke link for Passport? Visa agent will lose access immediately. The link stays in History." Cancel is focused → **Revoke link** (6).
*Phone, from the document:* D-DOC → **Sharing · 1 active link** section → **Manage** → `/shared?id=` D-SHARE → Revoke (T2). ~5–6 from Home.
*Phone, search:* Search (1) `+t` "visa agent" (recipient is indexed) → share row (2) → **Revoke link** (3) → confirm (4).
*Desktop:* `⌘K` "visa" → `Enter` → D-SHARE pane → Revoke → confirm (2 clicks).

**Taps:** add today 8–10 + typing (`inventory-b.md` T2) → new **~7 + t**. Share today 5–6 → new **4–5** incl. opening. Revoke today 5 (`inventory-a.md` T7) → new **4+t** (search) · **5** (Vault remembered on Documents: doc → Sharing link row → D-SHARE Revoke → confirm) / **6** (not remembered). Revised (FP-14): D-DOC's Sharing section is expanded when links are live and each link row opens D-SHARE directly; still not shorter than today, because Revoke stays in one place (R-DEST).

**Privacy:** the number is S2 in F-DOC once saved (the field starts masked in edit mode). Thumbnails and preview are files, not masked classes. They follow the screen, and R-PRIV §3.12 (FLAG_SECURE / app-switcher blur) is deferred. The share password is S1. The recipient sees the number masked with reveal + copy in S-SHARE-VIEWER.

**Feedback:** upload progress per file; "Passport saved"; "Link ready"; on revoke: toast "Link revoked · moved to History" with **no undo**, and the consequence is stated in the confirm (R-DEST T2).

**Edge paths**
- *Hide-lock "Immediately" + camera launch* → the app is hidden while the camera is open. If the Capacitor WebView reports `hidden`, the vault **locks during capture** and F-DOC (with the first photo) is lost after unlock ([EP-LOCK]). Unverified on device; see FP-3.
- *Upload fails* (size > 25 MB, unsupported type, storage full, network) → the upload row shows the specific error + Retry/Remove (FILE-05/06). Save is allowed. Files not yet uploaded are excluded from sharing.
- *Offline add* → saves locally. Uploads are deferred (inferred, FILE-05). **Create link** and **Revoke** are disabled with "Needs a connection". Shared links shows "Link status can't be checked offline".
- *HEIC from the gallery* → uploads, but preview says "Preview isn't available for HEIC photos. Download to view".
- *Unsaved photos and Back* → O-DISCARD "Discard changes to Passport?" (it also discards uploaded files; the copy should say so).
- *Back while encrypting/uploading the share* → close is blocked. Back's behaviour is not specified (FP-13).
- *Back on O-CONFIRM* → closes it **without revoking** (R-DEST).
- *Revoke fails* → inline error + "Try again" in the confirm. A revoke that is stored locally but not yet confirmed is retried every 60 s with the one-time toast "A revoked link is still active" (SH-10).
- *Document edited after sharing* → D-SHARE row "Edited after sharing · recipient sees the earlier version".
- *Document deleted while shared* → the T1 undo toast names the cascade ("Deleted Passport. Its 1 share link was revoked").
- *Delete one file (e.g. a blurry back photo)* → D-DOC preview → Delete file → O-CONFIRM (T2) "Delete passport-back.jpg? It's removed from Passport for good." Cancel focused.

#### Share bank details
*Phone:* Vault (1) → **Bank accounts** chip (2) → row (3) → D-BANK **Share details** (4) → system share sheet. Or copy the block from the row: **All details** (3).
Today: More → Bank Accounts → swipe → Share = 3 + swipes (`inventory-c.md` T8) → new **4** (share sheet) / **3** (copy block). **+1 tap** for the share-sheet path; no swipes.
The shared text is the block defined in `screens.md` S-VAULT[bank]: bank, holder, account no., IFSC, branch, and **the UPI ID when stored** (G2 #9; today's text has no UPI). FP-25 resolved.

---

### J10 · Find something vaguely remembered — frequent
**Trigger:** "the insurance for the car", "that Wi-Fi password", "the electricity bill", "my mutual fund", "the PDF called rc-front".

**Phone**
1. **Search** (1) `+t` any remembered word. Every token must match; accent-insensitive; numbers ignore spaces and dashes; **full card/account/document numbers match** (displayed masked).
2. Results now include the types today's search skips:
   - **Reminders / bills** ("electricity") → Bills group (Money), row with **Mark paid** inline.
   - **Holdings** ("mutual fund", "paytm") → Money group: name and kind only, **never the amount**.
   - **File names** ("rc-front") → the owning document or vehicle paper, labelled "Matches file name".
   - **Vehicle** ("car insurance") → the vehicle (policy number S2 masked) and the vehicle paper "Swift · Insurance".
   - **My details** ("blood group", "address") → fact row with Copy.
   - **Note text** ("wifi") → "Wi-Fi home · Matches note text" (privacy on).
3. Act inline (2) or open (2).
4. *Wi-Fi password inside a note:* open the note (2) → with privacy on, content shows "Note hidden · **Show note**" (3) → read, or **Copy text** (3/4), which copies the whole note body (FP-19).
5. Narrow with a type chip (+1). `type=` goes into the URL.

**Desktop:** `⌘K` `+t` → `↓` → `Enter`. "See all results" with `⌘Enter`.

**Taps:** today 3+t when the type is indexed; **reminders, holdings and file names return nothing** (`inventory-c.md` T5, SHELL-14) → new **2+t** for all of them.

**Privacy:** S1 and S3 never indexed. S2/S4 matches masked or "Matches <field>". Notes: titles shown, bodies only as "Matches note text" while privacy is on (G1 #5).

**Edge paths:** *no results* → [EP-NORES] with "Add “q” as a note". *A remembered amount* ("the ₹4,500 bill") finds nothing by design, and the hint doesn't explain that (FP-22). *Typo* → no fuzzy matching (existing engine rules). *Locked* → `?q=` survives unlock.

---

### J11 · Privacy toggle and one-at-a-time reveal — constant
**Trigger:** "Someone's next to me", or "I'm alone and want to see numbers."

**Toggle (phone and desktop)**
1. Top bar (phone) / content header (desktop): eye + state label "Hidden" / "Shown". Tap (1).
2. Effect, immediately and without reload, on the current screen and every other one: privacy **on** masks S2–S4 everywhere (rows, details, card faces, search, Home, Money, forms, %), privacy **off** shows S2–S4. **S1 stays masked either way.**
3. Live region: "Privacy on: numbers and amounts hidden. Passwords always stay hidden." / "Privacy off: numbers, amounts and personal details shown. Passwords and CVVs stay hidden."
4. Also: palette command "Turn privacy on/off"; Settings › Privacy switch (same preference, with the full explanation).
- **Per device** (owner decision G2 #3): a device-local preference, **on** for a device that has never set it. Turning it off at the desk leaves the phone private. The synced `maskByDefault` is no longer used by the UI (`privacy-security.md` §2). FP-5 resolved.

**One-at-a-time reveal**
1. In D-CARD: **Show card number** (1) → the field **and the card face** show the full number, with "Hides in 30 s".
2. Then **Show CVV** (2). By G1 #3 ("one-at-a-time reveal") the card number **should re-mask** at this point. `interaction-rules.md` §6 says only "reveals one value" and doesn't state that a second reveal re-masks the first (FP-6).
3. Re-mask triggers: 30 s · closing the detail · navigation · lock · app hidden. Re-reveal is 1 tap.
4. Copy works at every step without revealing.

**Taps:** toggle today 1 (but inconsistent: passwords ignore it, per-page eyes) → new **1**, consistent. Reveal 1 → 1.

**Edge paths:** *Toggling privacy on while values are revealed* → assumed to clear all reveals (unspecified, FP-6). *Editing a hidden value* → the field starts masked; typing replaces it; focus doesn't reveal. *Notes with privacy on* → "Show note" per open (an accepted trade-off). *Screenshots/agents* → QA always with privacy on. *Offline* → the toggle works locally and syncs later.

---

### J12 · Make sure I can get back in (recovery key, backup) — rare
**Recovery key (phone):** avatar (1) → **Settings** (2) → **Security** (3) → Recovery key **Create** / **Regenerate** (4) → password `+t` → (regenerate: O-CONFIRM T2 "Your old key stops working" (5)) → S-RECOVERY-KEY: key in groups · **Copy** · **Download** · **I've saved it** → confirm group N `+t` → done.
**Backup:** avatar (1) → Settings (2) → **Data & backup** (3) → **Export backup** (4) → O-EXPORT: password `+t` → sync → progress → "vault-2026-12-04.vaultbackup saved with N items and M files".
**Prompt:** Home › Needs you › Security shows "No recovery key" → **Fix** → `/settings/security` (1 tap).
**Desktop:** sidebar Settings (1) → Security / Data & backup (2) → action (3).

**Taps:** today ~4 each (More → Settings → Security → Create key; `inventory-a.md` T8, uncounted) → new **4** each. Revised (FP-21): Security now has an "Export a backup" link next to the recovery key (the function stays in Data & backup), and the permanent "Last backup: unknown" line is dropped (FI-5).

**Privacy:** the recovery key is S1. Shown only on S-RECOVERY-KEY; copy warns about the clipboard.

**Edge paths:** *offline* → export runs "sync first", so it is limited offline (existing behaviour; not re-verified). *Lock during S-RECOVERY-KEY* → the step is held across auto-lock (LK-12, kept). *Back on the T2 confirm* → cancel.

---

### J13 · Fix weak or reused passwords — monthly
**Phone:** S-HOME › Security "3 weak · 1 reused" → **Fix** (1) → S-VAULT[logins] `?filter=attention` → row (2) → D-LOGIN alert "Reused in 1 other login" → **Update saved password** (3) → F-LOGIN (edit) → **Generate** (4) → **Use this password** (5) → **Save login** (6) → back to D-LOGIN, toast. The user changes it on the real site separately.
**Desktop:** the same with the list-detail split (5–6 clicks).
**Taps:** today ~8 (no deep link to the filter; `inventory-a.md` T4) → new **6**.
**Privacy:** the generated password shows in O-GENERATOR while being made (S1 shown in the generator by design; masked again in the form).
**Edge paths:** *No password history* (F4): saving replaces the old password for good. The flow gives **no guidance** on the order (change on the site first, or keep the old one until then) (FP-30). *Filter clear* → "Needs attention" clear state kept. *Unsaved* → [EP-DIRTY].

---

### J14 · Capture something instantly — frequent
**Note (phone):** FAB on Home or Vault (1) → O-CAPTURE with the text field focused `+t` → **Save** (2) → toast "Note added · Open". A pasted URL becomes a link note.
**Checklist:** FAB (1) → **Checklist** (2) → lines `+t` ↵ per item → **Save** (3).
**Bill / date:** FAB (1) → **Bill** or **Date** (2) → F-REMINDER (`?new=bill` defaults) → name, date `+t` → Save (3).
**Share-in (Android / PWA):** share from another app → RomOS opens → note created automatically → toast "“X” saved · Undo" (0–1 taps). If locked, the import waits until unlock.
**Desktop:** **New** (1) → popover text field `+t` `Enter` (saves). Or `⌘K` "Add note".
**From Search/Money (phone):** no capture button there (RM-15). Search offers "Add “q” as a note" and Add commands; Money has its section Adds.
**Taps:** note today 1–2 from the Notes view, more from elsewhere; checklist 4–5 (`inventory-b.md` T7) → new **2** / **3**.
**Privacy:** S4 note content. While privacy is on, the new note's preview is hidden in lists.
**Edge paths:** *Back with text in the sheet* → "Discard draft?" (neutral). *Locked* → draft lost ([EP-LOCK]). *Duplicate shared link* → "That link is already in your vault".

---

### J15 · Manage a vehicle's paperwork — occasional
**Phone: renew insurance**
1. S-HOME › Expiring soon "Car insurance · expires in 12 days" (1) → D-VEHICLE. Or Vault (1) → All types (2) → Vehicles (3) → row (4).
2. Renewals → Insurance **Update date** (2) → F-VEHICLE with `focus=` on "Insurance valid till" → date `+t`. Policy no. and insurer are under the Insurance heading on the same form (all fields rendered: B1 fix) → **Save** (3) → D-VEHICLE.
3. Papers → Insurance slot → **Attach** (4) → file picker / camera ⇄ → F-VPAPER: Valid till (a later date syncs to the vehicle renewal) → **Save** (5).
4. Old paper: D-VPAPER → **Delete** (T2 confirm, 2 taps) or **Replace file**.
**Desktop:** the same in the detail pane.
**Taps:** today 8–10 over two surfaces, insurer not enterable for new values (`inventory-b.md` T4) → new **~5** from the Home expiring row, **~7–8** from the Vault.
**Privacy:** chassis, engine and policy numbers S2.
**Edge paths:** *No renewal dates* → "Some dates not added". *No reminders promised* (G1 #8). *Camera with hide-lock* → FP-3. *Unsaved* → [EP-DIRTY].

---

### J16 · Erase the vault (T3) and delete the account (T3) — rare, critical

#### Erase vault data
**Phone**
1. Avatar (1) → **Settings** (2) → **Data & backup** (3) → Danger zone (separated, last) → **Erase vault data** (4) → O-T3-ERASE full-screen page. Never reachable from search, commands, URLs or menus.
2. **1 · What will be erased**, counted from current data: Logins 42 · Cards 6 · Bank accounts 3 · Documents 18 · Notes 37 · Bills & dates 12 · Vehicles 1 · Wallets & investments 5 · **Files 47** (document files + vehicle papers + reminder attachments: B6 fix) · Active share links 2 "stop working" · **Kept:** profile, emails & phones, preferences.
3. **2 · Back it up first** → **Export backup** (5) → O-EXPORT on top of this page → password `+t` → **Export** (6) → progress → returns with "✓ Backup saved: vault-2026-12-04".
4. **3 · Master password** `+t` (eye available).
5. **4 · Type ERASE** `+t`. Case-insensitive, trimmed, no autocorrect, `autocomplete="off"`.
6. **Erase 124 items and 47 files** (7). Disabled until 3 and 4 are valid. Destructive styling only here.
7. End state: "Your vault is empty. Your profile and contacts were kept." → **Go to Home** (8) → first-run-style empty Home (see X2).
**Desktop:** sidebar Settings (1) → Data & backup (2) → Erase vault data (3) → large dialog, same single scrolling page → (Export 4–5) → **Erase …** (6).

**Taps:** today ~5 (More → Settings → Data → Erase → one "Erase everything" click; `jtbd.md` "1 click for erase") → new **5 + t** without the backup, **7 + t** with it. The path length is the same; the added cost is the deliberate password + phrase.

**Privacy:** counts are not sensitive. The password field is S1.

**Edge paths**
- *Wrong password* → inline error, typed phrase kept, button stays disabled until fixed.
- *Phrase mistyped* ("ERAS") → button stays disabled, hint "Type ERASE to confirm". Typing "erase" is accepted.
- *Android back at any step* → leaves the page = cancel. Nothing erased.
- *Back during the erase* → **not specified** (FP-13). Must be blocked with "Erasing…".
- *Export fails* → O-EXPORT failure summary. The erase isn't blocked: backup is offered, not forced.
- *Offline* → erase offline is unverified (D-6). The copy must not guess.
- *Locked while on the page* → [EP-LOCK]: the page re-renders empty after unlock (no URL state). Safe: password and phrase must be entered again.
- *Desktop:* O-EXPORT opens **on top of** the T3 dialog, which conflicts with "one overlay at a time" (FP-12). The user also types the master password twice (export, then erase).
- *Counts come from the store.* If a count can't be computed, it is omitted, never estimated (D-7).

#### Delete account (T3)
Same page pattern (O-T3-DELETE), entry **only** Settings › Data & backup › Danger zone › **Delete account** (Security no longer has it: RM-10).
1. Avatar (1) → Settings (2) → Data & backup (3) → **Delete account** (4).
2. What will be deleted: everything above + "**Nothing is kept**" + "You'll be signed out on every device" (device count only if the sessions API provides it, D-7).
3. Export backup (optional, 5–6). 4. Master password `+t`. 5. Type **DELETE** `+t`.
6. **Delete account and all data** (5 or 7) → signed out → S-LOGIN with a notice (`?signedOut=1`).
**Offline:** the final button is disabled with "Needs a connection".
**Taps:** today ~5 + t (two entry points) → new **5 + t** (one entry point).
**Edge paths:** *wrong password* → inline, phrase kept. *Back* → cancel. *Server error* → inline error, nothing deleted locally (existing behaviour assumed).

---

## 3. Cross-cutting flows

### X1 · Privacy toggle and one-at-a-time reveal with auto re-mask
See **J11**. Summary sequence on phone, privacy on:
D-DOC (Passport) → **Show passport number** (1) → face + field revealed, "Hides in 30 s" → (a) 30 s pass → re-masked, announced; or (b) **Show** on Details › DOB (2) → passport number re-masks (G1 #3; unspecified, FP-6); or (c) Back → re-masked; or (d) app hidden → re-masked; or (e) top-bar switch to "Privacy off" (1) → S2–S4 visible on every screen **of this device only** (G2 #3), S1 still masked.

### X2 · First run: empty vault
1. S-LOGIN: temporary password `+t` → **Sign in** (1) → S-LOGIN-SETUP: new sign-in password + confirm `+t` → **Continue** (2).
2. Gate `needs-setup` → S-SETUP: master password + confirm + strength `+t` → **Create vault** (3).
3. S-RECOVERY-KEY (can't be skipped): **Copy** or **Download** (4) → **I've saved it** (5) → enter group N `+t` → **Confirm** (6).
4. S-HOME empty-vault state: welcome block "Add your first…" **[Login] [Card] [Document] [Note]** + "or add sample data" (→ Settings › Data & backup › Add sample data). The tab bar is visible. Quick access, Needs you and the money line are replaced by the welcome block.
5. First item: **Login** (7) → F-LOGIN → save → D-LOGIN → Back → Home now shows the welcome block (or Quick access with the new item as recently used: **transition not specified**; assumed: the welcome block stays until the vault has, e.g., 3 items, then Quick access takes over).
- Vault: every type chip shows "0" and its own empty state. Money: "Add a bank account or wallet to see your money in one place". Search zero state: commands only (FP-22).
- **Taps:** unchanged from today (~6 + typing to reach Home). Then 1 tap to the first form.
- **Edge paths:** *lock during setup* → the recovery-key step is held across auto-lock (LK-12). *Offline first run* → S-UNAVAILABLE "offline" + Try again (the vault needs the server the first time; existing). *Back on S-SETUP* → exits (gate rule LK-16).

### X3 · Unlock after auto-lock and return to where the user was
**Phone**
1. Idle timeout or app hidden → S-LOCK replaces the shell. No tab bar. Reveals reset.
2. The password field already has focus and the keyboard is up (G2 #1; RM-17 withdrawn) `+t` → **Unlock** (1) (or ↵).
3. The same URL renders: list + filter (`?filter=`, `?q=`), open detail (`?id=`), edit form (`&edit=1`, **reloaded from stored values; edits lost**). Lost: scroll position, open sheets (capture, mark paid, share, filters), the upload queue, drafts of new items (`?new=1` reopens empty), reveal state (intended). When something dirty was lost, a notice says so (`privacy-security.md` §7.2).
4. A deep link (notification) that arrived while locked is held and restored after unlock.
**Desktop:** autofocus on the field `+t` ↵ (0 clicks). Same restoration. Lock is broadcast to every tab (LK-27).
**Taps:** today 1 + t (autofocus; `inventory-a.md` T6) → new phone **1 + t** (G2 #1), desktop **0–1 + t**.
**Edge paths:** *wrong password* → inline, field cleared. *Rate limit* → "Too many attempts. Try again in 24 s" (with the reason). *Forgot* → S-RECOVERY → Back returns to S-LOCK. *Offline* → "Offline. You can still unlock" (cached keys). *Session revoked while locked* → after unlock, S-SESSION-ENDED. *Unsynced changes* survive the lock (store, not UI state).

---

## 4. Summary table

Phone taps from S-HOME unless noted. "Today" from the inventories (estimates); "New" are design estimates. `~` = my estimate where the inventories give no count.
Confidence = how sure the new count is: **H** the steps are fully defined in screens.md; **M** one step depends on an unspecified detail; **L** depends on an open question or unverified platform behaviour.

| Experience / job | Today | New | Delta | Confidence |
|---|---|---|---|---|
| E1 Search and act on a result | 3+t | 2+t (desktop 0 clicks) | −1 | H |
| E2 Quick access copy (pinned/recent) | 2 (passwords only) | 1 (any type) | −1 | H |
| E3 Bank details (number + IFSC) | 3 + swipes | 1–3 | −0 to −2, no swipes | H |
| E4 Single balance update | 3 | 2 | −1 | H |
| E5 Find + preview a document | 3–4 | 2–3 | −1 | H |
| E5 Share a document (incl. opening) | 5–6 | 4–5 | −1 | H (Share… in the primary block, FP-9 resolved) |
| J1 Copy username + password | 4 (both need the detail) | 2 pinned/recent · 3 Vault remembered / 4 not · 3+t search | 0 to −2 | H (order frozen, FP-7 resolved) |
| J1 … and open the site | ~5 | **3** pinned/recent · 4 / 5 Vault · 4+t search | −1 to −2 | H (inline Open site, FP-1 resolved) |
| J1 with hide-lock "Immediately" | n/a (breaks) | 6 + 2 unlocks | — | L (FP-3) |
| J2 Number + expiry + CVV | 3 + swipes, expiry manual (credit) · 5 + swipes (debit) | 3 recent · 4 Vault remembered / 5 not · 4+t search | −0 to −2, no swipes, expiry copyable | H (missing values specified, FP-11) |
| J3 Passport number copy | 3–4 + t | 2+t search · 3 Vault remembered / 4 not · 1 pinned | 0 to −2 | H |
| J3 Personal fact (address, DOB) | ~4 | 2+t · 3 | −1 to −2 | H |
| J4 What needs me | 0 (incomplete) | 0 (complete) | 0 | H |
| J5 Card bill paid, statement recorded | 1 | 1 | 0 | H |
| J5 Card bill paid, no statement | 3+t, owed unchanged (+1–2 to clear) | 2 (or 2+t) | −1 to −3 | H (G2 #4 default) |
| J5 Utility bill paid | 2 | 1 | −1 | H |
| J6 Check money (privacy on) | ~3 | 1 (Show amount on Home) · 2 per account (Money) | −1 to −2 | H (single-value reveal, FP-4; per-device privacy, G2 #3) |
| J7/E4 Update all balances (any N) | 5 | 3 (+1 per No change on touch, 0 by keyboard) | −2 | H (FP-16 resolved; No change writes nothing, FP-15) |
| J8 Add a login | 4–6 + t | 4–6 + t, detail opens | 0 | H |
| J8 Add a credit card | ~4–5 | ~5 (with scan; +1 from kind All) | ~0 | H (FP-17 resolved) |
| J8/E5 Add a document, camera front + back | 8–10 + t | ~7 + t | −1 to −3 | L (camera + hide-lock, FP-3) |
| J9 Revoke a share | 5 | 4+t search · 5 / 6 browse | −1 to +1 | H (path defined, FP-14) |
| J9 Share bank details | 3 + swipes | 4 share sheet · 3 copy block | +1 / 0, no swipes | H (block defined incl. UPI, G2 #9) |
| J10 Vague search incl. reminders, holdings, file names | 3+t (those types: no result) | 2+t | −1, and now possible | H |
| J11 Privacy toggle | 1 (inconsistent) | 1 (consistent) | 0 | H |
| J11 Reveal one value | 1 | 1 (auto re-mask, pauses on focus) | 0 | H (one-at-a-time rule, FP-6 resolved) |
| J12 Recovery key / backup | ~4 / ~4 | 4 / 4 | 0 | H |
| J13 Fix a weak password | ~8 | 6 | −2 | H |
| J14 Quick note / checklist | 1–2 / 4–5 | 2 / 3 | 0 / −1 to −2 | H |
| J15 Renew insurance + attach paper | 8–10 | ~5 from Home · ~7–8 from Vault | −2 to −5 | M |
| J16 Erase vault (T3) | ~5, one click to confirm | 5+t (7+t with backup) | 0 path, +safeguards (intended) | M (offline D-6; FP-12 resolved: page, Export the only dialog) |
| J16 Delete account (T3) | ~5+t | 5+t | 0 | H |
| X3 Unlock after auto-lock | 1+t | 1+t phone · 0–1+t desktop | 0 | H (G2 #1) |
| X2 First run to Home | ~6+t | ~6+t | 0 | H |

**Reading the table:** the biggest gains are where retrieval used to need a module + detail (J1 username and site, J2 expiry, J3, J10) and the multi-surface jobs (J5 without a statement, J13, J15). Phone unlock is unchanged (autofocus kept, G2 #1). Revoke and bank-share are not shorter. Vault paths cost one more tap when the Vault last showed another type (critique 4.9). *Revised 02b.*

---

## 5. Flow problems found

Severity: **High** = blocks or seriously slows a very frequent/frequent job, or risks data loss or a privacy leak. **Medium** = adds friction or ambiguity to a frequent/weekly job, or leaves a state undefined. **Low** = polish or occasional jobs.
Category tags: `[swipe]` swipe-only step · `[hidden]` frequent action behind More/collapse/detail · `[state]` missing state · `[R-PRIV]` / `[R-DEST]` conflict · `[unclear]` unclear or inconsistent in screens.md · `[hazard]` interaction hazard.

**Swipe-only check result:** the architecture has **no swipe-only navigation step** in any flow. Carousels are gone, the file viewer has Previous/Next and zoom buttons, sheets have Close, and the type-chip row has "All types". The one residual risk is FP-18.

| # | Sev. | Tag | Where | Problem | Recommendation |
|---|---|---|---|---|---|
| **FP-1** | High | `[hidden]` `[unclear]` | J1 · `interaction-rules.md` §3 login row · `navigation.md` §2.4 | "Open website" is not a row action, so J1's copy-and-open needs the detail (+2 taps). The inventory already flagged the missing copy+open combination (`inventory-a.md` T1). The palette's inline action "Open" is ambiguous (open item or open website). | Give logins with a URL a third inline action **Open** (phone: second-line action strip like cards, so all stay 44 px). Rename the palette action **Open site** and keep `Enter` = open item |
| **FP-2** | High | `[state]` | EP-LOCK, all forms and sheets · `screens.md` "Locked: the gate replaces the shell. Reveals reset." | Verified: the gate unmounts the app while locked (`vault-gate.tsx:83-84`). Unsaved forms, open sheets (O-MARK-PAID, O-SHARE in progress, O-CAPTURE), upload queues and new-item drafts are silently lost on auto-lock. `screens.md` says only "Reveals reset". Long forms (F-VEHICLE, F-DOC with photos) are hit hardest. | State the behaviour in `screens.md` and `navigation.md` §8. At least tell the user after unlock: "RomOS locked, so unsaved changes to <item> were discarded" (in-memory flag; item title only). Whether to keep drafts across lock is a security trade-off, so it goes to the owner. Don't persist plaintext drafts |
| **FP-3** | High | `[state]` `[hazard]` | J1, J2, E5/J8 camera, J9 "Share via…", J15 attach | With "Lock when hidden: Immediately", every app switch locks the vault (verified: `lib/vault/auto-lock.ts` fires at once when the grace is 0). Copy → switch → paste becomes copy → switch → paste → unlock → copy. The **camera and file picker** may also hide the WebView, locking mid-capture and losing F-DOC (unverified on device). No flow mentions it. | P5 verify on Android: does the camera/file chooser/share sheet set `visibilityState = hidden` in the Capacitor shell? In Settings › Security, make the "Immediately" option say what it does ("Switching apps to paste a password will lock RomOS"). Recommend a non-zero default grace. No logic change |
| **FP-4** | High | `[R-PRIV]` `[hidden]` | J6 Home money line, S-MONEY headline and rows, S-MONEY-UPDATE "was" values | No per-value reveal is specified for S3 aggregates or Update all rows. R-PRIV §3.4 makes per-value reveal the standard way to see one value. With privacy on (default), J6 (frequent) and "No change" (E4) need the global toggle. That is a frequent action that needs more exposure than it should. | Add an eye "Show <value>" to the Home money line, the Money headline, each Money row amount and each Update all "was" value. One at a time, 30 s re-mask, like every other reveal |
| **FP-5** | High | `[R-PRIV]` `[unclear]` | J11 privacy toggle · SHELL-17 / ST-19 "synced" | Privacy mode is the **synced** preference `maskByDefault`. Turning it off at the desk also turns it off on the phone in a public place. No flow or label says so. R-PRIV §3.3 requires the label to say exactly what it does. | Owner decision: accept and state it ("Shown on all your devices") in the toggle's announcement and Settings › Privacy copy, or ask for a later device-local override (a data/logic change: future improvement). Don't hide it |
| **FP-6** | Medium | `[R-PRIV]` `[unclear]` | J3, J11, X1 · `interaction-rules.md` §6 | G1 #3 says "one-at-a-time reveal". The rules say a reveal "reveals one value" but don't say whether a second reveal re-masks the first, or whether turning privacy **on** clears active reveals. Document rows have a reveal each, so a list could show several revealed numbers. | Specify: one active reveal per screen (a new reveal re-masks the previous one, list rows included); turning privacy on or locking clears every reveal; turning privacy off doesn't reveal S1 |
| **FP-7** | Medium | `[hazard]` | J1, J2, E2 on S-HOME Quick access and the S-SEARCH zero state | Copy calls `markAccessed` (K16), and "recently used" is sorted by `accessedAt`. The first copy can move the row to the top, so the thumb's second tap (Copy password, Expiry) lands on a different item. | Freeze Quick access and zero-state order while the screen is visible. Re-sort on the next visit or focus |
| **FP-8** | Medium | `[hazard]` | J5 on S-HOME Needs you, S-MONEY Bills & dues | Mark paid removes the row from "Overdue" (or moves it). The next row shifts under the thumb, inviting a second wrong tap. | Keep the row in place, struck through, with "Paid · Undo" until the user leaves the screen |
| **FP-9** | Medium | `[unclear]` `[hidden]` | E5 · D-DOC | W9b shows a visible **Share…** button ("primary for E5"). The `screens.md` template puts Share in ⋯ ("⋯ Pin/Favourite, Share, Download, Delete"). E5 is a top-5 experience, so sharing must not sit behind ⋯. | `screens.md` D-DOC: list **Share…** and **Open full screen / Download** in the primary block. Keep ⋯ for Pin, Download all, Delete |
| **FP-10** | Medium | `[unclear]` | J5 follow-up · O-MARK-PAID | "Afterwards the toast offers 'Update <autopay account> balance' → opens that account's balance field". Which screen? From Home this is a navigation away from Home; from D-CARD, to another object. | Define: navigate to S-MONEY with that account row's field active and empty ("Enter new balance"); Back returns. No prefill unless Q-2 says so |
| **FP-11** | Medium | `[state]` | J1, J2, E3, J3 row actions | No defined state for a missing value on a row action (no CVV: the scanner never reads it; no expiry; no username; no URL; no IFSC; document without a number). If the strip collapses, the next button shifts under the thumb. | Keep the button in place, disabled, with the reason as its accessible name ("No CVV saved for HDFC Regalia"). The detail shows "Add CVV" in its alert area. Add this to `interaction-rules.md` §3 |
| **FP-12** | Medium | `[R-DEST]` `[unclear]` | J16 · `interaction-rules.md` §7.3 step 2 vs §1.5 | "Export backup opens O-EXPORT on top of this flow": on desktop that is a dialog over the T3 dialog, breaking "one overlay at a time". The user also types the master password twice. | Desktop: render T3 as a page inside the Settings pane (not a dialog), so O-EXPORT is the only dialog. Or run the export inline as a step section of the T3 page |
| **FP-13** | Medium | `[state]` | Android back order (`navigation.md` §6) during O-SHARE encrypting/uploading, O-EXPORT, O-RESTORE, T3 in progress, unlock in progress | Close is blocked during these operations today, but Back's behaviour isn't specified. Back could leave the page mid-erase or mid-upload. | Add a step to the back order: "busy operation: Back does nothing and announces '<Creating link / Erasing>… please wait'". Same for Esc on desktop |
| **FP-14** | Medium | `[hidden]` | J9 revoke | Revoke isn't shorter than today (5–6 vs 5) because Shared links is the last chip (off-screen at 375 → All types sheet), and D-DOC's Sharing section goes through "Manage → /shared?id=". | In D-DOC, expand the Sharing section when links are live, and make each link row open D-SHARE directly (1 tap). Revoke stays only in D-SHARE (R-DEST "one place"). Search by recipient already gives 4+t |
| **FP-15** | Medium | `[state]` | J7/E4 · Home money line "Updated 3 days ago" | "No change" writes nothing (FI-4), and retyping the same value doesn't write either (verified: `balance-input.tsx:24`). After a full reconcile, Home still says "Updated 3 days ago", which tells the user their reconcile didn't count. | Word the age honestly ("Last changed 3 days ago"). In Update all, show "Checked" per row for the session and summarise on Done ("4 checked, 2 changed"). FI-4 stays the real fix |
| **FP-16** | Medium | `[unclear]` | J7 · S-MONEY-UPDATE | With privacy on, every field starts empty. What `Enter` does on an empty field isn't specified (nothing? an error? advance?). | Enter on an empty field = No change (advance, no write). This makes keyboard reconcile one key per unchanged account |
| **FP-17** | Low | `[unclear]` | J8 · S-VAULT[cards] FAB | "On a filtered Vault view, the FAB opens that type's form directly", but the Cards view has kinds All / Credit / Debit. With All selected, which form? | With kind = All: show a two-option choice (Credit card / Debit card) as the first step of the form page. With a kind chip on: open that form |
| **FP-18** | Low | `[swipe]` | Second chip rows: Logins categories, Documents filters, Bills & dates filters (W6a, W9a) | These rows scroll horizontally at 375. O-FILTERS hosts PW-04/05 and DOC-02/03, but no visible button to open it is drawn on these views. Only the type-chip row has "All types". | Every horizontally scrolling chip row ends with a visible **Filters** button → O-FILTERS. State it as a rule in `navigation.md` §1 |
| **FP-19** | Low | `[hidden]` | J10 Wi-Fi-password-in-a-note · D-NOTE | Notes have no row copy. With privacy on, the content is hidden, so the user opens the note, taps Show note, then Copy text, which copies the whole body (not the password line). It isn't stated that **Copy text works while the note is hidden** (R-PRIV "copy never requires reveal"). | State that Copy text works while hidden. Optional: copy a single checklist line. A dedicated Wi-Fi/secret field would need new data (future improvement) |
| **FP-20** | Low | `[hidden]` | X3 unlock on phone · RM-17 / Q-6 | No autofocus on S-LOCK adds a tap to one of the most repeated actions (every auto-lock, and every ⇄ with hide-lock). | Autofocus the S-LOCK field (the screen's only purpose). Keep no-autofocus everywhere else |
| **FP-21** | Low | `[state]` | J12 · S-SETTINGS index | Recovery key (Security) and backup (Data & backup) are still in different sections (inventory friction unchanged). "Last backup: unknown" is permanent, because the store records no backup date (FI-5). | Drop the "Last backup" line (it's noise). Put an "Export a backup" link next to the recovery key in Security (link only, the function stays in one place) |
| **FP-22** | Low | `[state]` | E1/J10 · S-SEARCH | No zero state is defined for an empty vault (no pinned or recent items). The no-results hint doesn't say amounts aren't searchable, so "4500" silently fails. | Empty vault zero state: "Your vault is empty" + Add commands + "Add sample data". When the query is all digits, add "Amounts aren't searchable. Try the name" to the hint |
| **FP-23** | Low | `[unclear]` | J1/J2 desktop · O-SEARCH | Whether the palette stays open after an inline copy is unspecified. J1 and J2 need 2–3 copies from the same result. | Inline actions keep the palette open; `Enter` on the row (open) closes it |
| **FP-24** | Low | `[unclear]` | J5/J4 · card bill without a statement | Whether a card with statement/due days but no recorded statement appears in Needs you / Bills & dues, and what it shows in place of the amount, isn't specified. | Show it by due date with "No amount yet" and the same **Mark paid** (opens O-MARK-PAID). Note it in `information-architecture.md` §7.2 |
| **FP-25** | Low | `[unclear]` | J9 bank details · D-BANK "Share details", row "All details" | The content of the copied/shared block isn't defined. Today it includes the full account number and excludes UPI. | Define the block (bank, holder, account no., IFSC, branch, UPI if stored). It's copy text, not stored data, so it's allowed. Owner to confirm UPI inclusion |
| **FP-26** | Low | `[hidden]` | E4 entry on S-HOME | "Update balances" is in the money line, after Quick access (≤8) and Needs you (up to ~18 rows). On a busy day it's below the fold at 375. Money tab → Update all is always 2 taps, so it's acceptable for a weekly job. | Accept, or add "Update balances" to the Search zero-state commands (already listed) and the Money tab header (already there). No change needed beyond noting it |
| **FP-27** | Low | `[R-PRIV]` | J3 at a counter | The 30 s re-mask can hide the number mid-dictation, and the 30 s clipboard clear (when it runs) can empty the clipboard before a slow government form loads. | Keep one-tap re-reveal. Owner decisions Q-7 (re-mask time) and SF-3 (clipboard clearing) cover it |
| **FP-28** | Low | `[state]` | EP-SYNC in non-note forms | Only notes have a conflict banner. If a login is edited on two devices, the store keeps one edit and shows a toast. The user who just pressed Save may come back to a detail showing the other device's values with only a passing toast. | In the detail after save, when the store reports that the other edit won, show an inline notice in the detail header ("Your change was replaced by an edit from another device") as well as the toast |
| **FP-29** | Low | `[unclear]` | X2 first run | When the Home welcome block hands over to Quick access is not specified (after the first item? after N items?). | Welcome block stays while the vault has no logins, cards or documents. After that, normal Home with an empty-state line in Quick access |
| **FP-30** | Low | `[state]` | J13 | No password history (F4): "Update saved password" overwrites the old password for good, with no guidance on the order (change on the site first). | Add one line in the edit form when the password field changes: "Change it on the site first. RomOS doesn't keep the old password." Copy only, no data change |
| **FP-31** | Low | `[unclear]` | E2 · S-HOME "Edit pins" | "Edit pins links to the filtered lists", but there are three pin sources (logins `favorite`, documents `favorite`, notes `pinned`). Which list? | Make "Edit pins" open a short sheet listing current pins with Unpin, plus "Pin more from Logins / Documents / Notes" links |

**Not found:** no flow relies on swipe-only navigation (see FP-18 for the one risk). No flow places a destructive action next to a frequent one. No URL, search command or menu starts a T3 flow. Every T1 action has an undo (persistent, or the real 10 s deadline for deletes with files or live links, ruling D-10) and every T2 action has a named confirm.

### 5.1 Resolution status after revision 02b
| FP | Status | Where |
|---|---|---|
| FP-1 | Resolved: inline **Open site** on password rows; palette "Open" = item, "Open site" = site | `interaction-rules.md` §3; `navigation.md` §2.4 |
| FP-2 | **Resolved (G2 #2):** discard on lock, honest Settings line, notice after unlock | `privacy-security.md` §6–§7 |
| FP-3 | Partly: honest "Immediately" wording; P5 device check = **owner question** | `screens.md` S-SET-SECURITY; `rationale.md` §9 |
| FP-4 | Resolved: single money values can be shown while privacy is on | `interaction-rules.md` §6 |
| FP-5 | **Resolved (G2 #3):** per device, device-local preference, on by default | `privacy-security.md` §2 |
| FP-6 | Resolved: one reveal per screen; privacy on clears all | `interaction-rules.md` §6 |
| FP-7, FP-8 | Resolved: order frozen while visible; mark-paid row stays in place | `interaction-rules.md` §2.1 |
| FP-9 | Resolved: Share… and Open full screen in D-DOC's primary block | `screens.md` §3 |
| FP-10 | Resolved: follow-up opens Money with that account's Update field, empty | `screens.md` O-MARK-PAID |
| FP-11 | Resolved, with a different control than proposed: focusable `aria-disabled` slot with visible reason (a11y #9 forbids reason-only-in-name) | `interaction-rules.md` §3 |
| FP-12, FP-13 | Resolved: T3 is a page, Export the only dialog; Back blocked with an announcement during busy operations | `interaction-rules.md` §1.5, §7.3; `navigation.md` §6.2 |
| FP-14 | Resolved as far as R-DEST allows (one revoke place) | `screens.md` D-DOC |
| FP-15, FP-16 | Resolved: "No change" (honest, session-only "Checked"), Enter on empty = No change; FI-4 kept | `screens.md` S-MONEY-UPDATE |
| FP-17 | Resolved: kind All → Credit / Debit choice | `navigation.md` §3 |
| FP-18 | Resolved: no second chip row; "Filters · N" button | `interaction-rules.md` §2.2 |
| FP-19 | Resolved: Copy text works while hidden | `screens.md` D-NOTE |
| FP-20 | **Resolved (G2 #1):** autofocus on S-LOCK only | `interaction-rules.md` §5.5; `screens.md` S-LOCK |
| FP-21 | Resolved: Export link in Security; "Last backup" line dropped | `screens.md` §6 |
| FP-22 | Resolved: empty-vault zero state; digits hint | `navigation.md` §2.2 |
| FP-23 | Resolved: palette stays open after inline actions | `navigation.md` §2.4 |
| FP-24 | Resolved: "No amount yet" rows in Bills & dues and Needs you | `information-architecture.md` §6, §7.2 |
| FP-25 | Resolved: block defined, UPI included when stored (G2 #9) | `screens.md` S-VAULT[bank] |
| FP-26 | Accepted as is (Update balances in Money header and Search commands) | — |
| FP-27 | Covered by Keep shown + device-local re-mask setting (Q-7) and SF-3 | `interaction-rules.md` §6 |
| FP-28 | Resolved: detail-header notice when another device's edit won | `interaction-rules.md` §4 |
| FP-29 | Resolved: welcome block while no passwords, cards or documents | `navigation.md` §8 |
| FP-30 | Resolved: password-change hint | `interaction-rules.md` §5.9 |
| FP-31 | Resolved: O-EDIT-PINS sheet | `screens.md` §5 |


---

## 6. Assumptions and verification

**Verified in code for this document (read-only):**
- The gate renders the app only while unlocked, so local UI state is lost on lock (`components/lock/vault-gate.tsx:83-84`).
- Hide-lock fires immediately when the grace period is 0 (`lib/vault/auto-lock.ts`, `onVisibility`).
- Saving an unchanged balance writes nothing (`components/money/balance-input.tsx:24`, `changedAmount` + `sameAmount`).

**Taken from the architecture and discovery documents without re-reading code:** every screen's content and states (`screens.md`), routes (`information-architecture.md`), Back order (`navigation.md` §6),
tier map and undo window (`interaction-rules.md` §7), function behaviours (`function-catalogue.md`: CRD-10/11/12, SH-14/16, FILE-01–06, NOTE-25, SHELL-17/22/25), and today's tap counts (inventories).

**Assumed (to validate in P5 or by the owner):**
1. All "new" tap counts. They assume the Vault tab restores the last type view, and that inline actions keep 44 px at 375.
2. A missing value on a row action is shown disabled with a reason (FP-11).
3. A second reveal re-masks the first, and turning privacy on clears reveals (FP-6).
4. The O-MARK-PAID follow-up lands on S-MONEY with the account's field active (FP-10).
5. A card bill without a statement shows "No amount yet" in Needs you (FP-24).
6. Whether the Android camera, file chooser and share sheet trigger `visibilityState = hidden` in the Capacitor shell (FP-3).
7. Erase works offline (D-6), and the T3 counts are computable from store state (D-7).
8. Q-2 (no prefill) as written in `rationale.md` §9. Q-1 and Q-6 are now owner decisions (G2 #4: owed set to ₹0 by default when paid ≥ owed; G2 #1: S-LOCK autofocus), no longer assumptions.
9. The first-run sequence (temporary password → sign-in password → master password → recovery key) follows today's gate (LK-10–12, LK-20). The welcome-block handover is assumed (FP-29).
