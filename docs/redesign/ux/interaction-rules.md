# Interaction rules

Phase: P2 Define · WP4 · Author: Senior UX Architect · Date: 2026-12-04 · **Revised 2026-12-04 (brief 02b)**
These rules apply to every screen in `screens.md`. Where a rule implements R-PRIV or R-DEST, the clause is cited. Where a rule depends on something
outside the UI layer, it is marked **[dependency]** and listed in `rationale.md`. Revised rules carry the finding they answer in brackets
(critique `R1`–`R10`, a11y `KB-04` etc., flow problems `FP-n`, preservation gaps `G-n`); the full list is in `rationale.md` § Revision log.

## 1. Progressive disclosure

1. **Frequency decides depth.** Very frequent and frequent actions (copy, search, open, mark paid, balance update) are **visible without any tap** on the
   surface where the object appears. Weekly actions are at most one tap away. Occasional management (edit, link, share, delete, settings) can sit behind
   Edit, ⋯ or a collapsed section.
2. **Never collapse retrieval content inside a type view.** Lists of passwords, cards, documents, accounts and contacts are always expanded in their own view.
   Grouping is shown with section labels, not accordions (fixes A-U3, B-P13). The only collapsed-by-default list sections are *Completed* (Money › Bills & dues,
   Vault › Dates) and *Archived* (Notes). The Vault **"All" overview** is a capped summary, not a full list (§2.1) [R2; usability risk 1].
3. **Detail sections:** primary copy fields are always visible. Secondary sections are expanded when they hold an alert (health warning, open bill,
   expiry, live share links). Other occasional sections (Branch, Specs, Bill history, Balance history, Activity) start collapsed, and each one's header shows a
   summary (e.g. "Branch · Andheri West") so the user knows what is inside.
4. **"More details" never hides capture of a real field.** Every field the contract supports is rendered in both create and edit mode (fixes **B1**). Long forms
   use **headings**. When an optional section is collapsed, its header lists its fields ("Branch, UPI, nominee"), and it opens automatically if it holds a value or an
   error.
5. **One overlay at a time** [FP-12, DS-04, B14/F-3]. A sheet or dialog never opens another sheet or dialog. Rules:
   - **Sub-task from a form** (e.g. "Add a bank account first" in F-CARD-DEBIT): the current form **stays as the parent page with its draft kept in memory**; the
     sub-form opens as the next page. Saving the sub-form returns to the parent with the new item selected. Cancel or Back on the sub-form returns to the parent
     with its draft intact. The discard guard (O-DISCARD) applies only when the user leaves the **parent** itself. One rule, no prompt on the way in.
   - **T3 flows are pages on every size** (phone: full-screen page; desktop: a page in the Settings content pane). O-EXPORT is the only dialog that can open on top of them.
   - **Small scoped tasks** (mark paid without a statement, share link, link picker, filters) are one sheet or dialog above the current page. Anything longer is a page.
6. **Empty means explain + act.** Every empty state is one sentence of purpose plus one primary action. No decorative illustrations.

## 2. Lists

- **Order:** pinned first (when the type supports it), then the view's sort. Sort and filter choices are in the URL.
- **Sections** follow the type's natural grouping (see `screens.md`). Section labels are sticky on scroll only when the viewport is taller than 500 CSS px (§14).
- **Count announcements** [SR-07]: list counts are announced politely **once the input has been idle for 500 ms** ("12 passwords"), never per keystroke.
- **Density:** one row height per type, the same on every surface (Home, Search, Vault, Money).
- **Large lists:** virtualise above ~200 rows (A-U24), keeping keyboard order and `aria-setsize` / `aria-posinset`.
- **Selection** exists only where bulk work is real (Documents: share, delete). It is entered from a visible "Select" button. Long-press is an optional accelerator.
- **Row structure** [KB-10]: each row is a list item containing a **link** (the title; its hit area stretches across the row *behind* the buttons) plus
  **sibling buttons** for inline actions. Never a button inside a link or inside an element with a click handler. Row tap opens the detail; inline actions never open it.

### 2.1 Order stability: copy safety [R5, TT-06, FP-7, FP-8; critique 4.5]
A visible list never moves under the user's finger or focus.
1. **Freeze while in use.** Lists sorted by recency or status (Home Quick access, Search zero state, Needs you, Money › Bills & dues, any list after copy) **keep
   their on-screen order while the screen is visible**. Copy (`markAccessed`), mark paid and balance saves update data immediately, but the re-sort happens on the
   next visit to the screen, on pull back to it from another tab, or on an explicit refresh of the route.
2. **Mark paid / Mark done keeps the row in place**, struck through, with "Paid · Undo" until the user leaves the screen (FP-8).
3. **Live search results** re-rank only after the input has been idle for **300 ms** and never while a pointer is down on the results.
4. **Tap target resolution:** an inline action fires only if the row under the pointer at `pointerup` is the same row that was under it at `pointerdown`. If the list
   re-rendered between the two, the action is cancelled silently (nothing is copied); the user taps again.
5. **The copy toast always names the field and the item** ("Copied password for Gmail"), so a wrong-row copy is detectable at once.

### 2.2 Chip and filter semantics [CH-01, CH-02, CH-03, FP-18; critique R2]
| Control | Role | Behaviour |
|---|---|---|
| Vault type chips | **Links** in a `nav` labelled "Vault types", the current one with `aria-current="page"` | Change the route (`/passwords`, `/cards`…); push nothing (they `replace`) |
| Kind chips inside a view (Cards: All · Credit · Debit; Emails & phones: All · Email · Mobile) | **Radio group** | Filter in place, URL `kind=` replaced |
| View filters (Passwords categories and "Weak or reused", Documents status and types, Notes views, Dates filters) | Inside **O-FILTERS** ("Filters · N" button), as radio or toggle groups | Never a second chip row on phone. On desktop the active filters show as removable chips beside the button |
| Search result type chips | **Toggle buttons** (`aria-pressed`) | Filter results in place, `type=` replaced |
| Tabs | Only where there are panels (Shared links Active / History) | APG tabs, arrow keys, Home/End (SH-03) |

**Phone chrome budget (375 px): at most 3 rows above the first item** in every Vault view: (1) top bar (title, Add, privacy, sync, avatar), (2) filter field,
(3) one chip row: a fixed **"All types"** button at the start (outside the scroller) + scrollable type chips + a fixed **"Filters · N"** button at the end
(outside the scroller). Summaries are one line inside the list's first section header, not extra rows.

## 3. Row anatomy and one-tap actions per object type

Every row: leading type mark (category tint and icon, styling decided in P3) · title · one-line subtitle · status (only when actionable) · **inline actions**
(each ≥ 44 × 44 px, with spacing ≥ 8 px, **a visible word label**; accessible name = visible label + object, e.g. visible "Password", name "Copy password for Gmail") [TT-02].
**The amount rule** [R3]: *amounts are viewed and edited in Money and in the item's detail; details are copied in the Vault.* No balance, owed total or bill amount
appears on a Vault row or Vault header.

| Type | Subtitle | Status shown | Inline actions (left → right) | Rationale |
|---|---|---|---|---|
| Password (login) | username · host | weak / reused / old marker | **Username · Password**, and on a second line **Open site** when a URL exists [FP-1] | J1 needs both copies and the site. Fixes the missing username copy on phone (A-U4) |
| Credit / debit card | bank · `•••• 4821` · kind | due / expired / expires soon | **Action strip (second line): Number · Expiry 12/28 ‖ CVV**. CVV sits at the far end, after a gap of at least one target width and a divider, never adjacent to Number [TT-01] | J2 checkout needs all three; CVV copies without reveal (S1) |
| Bank account | bank · type · `•••• 1234` · Primary | — | **Action strip: Account no. · IFSC · All details** | Being paid needs the number + IFSC, or the whole block. **No balance** (amount rule) |
| Document | type · holder · `•••• 7781` | expires in N d / missing info | **Show number · Copy number** | J3: numbers are read aloud as often as pasted. Files open in the detail |
| Vehicle paper (in Documents) | vehicle · kind | expires in N d | Open | Retrieval is the file |
| Contact | label · Primary | — | **Copy** | Not sensitive (G1 #4) |
| Note | preview (hidden while privacy is on) · tags | — | Pin · Favourite · checklist rows: **the first 2 unticked items, each a checkbox** [G-17] | Notes are read, not copied, from the list. Ticking from the list is kept (NOTE-11) |
| Link note | site | — | **Copy link · Open link** | |
| Date / birthday (Vault › Dates) | when · repeats | overdue / today | **Mark done** (trailing, labelled) [TT-04] | J4 |
| Bill / card bill (Money › Bills & dues, Home Needs you) | when · amount (S3) · marker "Card" / "Bill" · "Autopay from HDFC Savings" · **"Previous bill not paid"** when a carried-over bill exists [G-5] | overdue / today / no amount yet | **Mark paid** (trailing, labelled) [TT-04] | J5 |
| Vehicle | reg. no. · renewal status | renewal due | **Copy reg. no.** | |
| Holding / bank / card (Money) | kind or bank · amount (S3) · "Changed 3 d ago" | due | **Update** (trailing, labelled): opens the inline field in place. The amount is text, not a second target [TT-05, G-8] | E4 |
| Share | recipient · expiry | active / ending / revoked | **Copy link** (active only) | |
| My details fact | source | expired | **Copy** | J3 |

**Missing values** [FP-11, a11y #9]: an action slot whose value is missing (no CVV, no expiry, no username, no URL, no IFSC, no document number) **keeps its
position**, so nothing shifts under the thumb. It shows a visible short reason in place of the label ("No CVV") and is a focusable `aria-disabled` button whose
name gives the reason ("No CVV saved for HDFC Regalia"); activating it announces the same text and does nothing else. The detail shows an "Add CVV" alert row that
opens the form on that field. "Open site" is simply absent when there is no URL (it is on its own line, so nothing shifts).

**Phone layout at 375:** single-action rows keep everything on one line. Two-action rows (passwords) keep the title truncating before the actions. Action-strip rows
(cards, bank accounts, passwords with a URL) use a second line, so no button falls under 44 px. At 200 % text size the action strip wraps to a third line rather than
shrinking targets or truncating labels [LD-04]. Overflow menus (⋯) are **not** used on rows: every row action is visible, and management actions live in the detail.

**Desktop:** the same actions are always visible (never hover-only, fixing A-U4). Right-click **and Shift+F10 / the context-menu key** open a context menu that
repeats the row actions plus Open, Edit and Pin; touch has no long-press dependency [KB-11]. Every context-menu item also exists in the detail (HIG).

## 4. Detail template (every object)

```
[Header]   context ("Money › HDFC Savings" / "Vault › Passwords") · type mark · title · subtitle · status badge     [Edit] [⋯]
[Primary]  copy-first fields, in job order (see screens.md §3), plus the object's frequent non-copy actions (Share…, Open full screen)
[Alerts]   health warning / bill due / expiry / missing value (expanded, with the one action that resolves it)
[Secondary sections]  type-specific, collapsible when occasional, header summaries
[Files]    inline preview frame + thumbnails + Open full screen + Download
[Related]  linked items, grouped by type · Link item · suggested links
[Dates]    added · updated · last used
[⋯ menu]   Pin/Favourite · type-specific occasional actions (e.g. Make primary) · Download all · Delete (last, separated)
```
- **Field row:** label · value (masked per class) · Show (sensitive only) · **Copy**. The value text is selectable when revealed.
- **Same field = same control** everywhere (one `SensitiveValue` family, R-PRIV §3.6).
- **Edit** opens the form in place of the detail (phone: page; desktop: pane). The ⋯ menu holds only occasional actions. Pin is one of them because
  pinning is occasional while *using* pins is frequent.
- **Delete** lives in ⋯ for every type, always last and separated (consistent placement fixes C-U18/A-U16).
- **Deleted on another device while open** [ST-05]: stay on the detail, replace its content with "This item was deleted on another device" + **Back to list**, and move focus to the message. No automatic navigation.
- **Another device's edit won** [FP-28]: after a save, if the store reports that a concurrent edit replaced it, the detail header shows "Your change was replaced by an edit from another device" in addition to the toast.

## 5. Forms

1. **Minimum required fields per type** (see `screens.md` §4). Everything else is optional and never blocks saving. Required fields carry the word "Required" in their
   label; either-or rules are stated above the pair ("Enter a website or a name") [FM-01].
2. **Field order follows the type.** The first fields are the ones that make the object useful for retrieval (login: website + password; card: scan or number +
   expiry; document: type + photo + number). The type choice, where one exists, comes first and drives the rest (document type, reminder type, contact kind).
3. **Smart defaults are kept:** name and category from the website, document name from type or file, network detection, IFSC prefix check, **personal-detail suggestion
   chips (F-LOGIN, F-BANK, F-CARD-CREDIT, F-DOC, F-VEHICLE, and every custom-field value whose label matches a personal-detail alias)** [G-2], duplicate and reuse
   warnings, quick-date chips, Save and add another, Add to set.
4. **Validation:** on blur for fields the user has touched, and on submit for everything. On submit the first invalid field is focused, its section opens, and an
   error summary at the top lists each error as a link to its field (long forms: F-VEHICLE, F-CARD-CREDIT, F-BANK, F-DOC) [FM-02]. Errors are associated with their
   field (`aria-describedby`) and are text, not only colour. `maxLength` equals the validation limit (B10).
5. **Focus on open** [FM-05]: phone forms do **not** autofocus (except Search and O-CAPTURE's text field, which the user opened to type; S-LOCK is owner question
   Q-6). Desktop forms focus the first field. Correct `type` / `inputmode` / `autocomplete` (`autocomplete="off"` on fields that store *other people's* or one-off
   values, e.g. share recipient), paste never blocked, Enter moves to the next field on phone (SHELL-34).
6. **Saving:** primary button at the bottom (phone, sticky above the keyboard while there is room, §14) / bottom-right of the pane (desktop), labelled with the outcome
   ("Save login", "Add card"). After save, the **detail opens** (A-U14). Toast "Gmail saved".
7. **Unsaved changes:** neutral O-DISCARD on Cancel, Esc, Back, outside tap or navigation. Swipe-to-dismiss is disabled while dirty. `beforeunload` while dirty.
   **Lock with a dirty form** [FP-2, FM-06]: the gate unmounts the app on lock (`vault-gate.tsx:83-84`), so the draft is lost. After unlock, one notice says so
   ("RomOS locked, so unsaved changes to Swift were discarded"; item title only, in-memory flag). Keeping drafts across lock is owner question FP-2 (`rationale.md` §9).
8. **Sensitive inputs** (password, CVV, PIN-like custom fields, balances while hidden) start masked. They reveal only through the eye button, or show typed characters only as
   the user types a replacement (R-PRIV §3.7). Focus alone never reveals. Inputs have **visible labels**, never placeholder-only ("New balance", not "[Enter new balance]") [FM-04].
9. **Password change hint** [FP-30]: when the password field of an existing login changes, one line appears: "Change it on the site first. RomOS doesn't keep the old password."

## 6. Copy, reveal and re-mask (R-PRIV)

| Rule | Behaviour |
|---|---|
| Classes | S1 always masked `••••••••`; S2 `•••• 4821`; S3 `₹ ••••`; S4 `••••` with the label visible. One mask format per class |
| Global mode | **Privacy mode** on (default): S1–S4 masked everywhere: rows, details, card faces, search, Home, Money, forms, utilisation %, net. Off: S2–S4 shown, S1 still masked (G1 #3) |
| Privacy control [SR-05] | A **switch** named "Privacy mode", visible state text "Privacy on" / "Privacy off". Toggling announces "Privacy on: numbers and amounts hidden. Passwords always stay hidden" / "Privacy off: numbers, amounts and personal details shown on this screen. Passwords and CVVs stay hidden". Whether the state is synced across devices or device-local is owner question FP-5 |
| Per-value reveal | **Toggle button** with a constant name "Show <field>" and `aria-pressed` [SR-03]. Reveals one value. **One reveal covers every representation of that value on screen** (card face + number field; document face + number) |
| One reveal at a time [FP-6] | At most one revealed value per screen: a new reveal re-masks the previous one (list rows included). Turning privacy **on**, locking, hiding the app or leaving the screen clears every reveal. Turning privacy **off** never reveals S1 |
| Single money values while privacy is on [FP-4] | The Home money line, the Money headline, each Money row amount, each Update all "was" value and each detail balance have their own "Show amount" toggle, under the same one-at-a-time rule. Privacy stays on |
| Re-mask timer [SR-04] | A revealed value re-masks after **30 s** (device-local preference "Hide shown values after": 30 s / 2 min / when I leave the screen, D-8; default 30 s, owner Q-7). The countdown **pauses while the value or its Show/Copy buttons have focus or hover** and restarts on leave. A "Keep shown" button sits next to every revealed value; **20 s before re-masking** it is announced politely once ("Card number hides in 20 seconds. Keep shown"). Keep shown keeps the value shown until the user leaves the screen. Re-masking on close, navigation, lock and hide is unconditional |
| Copy | **Never requires reveal.** Available on every S1/S2 field and every row action. Copy calls `markAccessed` (and `lastUsedAt` for passwords, as today). D-NOTE **Copy text works while the note is hidden** [FP-19] |
| Copy feedback [SR-06] | Toast + live region naming the **field and item**: "Copied password for Gmail". The button shows a check for 1.5 s but **keeps its accessible name** (no "Copied" rename, so the confirmation is announced once). Clipboard line: the always-true "Clear your clipboard when you're done" unless SF-3 makes clearing guaranteed (R-PRIV §3.5, B5). Wording change in `lib/use-copy.ts` approved by ruling **D-1** |
| Screen-reader announcements [SR-01, SR-02] | S1: "Password, hidden". S2: "Card number, hidden, ends in 4 8 2 1". S3: "Balance, hidden". S4: "Date of birth, hidden". Revealed long numbers are exposed in groups as displayed ("4 8 2 1, 5 5 0 0…"), codes such as IFSC and PAN character by character. Revealing announces "Card number shown"; re-masking announces "Card number hidden" only if focus is on the value or its buttons |
| Edit fields | Start masked; no reveal on focus (fixes `balance-input` reveal-on-focus) |
| Notes | Privacy on: list previews **and** detail content hidden ("Note hidden · Show note"); title visible (G1 #5) |
| Emails / phones | Never masked (G1 #4) |
| Search | S1 never indexed; S3 never indexed; S2/S4 matches show masked or "Matches <field>" |
| Notifications | Card-bill bodies already drop amounts while privacy is on. Unchanged |

*Note on the "Keep shown" warning:* WCAG 2.2.1 asks for a warning with at least 20 s to respond. With the 30 s default the announcement comes 10 s after the
reveal. Pausing on focus/hover already removes the time limit for anyone interacting with the value. Notes follow the same rule (no exception class): "Keep shown"
covers reading a long note (a11y usability risk 7 answered without a special case).

## 7. Destructive actions (R-DEST)

### 7.1 Tier map (every destructive action in the product)
| Tier | Actions | UI |
|---|---|---|
| **T1 reversible** | Delete one item of any type (password, card, account, document, note, date, bill, card bill/statement, holding, vehicle, contact) · archive note · unlink · unpin/unfavourite · balance edit · mark paid / done · bulk delete ≤ 5 documents (owner Q-5) · share-in import | **No confirm** (owner question: T1 confirm removals, §9). Immediate, then an undo toast that **names cascades** ("Deleted HDFC Savings and 1 linked debit card"; "Deleted Passport. Its 1 share link stops working in 10 s"). Undo lifetime per §7.2 |
| **T2 irreversible, scoped** | Delete one file · delete a vehicle paper · revoke a share link · regenerate recovery key · restore with overwrite · sign out another session / other devices / everywhere · remove a device · discard unsyncable changes · clear local data · bulk delete > 5 documents | O-CONFIRM: names the object, one-sentence consequence, destructive button "Delete passport-front.jpg", **Cancel focused by default**. Android Back = Cancel |
| **T3 catastrophic** | Erase vault · delete account | Dedicated page (§7.3) |
| Not destructive (neutral confirm) | Discard unsaved changes · stay unlocked after restart · sign out with unsynced changes | Neutral styling, specific copy, no red (fixes A-U11, B7) |

Contact deletion stays T1 with its existing guard: it is **unavailable while the contact is your profile email/phone**, shown as a focusable `aria-disabled` Delete with the
visible reason "Used on your profile" (CT-11, ST-01). Its **impact is visible before deleting**: D-CONTACT's "Used in" section (always expanded when non-empty) lists the
logins and bank accounts that use it, and the undo toast names them ("Deleted ravi.alt@mail.com. Removed from 2 logins") [G-10].

### 7.2 Undo model (ruling D-10) [UN-01 blocker, UN-02, UN-03, UN-04, UN-05, B17]
Verified store behaviour (`lib/vault-store-core.ts`): `remove` returns an undo function. Only a delete that schedules **cleanup** (deleting attachment files, or revoking
active, unexpired share links, `cleanupFor`, 600-612) gets a deadline: the cleanup runs after `finalizeDelayMs` (10 s, :294) and Undo then fails with "too late"
(:706-713). Every other undo **never expires while the store is alive**. On lock/sign-out the store is disposed: pending cleanups **run immediately** (:867-885) and every
undo becomes a no-op (:710). On session end the pending cleanups are cancelled without running (:847-851).

| Class | Which actions | Toast | After the toast |
|---|---|---|---|
| **U-open** | T1 deletes without files or active share links; archive; unlink; unpin; balance edits; mark paid / done; bill removal; share-in import | **Persistent** (`duration: Infinity`, the Sonner option exists in 2.0.8 per the a11y review): text + **Undo** + **Close**. A new undo toast replaces it | The change stays undoable through **"Undo last change"** (palette / Search command) for the rest of the unlocked session |
| **U-timed** | T1 deletes whose cleanup deletes files or revokes share links (a document with files or live links; a vehicle with paper files; a date/bill with attachments; a share-in import is not in this class) | Shows the **real deadline** as text: "Deleted Passport and 2 files. Undo within 10 s". The toast's lifetime is **bound to the store's timer, not Sonner's** (Sonner pauses on hover, focus and hidden page; the store does not). When the store's window ends, the toast changes to "Deleted. Files removed" for 2 s and closes | Undo after the deadline shows "Too late to undo: the files were removed" |

- **Balance edits and mark paid** keep the store's refusal rule ("Can't undo. A balance has changed since then.").
- **"Undo last change"** undoes the most recent change that is still undoable; invoking it again walks back through earlier ones from this session (UI memory only).
  It is offered in the palette and phone Search commands and announced as a command.
- **Keyboard and screen-reader access:** toasts are announced politely ("Deleted HDFC Savings. Undo available, Alt+T"); **Alt+T** (Sonner's verified hotkey) moves focus
  to the toast region; "Undo last change" works without reaching the toast at all. While a modal (palette, sheet, dialog) is open, announcements are emitted from a live
  region **inside** that modal [SR-08].
- **Focus after Undo** [KB-06]: focus returns to the restored item's row link if the list is on screen, otherwise to the restored detail's heading; if the change was made
  in a detail that is still open, focus returns to the control that made it. Announce "Restored HDFC Savings".
- **Stacking** [UN-05]: one visible undo toast; older U-open changes stay reachable through "Undo last change". U-timed toasts are never hidden behind another toast before
  their deadline: a later toast queues above them.
- **Lock or sign-out with pending undo** [UN-04]: locking commits everything (verified above). Before a **manual** Lock or Sign out, when a U-timed delete is still inside
  its window, the account menu item shows one line "1 recent delete becomes final" (no extra dialog: locking must stay fast). After **auto-lock**, the unlock screen
  shows nothing; the first screen after unlock shows "RomOS locked, so 1 recent change can no longer be undone". Undo history is cleared on lock.
- Placement and reach: §8.

### 7.3 T3 flow: Erase vault and Delete account (one pattern)
Entry: **only** Settings › Data & backup › Danger zone. Never from search, commands, URLs or a menu next to frequent actions.
**A page on every size** [FP-12, DS-04]: phone full-screen page; desktop a page in the Settings content pane. Back = cancel at every step. All steps are on one scrolling
page (not a wizard), so the consequences stay visible.

1. **What will be erased: counted from current data** [DS-05]. A plain list (no dot leaders): items per type (passwords 42, cards 6, documents 18, …), **all files** =
   document files + vehicle papers + date/bill attachments (fixes B6), active share links ("2 share links stop working"). **What is kept**, verified against
   `KEPT_ON_ERASE` (`lib/vault-store-core.ts:145`): erase keeps **your profile, your emails & phones, and your preferences**; everything else, including share
   records, is removed and active links are revoked (`eraseAll`, :825-835). Delete account keeps nothing, and the page adds "You'll be signed out on **N devices**", with N
   from the sessions list (ST-10) when it is available in the flow; otherwise the line reads "You'll be signed out on every device" and no number is estimated (D-7) [critique R10].
2. **Back it up first:** "Export backup" opens O-EXPORT as a dialog (the only overlay on this page) and returns here with "Backup saved: vault-2026-12-04.vaultbackup" ticked.
   The contract doesn't record a last-backup date, so nothing is claimed about previous backups (FI-5).
3. **Master password** field: label "Master password", `autocomplete="current-password"`, paste and password managers allowed; the rate-limit message names the wait
   ("Too many attempts. Try again in 24 s") [DS-03].
4. **Type the phrase**: label "Type ERASE to confirm" (or DELETE), the phrase in the label itself; case-insensitive, trimmed, `autocomplete="off"`, `autocapitalize="off"`,
   `autocorrect="off"`, `spellcheck="false"` [DS-02].
5. **Final button** is **always enabled and focusable** [DS-01]. It is labelled with the outcome ("Erase 128 items and 47 files"), and its styling is destructive only here.
   On press it validates steps 3 and 4: errors appear inline at each field, focus moves to the first one, and nothing is erased. Wrong password → inline error, typed phrase kept.
6. **While running:** "Erasing…" with progress text; Back and Esc do nothing and announce "Erasing. Please wait" (§ `navigation.md` §6 step 0) [FP-13].
7. **After:** a clear end state. Erase: "Your vault is empty. Your profile, emails & phones were kept." + Go to Home. Delete account: signed out → login screen with a notice.
Offline: erase works locally per existing logic, if the store allows it (D-6, unverified). Delete account needs a connection: the button stays focusable and, on press,
says "Delete account needs a connection" (ST-01).

## 8. Feedback and toasts

| Event | Feedback |
|---|---|
| Copy | Toast "Copied <field> for <item>" + clipboard line (§6). Haptic on Android/phone (all copies, not only passwords) |
| Save / add | Toast "<item> saved". Detail shows. Haptic (also for Move money, which is a save) [G-15] |
| Delete (T1) | Toast with Undo per §7.2, cascade named |
| Mark paid / done | Row stays in place, struck through (§2.1) + toast with Undo saying what happened ("HDFC Regalia bill marked paid. Owed set to ₹0" / "Electricity bill marked paid") and, for cards with autopay, "Update HDFC Savings balance" [usability risk 4] |
| Balance saved | Inline "Saved · Undo" on the row (no toast per row). Summary toast on Done in Update all |
| Background (SMS, share-in, sync conflict, undecryptable) | Toasts as today. SMS updates add "N balances updated from SMS" with **View** (opens Money) |
| Errors | Inline at the field or section first; a toast only for background failures |
| Placement [R4, TT-03] | Phone: full width directly above the tab bar; **while a toast is visible the list gets bottom padding equal to the toast's height**, so no row's action column is ever covered. Desktop: bottom-right of the content area, never over the detail pane's primary actions |
| Announcements | All toasts go through polite live regions (inside an open modal when there is one). Errors are assertive |
| Unavailable actions [ST-01] | Never only a disabled button. Server-only or not-yet-valid actions stay **focusable `aria-disabled`** with the reason as visible text next to them ("Needs a connection") |

## 9. Keyboard

| Scope | Keys |
|---|---|
| Global | **⌘K / Ctrl+K** search palette (ignored while any dialog or sheet is open) [KB-02] · **`/`** per the rule below · ⌘B / Ctrl+B collapse the sidebar **only when focus is not in a text field** (SHELL-06 kept; it never overrides bold or the browser's bookmarks in a field) [KB-03] · `N` is **not** bound; "New" is reachable through ⌘K "Add…" · **Alt+T** focus the toast region (Sonner) |
| `/` rule [G-3, KB-01] | Inside a Vault view, `/` focuses **that view's filter field**. Anywhere else it opens global search (palette on desktop). It never fires while focus is in a text field, a composite widget (listbox, grid, menu, tabs, radio group, slider) or inside a dialog. Single-key shortcuts can be turned off in Settings › Appearance › "Single-key shortcuts" (device-local, D-8; default on) |
| Palette | `navigation.md` §2.4 (grid combobox inside a modal dialog). Copy shortcut **⌘⇧C / Ctrl+Shift+C** copies the active row's **non-secret** primary value; ⌘C / Ctrl+C keeps its normal meaning [KB-05] |
| Lists [KB-10] | **Natural Tab order**: row link → its inline action buttons → next row. No roving tabindex, no ↑/↓ binding. Enter on the link opens; Space toggles selection in selection mode. The filter field and search cut long lists |
| Desktop split [KB-07] | Enter on a row link opens the detail in the pane **and moves focus to the detail's heading**. Esc in the pane (when not editing) or the pane's "Back to list" button returns focus to the row that opened it |
| Detail | Tab order follows visual order: header actions → primary copy fields (Copy, then Show) → sections. Esc leaves the pane's edit mode (with the discard guard) |
| Tabs (Shared Active/History) | Arrow keys, Home/End (SH-03 kept) |
| Forms | Enter submits on desktop (single-line fields), moves to the next field on phone. Checklist: Enter adds, Backspace on an empty line deletes. Tags: Enter/comma add, Backspace removes |
| File viewer | ←/→ previous/next · +/− zoom · Esc close |
| Balance fields | Enter saves (+ next row in Update all); **Enter on an empty field in Update all = No change** (advance, no write) [FP-16] · Esc cancels |
Every shortcut has a visible equivalent. Shortcut hints appear in tooltips and in the palette footer, showing ⌘ on Mac and Ctrl elsewhere. The palette footer notes that
Ctrl+K replaces the browser's own shortcut while RomOS has focus.

## 10. Gestures (always with a visible equivalent)

| Gesture | Visible equivalent |
|---|---|
| Swipe down to dismiss a sheet | Close button in the sheet header; Back |
| Swipe between files in the viewer | Previous / Next buttons |
| Pinch / double-tap zoom | Zoom buttons |
| Long-press a row (optional) | The same actions are visible on the row and in the detail |
| Pull to refresh | **Not used** (local-first store; sync status has its own retry) |
| Horizontal scroll of chips | Fixed "All types" button at the start of the row (outside the scroller) opens the full list; fixed "Filters · N" at the end [CH-02] |
| iOS edge-swipe back (standalone PWA) | Visible ‹ Back on every non-root screen (`navigation.md` §6.3) |
| Carousel swipe | **Removed.** Lists replace every carousel |
No navigation depends on a swipe. Predictive back: no touch targets inside the system gesture insets at the screen edges.

## 11. Motion (functional only)
- Purpose only: show where something came from or went (detail push, sheet rise, row removed, toast entry), and confirm an action (copy check).
- Durations 150–250 ms. Easing and values are decided in P4.
- `prefers-reduced-motion`: transitions become instant or cross-fades. No stagger, no scale. **Programmatic scrolling** (notification landing on a bill section,
  `#attention` / `#due` anchors, scroll-to-top on re-tapping a tab) **jumps instead of smooth-scrolling** [MO-01].
- Nothing animates on a timer or loop. No skeleton shimmer under reduced motion.
- Count-up numbers and animated charts are not used.

## 12. Touch, focus and accessibility baseline
- Targets ≥ 44 × 44 px with ≥ 8 px spacing on touch layouts. Destructive actions are never adjacent to frequent ones. No floating button over a list's action column (§8, `navigation.md` §3).
- Visible focus on every interactive element, never hidden under a sticky element (§14).
- **Page titles and headings** [KB-08]: every route state has a unique `<title>` and one `h1`: "Passwords · Vault · RomOS", "Gmail · Passwords · RomOS",
  "Edit Gmail · RomOS", "Bills & dues · Money · RomOS". Route changes are announced through the Next.js route announcer using that title.
- **Landmarks and skip links** [KB-09]: `nav` "Main" (tab bar or sidebar), `nav` "Vault types" (chips), `search`, `main`; in the split view the list is a `region`
  "Passwords list" and the detail a `region` "Gmail details". Skip links: "Skip to content", and in split view "Skip to list" / "Skip to details".
- **Tab bar** [NV-01]: a `nav` with four links, the current one with `aria-current="page"`. The Home badge is part of the link's name ("Home, 2 overdue bills").
- Icon-only buttons don't exist on rows (§3); elsewhere, icon buttons have accessible names that include the object ("Copy IFSC for HDFC Savings").
- Live regions for: privacy state, copy, undo, list counts (debounced), sync state **including going offline and back online** [ST-03], lock and unlock.
- Loading [ST-04]: skeletons are `aria-hidden`; the container has `aria-busy="true"` and one polite "Loading passwords" after 1 s; when results arrive late in Search,
  the count is announced once.
- Thumb zone: tab bar, Home's capture button, search tab, row actions and the Update all footer sit in the lower half of the phone screen. Rare and destructive actions sit higher or deeper.
- Haptics (where supported): copy, save (incl. Move money), mark paid/done, balance saved, share link created. **Not** on delete, error or on opening a sheet
  (Quick-add open loses its haptic: opening isn't a confirmation) [G-15]. Consistent set; fixes B-P19/C-U26.

## 13. Focus management [KB-06 blocker, KB-07, ST-02]

| Transition | Focus goes to | Announced |
|---|---|---|
| Route change (tab, chip, link) | The new page's `h1` (`tabindex="-1"`) | Page title via the route announcer |
| Open detail (phone, pushed page) | Detail `h1` | Title |
| Open detail (desktop split, Enter on a row) | Detail pane heading | Title |
| Close detail / Back to list | The row link that opened it (list scroll restored) | — |
| Open sheet or dialog | First interactive element, except T2 confirms (Cancel) and O-DISCARD (Keep editing) | Dialog name |
| Close sheet or dialog (any way) | The element that opened it; if it no longer exists, its row or the page `h1` | — |
| Open edit form | Phone: form `h1` (no field autofocus); desktop: first field | "Edit Gmail" |
| Save (create or edit) | The detail's `h1` | Toast "Gmail saved" |
| Cancel edit (after O-DISCARD) | The Edit button in the detail | — |
| Validation error on submit | Error summary (long forms) or first invalid field | Error count / message |
| Delete from a detail | The list's next row link (or previous, or the list heading if empty) | Toast with Undo |
| Delete from a list (selection mode) | The row after the deleted block | Toast with Undo |
| Undo | Restored row link / restored detail heading / originating control (§7.2) | "Restored <item>" |
| Filter or chip change | Stays on the control that changed | Debounced count |
| Mark paid / done on a row | Stays on the same button, which now reads "Undo" in the struck-through row (§2.1) | Toast |
| Palette open / close | Input / the element focused before opening | Dialog name / — |
| Lock (manual or auto) | S-LOCK password field on desktop; on phone the page `h1` "RomOS is locked" (field autofocus per Q-6) | "Vault locked" |
| Unlock | The restored route's `h1` (or the restored detail's heading) | "Vault unlocked" + any lock notice (§5.7, §7.2) |
| Session ended / load failed | Message heading on the system screen | Message text |
| Item deleted elsewhere while open | The "deleted on another device" message | Message text |
| Update all: save a row or No change | Next row's field | "Saved HDFC Savings. Next: SBI Salary" / "No change for HDFC Savings. Next: SBI Salary" [FM-07] |

## 14. Reflow, short screens and obscured focus [LD-03, FM-03, LD-02, NV-04; ruling D-9]
- **Narrowest supported width: 320 CSS px** (e.g. 1280 px at 400 % zoom). At 320: action strips wrap onto a further line, the chip row keeps its fixed "All types" and
  "Filters · N" buttons and scrolls the type chips between them, the top bar drops the sync icon into the avatar menu ("Sync: up to date"), and no content scrolls horizontally
  except the chip scroller.
- **Short viewports (height < 500 CSS px**, e.g. landscape phone, 400 % zoom): sticky elements unstick: section labels, the form Save bar, the Update all footer, the T3 final
  button and the detail header scroll with the content. The tab bar stays (it is the only navigation) but toasts move to the top of the content area.
- **Focused element never hidden** (WCAG 2.4.11): `scroll-padding-top/bottom` equals the height of the sticky elements currently shown; a field that receives focus is
  scrolled clear of the keyboard and of sticky bars.
- **Orientation:** no lock. The PWA manifest's `orientation: "portrait-primary"` is removed (ruling **D-9**, orchestrator-owned change in `app/manifest.ts`). Landscape phone uses
  the phone layout with the short-viewport rules; tablet landscape gets the split view. The Android shell's native orientation is a P5 check.
- **Safe areas:** top bar uses `safe-area-inset-top`; tab bar, toasts and sheets use `safe-area-inset-bottom`; landscape uses left/right insets (`viewportFit: "cover"` is set).
- **Desktop split width** [LD-01]: at 1024–1279 px the sidebar auto-collapses to the rail while a detail is open, so the list keeps at least 375 px (the width the row anatomy
  is designed for). Below that width the layout is single-pane with push, as on tablet portrait.
