# Interaction rules

Phase: P2 Define · WP4 · Author: Senior UX Architect · Date: 2026-12-04
These rules apply to every screen in `screens.md`. Where a rule implements R-PRIV or R-DEST, the clause is cited. Where a rule depends on something
outside the UI layer, it is marked **[dependency]** and listed in `rationale.md`.

## 1. Progressive disclosure

1. **Frequency decides depth.** Very frequent and frequent actions (copy, search, open, mark paid, balance update) are **visible without any tap** on the
   surface where the object appears. Weekly actions are at most one tap away. Occasional management (edit, link, share, delete, settings) can sit behind
   Edit, ⋯ or a collapsed section.
2. **Never collapse retrieval content.** Lists of logins, cards, documents, accounts and contacts are always expanded. Grouping is shown with section
   labels, not accordions (fixes A-U3, B-P13). The only collapsed-by-default list sections are *Completed* (Bills & dates) and *Archived* (Notes).
3. **Detail sections:** primary copy fields are always visible. Secondary sections are expanded when they hold an alert (health warning, open bill,
   expiry). Other occasional sections (Branch, Specs, Bill history, Balance history, Activity) start collapsed, and each one's header shows a summary (e.g.
   "Branch · Andheri West") so the user knows what is inside.
4. **"More details" never hides capture of a real field.** Every field the contract supports is rendered in both create and edit mode (fixes **B1**). Long forms
   use **headings**. When an optional section is collapsed, its header lists its fields ("Branch, UPI, nominee"), and it opens automatically if it holds a value or an
   error.
5. **One overlay at a time.** A sheet or dialog never opens another sheet. If a scoped task needs a sub-task (e.g. "Add a bank account" from the debit form), the current
   form becomes the parent page and the sub-form opens as the next page, through the discard guard (fixes B14).
6. **Empty means explain + act.** Every empty state is one sentence of purpose plus one primary action. No decorative illustrations.

## 2. Lists

- **Order:** pinned first (when the type supports it), then the view's sort. Sort and filter choices are in the URL.
- **Sections** follow the type's natural grouping (see `screens.md`). Section labels are sticky on scroll.
- **Count and live region:** filtering announces "12 logins" politely.
- **Density:** one row height per type, the same on every surface (Home, Search, Vault, Money).
- **Large lists:** virtualise above ~200 rows (A-U24), keeping keyboard order and `aria-setsize`.
- **Selection** exists only where bulk work is real (Documents: share, delete). It is entered from a visible "Select" button. Long-press is an optional accelerator.
- **Row tap** always opens the detail. Inline actions never open the detail, and their hit areas are separate from the row's.

## 3. Row anatomy and one-tap actions per object type

Every row: leading type mark (category tint and icon, styling decided in P3) · title · one-line subtitle · status (only when actionable) · **inline actions**
(each ≥ 44 × 44 px, with spacing ≥ 8 px, a visible label or icon + accessible name "Copy password for Gmail").

| Type | Subtitle | Status shown | Inline actions (left → right) | Rationale |
|---|---|---|---|---|
| Login | username · host | weak / reused / old marker | **Copy username · Copy password** | J1 needs both. Fixes the missing username copy on phone (A-U4) |
| Credit / debit card | bank · `•••• 4821` · kind | due / expired / expires soon | **Action strip (second line): Number · Expiry 12/28 · CVV** | J2 checkout needs all three; CVV copies without reveal (S1) |
| Bank account | bank · type · `•••• 1234` · balance (S3) | Primary | **Action strip: Account no. · IFSC · All details** | Being paid needs the number + IFSC, or the whole block |
| Document | type · holder · `•••• 7781` | expires in N d / missing info | **Reveal number · Copy number** | J3: numbers are read aloud as often as pasted. Files open in the detail |
| Vehicle paper (in Documents) | vehicle · kind | expires in N d | Open | Retrieval is the file |
| Contact | label · Primary | — | **Copy** | Not sensitive (G1 #4) |
| Note | preview (hidden while privacy is on) · tags | — | Pin · Favourite (checklist rows: toggle item) | Notes are read, not copied, from the list |
| Link note | site | — | **Copy link · Open** | |
| Reminder / card bill | when · amount (S3) | overdue / today | **Mark paid / Mark done** (leading control) | J5 |
| Vehicle | reg. no. · renewal status | renewal due | **Copy reg. no.** | |
| Holding (Money) | kind · updated | — | **Amount (tap to edit)** | E4 |
| Bank / card (Money) | updated · limit | due | **Balance / owed (tap to edit)** | E4 |
| Share | recipient · expiry | active / ending / revoked | **Copy link** (active only) | |
| My details fact | source | expired | **Copy** | J3 |

**Phone layout at 375:** single-action rows keep everything on one line. Two-action rows (login) keep the title truncating before the actions. Action-strip rows
(cards, bank accounts) use a second line, so no button falls under 44 px. Overflow menus (⋯) are **not** used on rows: every row action is visible, and
management actions live in the detail.

**Desktop:** the same actions are always visible (never hover-only, fixing A-U4). Right-click opens a context menu that repeats the row actions plus Open, Edit and
Pin. Every context-menu item also exists in the detail (HIG).

## 4. Detail template (every object)

```
[Header]   type mark · title · subtitle · status badge          [Edit] [⋯]
[Primary]  copy-first fields, in job order (see screens.md §3)
[Alerts]   health warning / bill due / expiry (expanded, with the one action that resolves it)
[Secondary sections]  type-specific, collapsible when occasional, header summaries
[Files]    inline preview frame + thumbnails + Open full screen + Download
[Related]  linked items, grouped by type · Link item · suggested links
[Dates]    added · updated · last used
[⋯ menu]   Pin/Favourite · Share · Download all · Delete (last, separated)
```
- **Field row:** label · value (masked per class) · Reveal (sensitive only) · **Copy**. The value text is selectable when revealed.
- **Same field = same control** everywhere (one `SensitiveValue` family, R-PRIV §3.6).
- **Edit** opens the form in place of the detail (phone: page; desktop: pane). The ⋯ menu holds only occasional actions. Pin is one of them because
  pinning is occasional while *using* pins is frequent.
- **Delete** lives in ⋯ for every type, always last and separated (consistent placement fixes C-U18/A-U16).

## 5. Forms

1. **Minimum required fields per type** (see `screens.md` §4). Everything else is optional and never blocks saving.
2. **Field order follows the type.** The first fields are the ones that make the object useful for retrieval (login: website + password; card: scan or number +
   expiry; document: type + photo + number). The type choice, where one exists, comes first and drives the rest (document type, reminder type, contact kind).
3. **Smart defaults are kept:** name and category from the website, document name from type or file, network detection, IFSC prefix check, personal-detail suggestion chips,
   duplicate and reuse warnings, quick-date chips, Save and add another, Add to set.
4. **Validation:** on blur for fields the user has touched, and on submit for everything. The first invalid field is focused, and its section opens. `maxLength` equals the
   validation limit (B10). Errors are text, not only colour.
5. **Mobile input:** correct `type`/`inputmode`/`autocomplete`, paste never blocked, **no autofocus on phone** (except Search and O-CAPTURE's text field, which the user
   opened to type), Enter moves to the next field (SHELL-34).
6. **Saving:** primary button at the bottom (phone, sticky above the keyboard) / bottom-right of the pane (desktop), labelled with the outcome ("Save login", "Add card").
   After save, the **detail opens** (A-U14). Toast "Gmail saved".
7. **Unsaved changes:** neutral O-DISCARD on Cancel, Esc, Back, outside tap or navigation. Swipe-to-dismiss is disabled while dirty. `beforeunload` while dirty.
8. **Sensitive inputs** (password, CVV, PIN-like custom fields, balances while hidden) start masked. They reveal only through the eye button, or show typed characters only as
   the user types a replacement (R-PRIV §3.7). Focus alone never reveals.

## 6. Copy, reveal and re-mask (R-PRIV)

| Rule | Behaviour |
|---|---|
| Classes | S1 always masked `••••••••`; S2 `•••• 4821`; S3 `₹ ••••`; S4 `••••` with the label visible. One mask format per class |
| Global mode | Privacy on (default): S1–S4 masked everywhere: rows, details, card faces, search, Home, Money, forms, utilisation %, net. Off: S2–S4 shown, S1 still masked (G1 #3) |
| Per-value reveal | Eye button "Show <field>". Reveals one value. **One reveal covers every representation of that value on screen** (card face + number field; document face + number) |
| Re-mask | On closing the detail, navigating, lock, app hidden, and after **30 s**. A revealed value shows a small "Hides in 30 s" hint, and re-revealing is one tap (WCAG 2.2.1 spirit) |
| Copy | **Never requires reveal.** Available on every S1/S2 field and every row action. Copy calls `markAccessed` (and `lastUsedAt` for passwords, as today) |
| Copy feedback | Toast + live region naming the **field and item**: "Copied password for Gmail". The button turns into a check for 1.5 s. Clipboard line: "Clears in 30 s" **only when clearing is guaranteed**. Otherwise "Clear your clipboard when you're done" (R-PRIV §3.5, B5). **[dependency D-1]** The toast text is produced in `lib/use-copy.ts`, which the UI-composition rule doesn't allow us to change |
| Edit fields | Start masked; no reveal on focus (fixes `balance-input` reveal-on-focus) |
| Notes | Privacy on: list previews **and** detail content hidden ("Note hidden · Show note"); title visible (G1 #5) |
| Emails / phones | Never masked (G1 #4) |
| Search | S1 never indexed; S3 never indexed; S2/S4 matches show masked or "Matches <field>" |
| Notifications | Card-bill bodies already drop amounts while privacy is on. Unchanged |
| Accessibility | A masked value is announced as "<field>, hidden"; toggling privacy is announced; nothing relies on colour |

## 7. Destructive actions (R-DEST)

### 7.1 Tier map (every destructive action in the product)
| Tier | Actions | UI |
|---|---|---|
| **T1 reversible** | Delete one item of any type (login, card, account, document, note, reminder, card bill/statement, holding, vehicle, contact) · archive note · unlink · unpin/unfavourite · balance edit · mark paid / done · bulk delete ≤ 5 documents · share-in import | **No confirm.** Immediate, then an undo toast that **names cascades** ("Deleted HDFC Savings and 1 linked debit card"; "Deleted Passport. Its 1 share link was revoked") |
| **T2 irreversible, scoped** | Delete one file · delete a vehicle paper · revoke a share link · regenerate recovery key · restore with overwrite · sign out another session / other devices / everywhere · remove a device · discard unsyncable changes · clear local data · bulk delete > 5 documents | O-CONFIRM: names the object, one-sentence consequence, destructive button "Delete passport-front.jpg", **Cancel focused by default**. Android Back = Cancel |
| **T3 catastrophic** | Erase vault · delete account | Dedicated flow (§7.3) |
| Not destructive (neutral confirm) | Discard unsaved changes · stay unlocked after restart · sign out with unsynced changes | Neutral styling, specific copy, no red (fixes A-U11, B7) |

Contact deletion stays T1 with its existing guard: it is **disabled while the contact is your profile email/phone**, with the reason shown (CT-11).

### 7.2 Undo window
- Undo toast lifetime **= the store's undo window: 10 s** (`finalizeDelayMs` default, `lib/vault-store-core.ts:294`), for every T1 delete. Fixes B17 (4 s today).
- The toast timer does not extend past the store window (no indefinite pause on hover). If Undo is pressed after the store has finalised, the store's own message is
  shown ("Too late to undo…").
- Undo for balance edits and mark paid keeps the store's refusal rule ("Can't undo. A balance has changed since then.").
- Undo is also reachable by keyboard, through the toast region's hotkey (Sonner's default is believed to be Alt+T; *verify in P5*), and the toast is announced with "Undo available".
  Every T1 action in a detail or list also leaves the user on a screen where the toast is the next focusable region.
- Undo toasts stack at most 3. Older ones collapse into "N more changes".

### 7.3 T3 flow: Erase vault and Delete account (one pattern)
Entry: **only** Settings › Data & backup › Danger zone. Never from search, commands, URLs or a menu next to frequent actions.
Phone: full-screen page with Back = cancel at every step. Desktop: a large dialog. All steps are on one scrolling page (not a wizard), so the consequences stay visible.

1. **What will be erased: counted from current data.** Items per type (logins 42, cards 6, documents 18, …), **all files** = document files + vehicle papers +
   reminder attachments (fixes B6), active share links (they stop working), and what is **kept** (erase: profile, emails & phones, preferences; delete account: nothing,
   plus "you'll be signed out on every device").
2. **Back it up first:** "Export backup" opens O-EXPORT **on top of this flow** and returns here with "Backup saved: vault-2026-12-04.vaultbackup" ticked.
   The contract doesn't record a last-backup date, so nothing is claimed about previous backups (FI-5).
3. **Master password** field.
4. **Type `ERASE`** (or `DELETE` for the account) in a field: case-insensitive, trimmed, `autocomplete="off"`, no autocorrect.
5. **Final button** stays disabled until steps 3 and 4 are valid. It is labelled with the outcome ("Erase 128 items and 47 files"), and its styling is destructive only here.
   Wrong password → inline error, typed phrase kept.
6. **After:** a clear end state. Erase: "Your vault is empty. Your profile and contacts were kept." + Go to Home. Delete account: signed out → login screen with a notice.
Offline: erase works locally per existing logic, if the store allows it (unverified). Delete account needs a connection, so its button is disabled with that reason.

## 8. Feedback and toasts

| Event | Feedback |
|---|---|
| Copy | Toast "Copied <field> for <item>" + clipboard line (§6). Haptic on Android/phone (all copies, not only passwords) |
| Save / add | Toast "<item> saved". Detail shows. Haptic |
| Delete (T1) | Toast with Undo, 10 s, cascade named |
| Mark paid / done | Row updates in place + toast with Undo ("HDFC Regalia marked as paid") and, for cards with autopay, "Update HDFC Savings balance" |
| Balance saved | Inline "Saved · Undo" on the row (no toast per row). Summary toast on Done in Update all |
| Background (SMS, share-in, sync conflict, undecryptable) | Toasts as today. SMS updates add "N balances updated from SMS" with **View** (opens Money) |
| Errors | Inline at the field or section first; a toast only for background failures |
| Placement | Phone: above the tab bar and FAB. Desktop: bottom-right. Never covers the primary action |
| Announcements | All toasts go through polite live regions. Errors are assertive |

## 9. Keyboard

| Scope | Keys |
|---|---|
| Global | ⌘K / Ctrl+K search palette · `/` focus search · ⌘B / Ctrl+B collapse the sidebar · `N` is **not** bound (avoids typing conflicts); "New" is reachable through ⌘K "Add…" |
| Palette | See `navigation.md` §2.4 (↑↓, →← among inline actions, Enter, ⌘C primary copy, Esc) |
| Lists | ↑↓ move the row focus (roving tabindex) · Enter open · Tab reaches the row's inline actions · Space toggles selection in selection mode |
| Detail | Tab order follows visual order: header actions → primary copy fields (Copy, then Reveal) → sections. Esc closes the pane's edit mode (with the discard guard) |
| Tabs (Shared Active/History, kind chips) | Arrow keys, Home/End (SH-03 kept) |
| Forms | Enter submits on desktop (single-line fields), moves to the next field on phone. Checklist: Enter adds, Backspace on an empty line deletes. Tags: Enter/comma add, Backspace removes |
| File viewer | ←/→ previous/next · +/− zoom · Esc close |
| Balance fields | Enter saves (+ next row in Update all) · Esc cancels |
Every shortcut has a visible equivalent. Shortcut hints appear in tooltips and in the palette footer, showing ⌘ on Mac and Ctrl elsewhere.

## 10. Gestures (always with a visible equivalent)

| Gesture | Visible equivalent |
|---|---|
| Swipe down to dismiss a sheet | Close button in the sheet header; Back |
| Swipe between files in the viewer | Previous / Next buttons |
| Pinch / double-tap zoom | Zoom buttons |
| Long-press a row (optional) | The same actions are visible on the row and in the detail |
| Pull to refresh | **Not used** (local-first store; sync status has its own retry) |
| Horizontal scroll of chips | "All types" button opens the full list |
| Carousel swipe | **Removed.** Lists replace every carousel |
No navigation depends on a swipe. Predictive back: no touch targets inside the system gesture insets at the screen edges.

## 11. Motion (functional only)
- Purpose only: show where something came from or went (detail push, sheet rise, row removed, toast entry), and confirm an action (copy check).
- Durations 150–250 ms. Easing and values are decided in P4.
- `prefers-reduced-motion`: transitions become instant or cross-fades. No stagger, no scale.
- Nothing animates on a timer or loop. No skeleton shimmer under reduced motion.
- Count-up numbers and animated charts are not used.

## 12. Touch, focus and accessibility baseline
- Targets ≥ 44 × 44 px with ≥ 8 px spacing on touch layouts. Destructive actions are never adjacent to frequent ones.
- Visible focus on every interactive element. Skip link kept. Landmarks: `nav` (tabs or sidebar), `main`, `search`.
- Icon-only buttons have accessible names that include the object ("Copy IFSC for HDFC Savings").
- Live regions for: privacy state, copy, undo, list counts, sync failure, lock.
- Thumb zone: tab bar, FAB, search tab, row actions and the Update all footer sit in the lower half of the phone screen. Rare and destructive actions sit higher or deeper.
- Haptics (where supported): copy, save, mark paid/done, balance saved, share link created. **Not** on delete or error (consistent set; fixes B-P19/C-U26).
