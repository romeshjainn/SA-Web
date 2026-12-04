# Privacy and security behaviour (user-facing spec)

Phase: P7 spec (brief 04 · S2) · Author: UX Architect · Date: 2026-12-04
Status: authoritative for **what the user sees and experiences** around privacy, locking and destructive actions. It specifies behaviour only.
The requirements stay in `discovery/requirements-privacy.md` (**R-PRIV**) and `discovery/requirements-destructive-actions.md` (**R-DEST**). Owner decisions: `decisions-g1.md`, `decisions-g2.md`.
No store, `lib/`, auth, encryption or sync change is specified here. Code claims cite `file:line` and are marked **[verified]** (read for this document) or **[assumed]**.

## 0. One source per rule

This file owns the rules in the left column. Where another file owns a rule, this file points to it and does not restate it.

| Topic | Authoritative place |
|---|---|
| Privacy mode: scope (per device), storage, default, relation to `maskByDefault`, notifications | **This file §2** |
| Sensitivity classes S1–S4 and the mask format per class | R-PRIV §2 (requirement); `interaction-rules.md` §6 row "Classes" |
| Per-item behaviour matrix (what is masked, revealable, copyable, searchable) | **This file §3** |
| Reveal, one-reveal-per-screen, re-mask timer, Keep shown, screen-reader strings, edit fields | `interaction-rules.md` §6 |
| Copy mechanics (never requires reveal, `markAccessed`, toast naming field and item) | `interaction-rules.md` §6 rows "Copy", "Copy feedback"; §2.1.5 |
| Clipboard wording and what may be promised | **This file §5** |
| Lock triggers, lock screen, unlock, unsaved work on lock | **This file §6–§7** (`interaction-rules.md` §5.7 points here) |
| Destructive tiers, undo model, T3 page | `interaction-rules.md` §7.1–§7.3 |
| Vault erasure and account deletion: privacy and device effects | **This file §8** (flow itself: `interaction-rules.md` §7.3) |
| Search indexing and snippets | `navigation.md` §2.2–§2.3 and `screens/search.md` (Search Specialist) |
| Security issues outside the redesign | **This file §9** (findings stay in `discovery/security-findings.md`, `functional-bugs.md`, `future-improvements.md`) |

**Contradiction recorded (not edited):** R-PRIV §3.1 says privacy mode is "backed by the existing `preferences.maskByDefault`". Owner decision **G2 #3** replaces that:
privacy mode is a device-local UI preference and `maskByDefault` stays untouched. G2 #3 wins; R-PRIV is a discovery document and is not edited here (reported to the orchestrator).

---

## 1. Principles (behavioural summary)
1. **Calm by default.** A device that has never been told otherwise shows nothing sensitive: privacy mode starts **on** (G2 #3).
2. **Secrets never show by accident.** Passwords, CVVs, PINs and recovery keys are always masked, whatever the mode (G1 #3). They copy without being shown.
3. **The user always knows the state.** Privacy state is visible on every unlocked screen and is announced when it changes (`interaction-rules.md` §6 row "Privacy control").
4. **Honest wording.** The UI never promises something the code doesn't guarantee (clipboard clearing, drafts surviving a lock, undo after a deadline, reminders that don't fire).
5. **Locking is a hard stop.** Locking clears reveals, discards unsaved work and makes pending undos final, and the next screen says what was lost (G2 #2).

---

## 2. Privacy mode is per device (G2 #3, ruling D-8)

### 2.1 What it does
Privacy **on** masks S2–S4 everywhere; privacy **off** shows S2–S4; S1 is masked in both. The full effect, including single money values that can be shown while privacy stays on,
is in `interaction-rules.md` §6 rows "Global mode" and "Single money values while privacy is on". This section only defines **where the setting lives**.

### 2.2 How privacy mode works today [verified]
| Fact | Evidence |
|---|---|
| The only privacy setting is the synced vault preference `maskByDefault: boolean` | `lib/types.ts:411-414` |
| Its default is `true` | `lib/vault-store-core.ts:146` (`DEFAULT_PREFERENCES`) |
| Changing it goes through `setPreference`, which persists the `preferences` record like any vault record, so it syncs to every device | `lib/vault-store-core.ts:779-781`; the record is an encrypted vault row in tests (`tests/finance/money-ui.test.tsx:75`) |
| Erase keeps it | `KEPT_ON_ERASE` includes `preferences` (`lib/vault-store-core.ts:145`) |
| **No `lib/` code reads it.** Every reader is a UI component | repo search: only `lib/types.ts` and `lib/vault-store-core.ts` mention it under `lib/`. Confirmed independently by `technical/store-contract.md` §9 G-1 (no per-device privacy exists; `vault:*` lock keys are the precedent) |

UI readers today [verified], all of which the redesign replaces or re-points:

| Reader | What it does with `maskByDefault` |
|---|---|
| `components/layout/privacy-toggle.tsx:10-14` | Top-bar eye: reads it and writes `!masked` through `setPreference`, then toasts "Sensitive values shown/hidden" |
| `components/settings/vault-preferences.tsx:14-18` | Settings switch "Privacy mode", same preference ("Same as the eye toggle in the top bar") |
| `components/common/masked-value.tsx:33,40` | Masks S2 values and shows the reveal button only while it is true |
| `components/documents/document-card.tsx:28-29` | Document face number |
| `components/money/use-show-amounts.ts:7-15` | Per-page amount eye, initialised from it (removed by RM-4) |
| `components/layout/command-search.tsx:74` | Passes `masked` to `searchVault` for privacy-safe snippets |
| `components/reminders/reminder-sync.tsx:20,27` | `showAmounts = !maskByDefault`, passed to `planCardReminders`, which drops amounts from card-bill notification text when false (`lib/reminders/plan.ts:44-47`) |

### 2.3 The redesigned behaviour
| Aspect | Behaviour |
|---|---|
| **Scope** | **This device only.** "Device" means one app install or browser profile on one origin (the Android app and Chrome on the same phone are separate). Turning privacy off on the desktop never changes the phone |
| **Storage** | A device-local, non-sensitive UI preference in `localStorage` (ruling **D-8**). It stores only on/off: no vault data, no user ID, nothing derived from vault contents |
| **Proposed key** [assumed name] | `vault:privacy-mode`, values `"on"` / `"off"`. Follows the existing `vault:` prefix for device preferences (`lib/vault/preferences.ts:1-4`, `components/passwords/password-generator.tsx:34`). Technical identifiers keep the `vault` name (README "Product name") |
| **Where the code lives** | In the UI layer (a hook or small module under `components/`, exact file chosen in `technical/architecture.md`). **Not** in `lib/vault/preferences.ts`: `lib/vault/` is protected (README). UI precedent for a device-local preference in `components/`: `components/passwords/password-generator.tsx:34-51` [verified] |
| **Default on a new device** | **On.** A missing, empty or unreadable value means on |
| **Existing devices after the redesign ships** | The key doesn't exist yet, so every device starts **on**, including one where `maskByDefault` was `false`. Nothing is seeded from `maskByDefault` (open question O-1 records the alternative) |
| **Storage unavailable** (private mode, quota, blocked) | Starts on. Toggling still works for the current page session, held in memory; it is not persisted, and nothing warns the user (the safe state is the default) |
| **Before the client reads storage** (server render, first paint) | Treat as **on**. A masked value may briefly appear masked on a device set to off; an unmasked value must never flash on a device set to on |
| **Several tabs on one device** | All follow the same value. A change in one tab applies to the others through the `storage` event, as the lock preferences already do (`lib/vault/preferences.ts:91-101`) and SHELL-54 requires |
| **Lock, unlock, sign out, sign in** | Privacy mode is unchanged by all of them. (Reveals are cleared on lock: `interaction-rules.md` §6 row "One reveal at a time") |
| **Erase vault** | Unchanged (it is not vault data) |
| **Delete account; Clear local data** | Reset to the default (key removed → on), so the next person to sign in on this device starts private. Recommended, and a UI-layer change: `wipeDeviceData` lives in `components/account/wipe-device-data.ts:26-44` [verified] and today clears device key, notifications, SMS state, share inbox, local DB, keyring cache, offline flag, offline shell and device ID, but **no** device preferences. Owner question O-2 |

### 2.4 Relation to the synced `maskByDefault`
- The redesigned UI **neither reads nor writes** `maskByDefault` (G2 #3: "stays untouched"). The field, its default, its sync, its place in backups and its survival on erase are unchanged.
- Every reader in §2.2 switches to the device-local value. All of them are under `components/`, so the switch stays inside the UI-composition rule (README) [verified: no `lib/` reader].
- **Notifications follow the device-local value of the device that schedules them.** Card-bill notifications are planned on the Android device (`components/reminders/reminder-sync.tsx:24-28`), so the device that shows the notification is the one whose privacy mode applies. `planCardReminders` already takes `showAmounts` as a parameter (`lib/reminders/plan.ts:19,65`), so no `lib/` change is needed [verified]. Changing privacy mode re-plans notifications, as changing `maskByDefault` does today (it is an effect dependency, `reminder-sync.tsx:36`).
- **Test impact (for implementers):** UI tests that seed or toggle `maskByDefault` to see unmasked amounts (`tests/finance/money-ui.test.tsx:75,92`, `tests/finance/card-bills-ui.test.tsx:73`, `tests/dashboard/fixtures.ts:21`) will need the device-local value instead. These are UI tests that assert markup (in scope per README). Store tests that exercise `setPreference("maskByDefault")` (`tests/store/vault-store-core.test.ts:445-451`, `tests/backup/restore-drill.test.ts:135`) are untouched.

### 2.5 Controls and wording
| Place | Control and text |
|---|---|
| Top bar (phone) / content header (desktop) | Switch "Privacy mode", visible state "Privacy on" / "Privacy off" (`interaction-rules.md` §6, `navigation.md` §5) |
| Announcement on toggle | "Privacy on: numbers and amounts hidden on this device. Passwords always stay hidden" / "Privacy off on this device: numbers, amounts and personal details shown. Passwords and CVVs stay hidden". No toast (the switch state and the live region are enough; today's toast `privacy-toggle.tsx:14` is dropped) |
| Settings › Privacy (S-SET-PRIVACY) | Switch "Privacy mode" · "Hide numbers, amounts and personal details. Passwords and CVVs always stay hidden." · **"On this device only. Other devices keep their own setting."** |
| Search / palette command | "Turn privacy on" / "Turn privacy off": never the default row (`navigation.md` §2.2) |

---

## 3. Behaviour per sensitive item

"On" / "Off" = privacy mode on this device. **Reveal** follows `interaction-rules.md` §6 (one at a time, 30 s re-mask, Keep shown). **Copy never needs a reveal.**
Search columns summarise `navigation.md` §2.3; `screens/search.md` is the detailed authority.

| Item | Class | On | Off | Reveal | Copy | Search |
|---|---|---|---|---|---|---|
| Password | S1 | `••••••••` | `••••••••` (G1 #3) | Show password, one at a time | Yes (`lastUsedAt` + `markAccessed`) | Never indexed |
| CVV, card PIN, PIN-like custom fields | S1 | `••••••••` | `••••••••` (G1 #3, G2 #5) | Yes | Yes | Never indexed |
| Recovery key, share passwords | S1 | Masked | Masked | Only where the flow shows them (S-RECOVERY-KEY) | Yes | Never indexed |
| **Credit card number** | S2 | `•••• 4821` (row, detail, card face) | **Full number shown** (G2 #5: follows privacy, like debit) | Show card number; one reveal covers face + field | Yes | Full number matched, shown masked when on |
| Debit card number, bank account number | S2 | `•••• 1234` | Shown | Yes | Yes | As above |
| UPI ID, customer ID, policy, chassis, engine numbers | S2 | `•••• 4821` | Shown | Yes | **UPI ID has its own Copy in D-BANK** (G2 #9) | Matched; masked snippet when on |
| Document number | S2 | `•••• 7781` (row, face, field) | Shown | One reveal covers face + field (B-P20) | Yes | As above |
| **Document files** (photos, PDFs) | contains S2/S4 | **List surfaces** (Vault rows, Home, Search): a type tile instead of the image thumbnail. **Detail:** the inline preview is shown (opening the document is the explicit act). Open full screen: shown | Thumbnails shown | — | Download (not copy) | File **names** indexed (D-3), never contents/OCR |
| Money: balances, owed, bill amounts, net, totals, utilisation %, balance history | S3 | `₹ ••••` | Shown | "Show amount" per value, privacy stays on (FP-4) | — | Never indexed |
| Personal records: DOB, address, document holder and type values, sensitive custom fields | S4 | `••••` + visible label | Shown | Yes | Yes | Label matched; "Matches <label>" when on |
| Notes (preview and content) | S4 | Title shown; preview and content hidden in lists **and** detail ("Note hidden · Show note") (G1 #5) | Shown | Show note | **Copy text works while hidden** (FP-19) | Matched; "Matches note text" when on |
| Login notes, credential custom values | S4 (S1 if the label looks like PIN/CVV) | Masked | Shown (S1 stays masked) | Yes | Yes | Labels indexed |
| Emails and mobile numbers | not sensitive | Shown (G1 #4) | Shown | — | Yes | Indexed, shown. **Do not use `factPreview` to render them:** `lib/personal/details.ts:322` masks phone numbers (`•••• 1234`), which contradicts G1 #4. `lib/` stays read-only; the UI renders the raw value (`factText`, `:315-317`) for emails and phones, on My details and in search (`screens/search.md` §15 C-9) [verified] |
| Item names, banks, networks, expiry dates | not sensitive | Shown | Shown | — | Expiry: Yes | Indexed |
| Card-bill notification text (Android) | S3 | Amount dropped | Amount included | — | — | — |

The document-file row is a direct consequence of R-PRIV §3.2 ("every S1–S4 value masked everywhere"): a passport or card thumbnail can show its number. Whether the detail's inline
preview should also be covered while privacy is on is **open question O-3** (default: shown in the detail, hidden on list surfaces).

---

## 4. Reveal and hide
Owned by `interaction-rules.md` §6. In short: toggle button "Show <field>" with `aria-pressed`; at most one revealed value per screen; turning privacy on, locking, hiding the app
or leaving the screen clears every reveal; turning privacy off never reveals S1; 30 s re-mask (device-local setting, D-8, owner Q-7) that pauses on focus or hover, with "Keep shown".
Edit fields start masked and never reveal on focus (R-PRIV §3.7, `interaction-rules.md` §5.8).

---

## 5. Clipboard: honest wording (B5, SF-3, ruling D-1)

### 5.1 What the code does today [verified, `lib/use-copy.ts`]
- Copy writes the value, then schedules a clear after `CLIPBOARD_CLEAR_MS` = 30 s (`:6`, `:105-111`).
- The clear is **skipped** when the page lost focus or was hidden in the meantime, or another copy/cut happened (`markDirty`, `:60-69`, `:90-94`), **unless** clipboard-read permission
  is granted, in which case it reads the clipboard and clears only if it still holds the value (`:28-47`). When the timer fires while the page has no focus, it waits for the next
  focus (`:63-66`, `:96-100`).
- The toast always says "Clipboard clears in 30s" (`:110`). That is not always true: copy-then-switch-app is the normal path for passwords (J1), and on mobile clipboard-read
  permission is usually not granted [assumed, SF-3 says "verify on device"].

### 5.2 Required wording
| Situation | Toast (title / description) |
|---|---|
| Any successful copy, while clearing is not guaranteed (today: always) | "Copied password for Gmail" / "Clear your clipboard when you're done" |
| Only if SF-3 is fixed so that clearing is guaranteed for that copy | "Copied password for Gmail" / "Clipboard clears in 30 s" |
| Copy failed | "Couldn't copy password for Gmail" (SHELL-25) |
- The title always names **field and item** (`interaction-rules.md` §2.1.5, §6). The change is wording-only in `lib/use-copy.ts`, approved by ruling **D-1** (orchestrator-owned).
- Settings › Privacy explains: "Copied values can stay on your clipboard. RomOS clears it when it can, but other apps and your keyboard may keep a copy."
- The UI never says "securely copied" or implies the copied value is protected once it leaves RomOS.
- Whether the clearing **behaviour** changes (SF-3) is an owner decision; until then the honest line is used.

---

## 6. Lock and unlock

### 6.1 When RomOS locks [verified unless marked]
| Trigger | Behaviour today (kept) | Evidence |
|---|---|---|
| Manual | "Lock vault" (account menu first item on phone; sidebar footer on desktop; command "Lock vault") | `navigation.md` §5 |
| Inactivity | Default **5 min**; options 1, 5, 15, 30, 60 min and Never | `lib/vault/preferences.ts:6,8` |
| App hidden | **Off by default**; when on, after a grace period (default **30 s**; options 0, 15, 30, 60, 300 s). Grace 0 locks as soon as the page is hidden | `lib/vault/preferences.ts:7,9,17-21`; `lib/vault/auto-lock.ts:47,57-61` |
| Another tab locked | The lock is broadcast to the other tabs of the same user, subject to each tab's own lock settings | `lib/vault/session-provider.tsx:79-92` |
| Stay unlocked | Only when inactivity = Never **and** lock-when-hidden is off, and the user confirmed it | `lib/vault/preferences.ts:56-64`; neutral confirm on the switch (RM-16, B7) |

Settings wording (S-SET-SECURITY › Auto-lock):
- Under the auto-lock options: **"Unsaved changes are discarded when RomOS locks."** (G2 #2)
- "Lock when hidden" with "Immediately": "Switching apps, even to paste a password or take a photo, locks RomOS." (FP-3, still an open owner question for the P5 device check)

### 6.2 What locking does (all sizes)
1. The lock screen replaces the whole app (gate). The app tree is unmounted (`components/lock/vault-gate.tsx:83-84` [verified]).
2. Every reveal is cleared. Privacy mode is unchanged.
3. Unsaved work is discarded (§7).
4. Pending undos become final: scheduled file/share cleanups run at once and undo becomes a no-op (`interaction-rules.md` §7.2, verified in 02b). Before a manual lock the account menu
   shows "1 recent delete becomes final" when a U-timed delete is pending (`interaction-rules.md` §7.2).
5. The URL is kept, so after unlock the same screen renders (list, filter, query, detail, edit form reloaded from stored values) (`flows.md` EP-LOCK).
6. A deep link that arrives while locked is held and opened after unlock (`navigation.md` §7).

### 6.3 Lock screen (S-LOCK)
- **The master-password field gets focus automatically on every size** (G2 #1; RM-17 withdrawn). Today's code already does this (`components/lock/lock-screen.tsx:94` `autoFocus` [verified]).
  This is the **only** autofocus on a phone screen apart from Search and O-CAPTURE's text field (`interaction-rules.md` §5.5).
- Page `h1` "RomOS is locked". Visible: Unlock, "Forgot master password?", "Finished here? Sign out", offline chip, lock notices. **No vault content, counts or item names.**
- Wrong password: inline error, field cleared. Rate limit: "Too many attempts. Try again in 24 s" (with the reason).
- Android Back on the gate: recovery → password screen → exit (LK-16; `vault-gate.tsx:77-81` [verified]).
- Recovery screens: today `components/lock/recovery-unlock.tsx:115` and `components/lock/recovery-key-step.tsx:106` also autofocus [verified]. G2 #1 says "lock screen only";
  whether these gate screens count as "the lock screen" is **open question O-4** (default: keep today's autofocus on them, because removing it was never listed as an RM item).

### 6.4 After unlock
- Focus goes to the restored route's `h1` (or the restored detail heading); "Vault unlocked" is announced (`interaction-rules.md` §13).
- **One notice** (not a toast that disappears) at the top of the first screen, combining what the lock cost, then dismissible:
  - unsaved work (§7.2 wording), and/or
  - "RomOS locked, so 1 recent change can no longer be undone" (`interaction-rules.md` §7.2).
- Nothing is shown on the lock screen itself about what was lost (an onlooker sees only that RomOS is locked).

---

## 7. Unsaved work on lock (G2 #2: discard, honest wording, notice after unlock)

### 7.1 What is lost
Everything not stored and not in the URL: edits in an open form (create or edit), an open sheet's input (O-MARK-PAID, O-CAPTURE draft, filters), an in-progress share
(O-SHARE: the link is not created), queued uploads not yet saved, scroll position. Saved data, unsynced changes already in the store, and the URL are kept. Keeping drafts across
a lock is **not** offered: it would keep decrypted content beyond the unlocked session (`docs/ARCHITECTURE.md`, as argued for FP-2), and the owner chose discard.

### 7.2 The notice after unlock
| What was open | Notice text |
|---|---|
| Edit form of an existing item | "RomOS locked, so unsaved changes to Swift were discarded." |
| New-item form | "RomOS locked, so the new password you were adding was discarded." |
| Share in progress | "RomOS locked, so the share link for Passport wasn't created." |
| Sheet with input (mark paid, capture) | "RomOS locked, so what you were entering was discarded." |
| More than one of the above | "RomOS locked, so unsaved changes were discarded." |
- **Only when something was actually dirty** (an untouched form produces no notice).
- **How the item is remembered across the lock:** the UI records, outside the gated tree and **in memory only**, the kind of work (edit / new / share / sheet), the item type and its
  **ID** (never its title, never field values). After unlock the title is looked up from the store by ID. If the item no longer exists, the type alone is used ("unsaved changes to a
  password"). Nothing is written to `localStorage` or the store. Reloading the page or closing the app loses the record, and then no notice is shown (acceptable; never a wrong one).
- The notice is announced politely and has a Close button; it closes on the next navigation.
- Prevention: forms stay short (minimum required fields, `interaction-rules.md` §5.1); the notice is the honest fallback, not a warning before every lock.

---

## 8. Destructive actions, vault erasure, account deletion

### 8.1 Destructive actions
Tiers, undo lifetimes, cascades, focus after undo and the T3 page: `interaction-rules.md` §7.1–§7.3 (R-DEST binding). Privacy- and security-specific points owned here:
- Destructive styling is used **only** on T2 confirm buttons and the T3 final button (`interaction-rules.md` §7.1 "Not destructive").
- No destructive action is reachable from Search, the palette, a URL or a menu next to frequent actions (`navigation.md` §2.2, `information-architecture.md` §5.1.6).
- Undo toasts name the item and the cascade; they never show S1–S3 values (e.g. "Deleted HDFC Savings", not the account number or balance).
- The ten single-item confirm removals (RM-20) are still **awaiting the owner** in `removals-review.md`; until approved, T1 is specified per R-DEST/G1 and RM-20 is not treated as final.

### 8.2 Erase vault (T3)
Flow: `interaction-rules.md` §7.3. Additional behaviour:
- What is kept is stated from code: profile, emails & phones, preferences (`KEPT_ON_ERASE`, `lib/vault-store-core.ts:145` [verified]). Because `maskByDefault` is in preferences, it
  survives, and the device-local privacy mode is unaffected; neither is mentioned to the user (they aren't vault content).
- Active share links are revoked as part of erase (`eraseAll` through `cleanupFor`, verified in 02b); the count is shown in step 1.
- After erase: privacy mode unchanged, user stays signed in and unlocked, Home shows the empty-vault welcome.

### 8.3 Delete account (T3)
Flow: `interaction-rules.md` §7.3 (password + typed `DELETE`; device count only when the sessions list is available, D-7; needs a connection).
Device effects [verified]: `components/account/delete-account-dialog.tsx:56` calls `wipeDeviceData`, which removes this device's key, notifications, SMS state, share inbox,
local database, keyring cache, offline flag, offline shell and device ID (`components/account/wipe-device-data.ts:26-44`). It does **not** remove device preferences
(lock settings, generator options). The redesign adds the privacy-mode reset (§2.3, O-2). After deletion: login screen with a notice.

---

## 9. Security issues needing backend or security remediation (not fixed by the redesign)

| # | Issue | Class and source | Why the UI can't fix it | UI stance meanwhile |
|---|---|---|---|---|
| 1 | **Clipboard clearing isn't guaranteed** (skipped after app switch without clipboard-read permission) | Security SF-3; defect B5 | Behaviour change in `lib/use-copy.ts` beyond wording needs an owner decision; OS clipboard history is outside the web app | Honest wording (§5) |
| 2 | **Orphaned files after session end**: pending file/share cleanups are cancelled, not run, when a session ends | Protected defect **B19** (`lib/vault-store-core.ts:847-851`); future improvement **F9** | Protected store logic | Undo copy never claims files were removed when a session ended; deleted-document toasts state the 10 s deadline only |
| 3 | SF-1 residue: old commit objects still in the reflog; `.next` cache contains the old value; rotate the password if it was real | Security SF-1 (owner actions) | Git/history and credentials, not UI | — |
| 4 | SF-2 residue: harness code may still be compiled into production chunks | Security SF-2 | Build configuration | — |
| 5 | No screenshot protection / app-switcher blur on Android (`FLAG_SECURE`) | Future improvement **F6**; R-PRIV §3.12 | Native shell (`android/`) | Privacy on by default limits what the switcher shows |
| 6 | Android 13+ clipboard preview and keyboard clipboard history can show copied secrets; marking clips as sensitive needs native code | Not yet classified [assumed: Android API behaviour, not verified in this repo] | Native shell | §5 wording ("other apps and your keyboard may keep a copy"). Proposed for `security-findings.md` by the orchestrator |
| 7 | Undo window for deletes with files or links is fixed at 10 s (WCAG 2.2.1 time limit) | Future improvement **FI-9** | `finalizeDelayMs` is a store option | Toast states the real deadline |
| 8 | No biometric unlock or re-authentication before reveal | **FI-6** | Auth and native | Re-mask timer and lock settings |
| 9 | Device-local privacy mode is stored unencrypted in `localStorage` and can be flipped by anyone with access to the unlocked browser profile | Accepted by ruling D-8 (non-sensitive) | — | Default on; it reveals nothing by itself |

---

## 10. Open questions (owner or orchestrator)
| # | Question | Default used until answered |
|---|---|---|
| **O-1** | On devices that already exist when the redesign ships, should privacy mode start **on** (G2 #3 default) or be seeded once from the synced `maskByDefault`? | **On** (no seeding): simplest, and it fails safe |
| **O-2** | Reset this device's privacy mode to on during Delete account and Clear local data? (UI-layer change in `components/account/wipe-device-data.ts`) | **Yes** |
| **O-3** | Should the inline file preview in a document's detail also be covered while privacy is on ("Preview hidden · Show preview")? | No: covered on list surfaces only |
| **O-4** | Do the recovery gate screens (S-RECOVERY, S-RECOVERY-KEY) keep today's autofocus under G2 #1 ("lock screen only")? | Keep (no unlisted removal) |
| **O-5** | Android clipboard-sensitivity flag (§9 #6): add to `security-findings.md`? | Orchestrator to classify |

---

## 11. Verified vs assumed
**Verified for this document (read-only):** `Preferences` type (`lib/types.ts:411-414`); default and erase-kept list (`lib/vault-store-core.ts:145-146`); `setPreference` persistence (`:779-781`);
every `maskByDefault` reader (`components/common/masked-value.tsx`, `components/documents/document-card.tsx`, `components/layout/command-search.tsx`, `components/layout/privacy-toggle.tsx`,
`components/money/use-show-amounts.ts`, `components/reminders/reminder-sync.tsx`, `components/settings/vault-preferences.tsx`) and that no `lib/` module reads it; `planCardReminders`
takes `showAmounts` (`lib/reminders/plan.ts:19,44-47,65`); device-preference conventions and cross-tab `storage` sync (`lib/vault/preferences.ts:1-131`); UI-layer precedent
(`components/passwords/password-generator.tsx:34-51`); lock defaults and triggers (`lib/vault/preferences.ts`, `lib/vault/auto-lock.ts`, `lib/vault/session-provider.tsx:79-92`);
gate unmount and gate Back (`components/lock/vault-gate.tsx:77-84`); autofocus on lock and recovery screens; clipboard logic (`lib/use-copy.ts:1-118`); device wipe contents
(`components/account/wipe-device-data.ts:26-44`, `delete-account-dialog.tsx:56`); test files that touch `maskByDefault`.
**Taken from earlier verified work without re-reading:** undo/cleanup timing and lock disposal (`rationale.md` §10, 02b); `eraseAll` revoking shares.
**Assumed:** the key name `vault:privacy-mode` (a proposal); that clipboard-read permission is usually not granted on mobile (SF-3, device check); Android clipboard preview behaviour (§9 #6);
that holding `{kind, type, id}` outside the gated tree survives the gate's unmount (it must live above `VaultGate`, P5 check).
