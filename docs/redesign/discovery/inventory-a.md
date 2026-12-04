# Discovery Inventory A: Credentials and identity

Agent: Product Discovery Researcher A · Phase 1 · Written 2026-12-04 · Branch `redesign/romos` @ `0fbeb60`
Method: code reading only (no running app, no screenshots). Every claim cites a file. **(inferred)** marks conclusions drawn from code that need the running app to confirm.
Scope: Passwords, Emails & mobile, personal details, Settings (all 8 sections), lock/unlock and master-password flows, login UI, Shared links (owner list and public viewer).
This file describes and assesses. It proposes no designs.

Conventions:
- **Tap counts** start from the module's list screen unless stated. "Mobile" means viewport < 768px, the `useIsDesktop()` breakpoint (`lib/use-media-query.ts:17`). Overlays switch at that breakpoint: `DetailOverlay` is a right Sheet on desktop and a bottom Drawer on mobile (`components/common/detail-overlay.tsx:20-47`). `FormOverlay` is a Dialog on desktop and a Drawer on mobile (`components/common/form-overlay.tsx:115-161`). `SettingsOverlay` is a Dialog on desktop and a Drawer on mobile (`components/settings/settings-overlay.tsx:48-98`).
- "Masked" means the value is hidden until the user reveals it.

---

## 0. Shared building blocks used by this domain

| Piece | Behaviour that matters for the redesign | Source |
|---|---|---|
| `useCopy` / `copyText` | Every copy shows a toast: "Copied X · Clipboard clears in 30s". It clears the clipboard 30s later, but only if the value is unchanged. If the page was hidden or lost focus (for example the user switched to another app to paste) and clipboard read permission isn't granted, the clipboard is **not** cleared (`entry.dirty`). If the page isn't focused at 30s, clearing waits for the next focus. A failed copy shows the toast "Couldn't copy X". The button icon turns into a check for 1.5s | `lib/use-copy.ts:6,38-55,57-103,105-121,123-141` |
| `haptic()` | `navigator.vibrate` patterns tap/success/warning. Used on password copy, credential save and contact save | `lib/haptics.ts`; `components/passwords/quick-copy-button.tsx:30`, `password-field.tsx:47`, `passwords-view.tsx:179`, `contacts-view.tsx:145` |
| `FormOverlay` | Dirty guard: closing (Cancel, Escape, outside tap, Android back) with unsaved changes opens "Discard unsaved changes?" with "Keep editing" / "Discard changes". It also adds a `beforeunload` guard while dirty. On the **mobile drawer only**, Enter in a text input moves focus to the next field. Submit sits in the footer, outside the form (`form=` attribute) | `components/common/form-overlay.tsx:28-34,55-60,72-96,100-113,142-157` |
| `DetailOverlay` | Header slot, truncated title and description, scroll body, optional footer | `components/common/detail-overlay.tsx` |
| `ConfirmDeleteDialog` | AlertDialog whose confirm button is always `variant="destructive"`. It is also reused for non-delete confirmations (stay unlocked, discard, replace backup) | `components/common/confirm-delete-dialog.tsx:34`; see §4 |
| `CopyField` | Label + value + copy button. **Never masks.** Shows "—" when empty | `components/common/copy-field.tsx:17-43` |
| `MaskedValue` | Masks only when the global `preferences.maskByDefault` is on, with per-field eye toggle + copy. **Not used by Passwords or Contacts** | `components/common/masked-value.tsx:29-64` |
| `SecretInput` | Password-type input with eye toggle (optional copy) | `components/common/secret-input.tsx` |
| `PasswordInput` (auth) | Separate password input with eye toggle, used by lock, login, backup and delete dialogs and the share viewer | `components/auth/password-input.tsx` |
| `EmptyState` | Dashed card with icon art, title, description and action slot | `components/common/empty-state.tsx` |
| `CustomFieldsEditor` | Rows of label/value pairs, "Add field", personal-detail suggestions per label | `components/common/custom-fields-editor.tsx` |
| `DetailAccordion` | Multi-open accordion, all sections collapsed by default | `components/common/detail-accordion.tsx:7-12` |
| `RelatedItemsSection` (relations, owned by Agent B) | "Related"/"Used in" list grouped by collection, with "Link item" picker, unlink + Undo toast, and "Suggested from your documents". Shows a skeleton while the store phase is loading | `components/relations/related-items-section.tsx:26-176` |
| Undo on delete | `actions.remove` returns an undo function. Items with attachments or share links are finalized after 10s ("Too late to undo…"). Credentials and contacts have no attachments, so undo stays available until the session is disposed **(inferred)** | `lib/vault-store-core.ts:150,294,685-719` |
| Android back | Closes the top open dialog/menu/listbox by dispatching Escape. Otherwise uses screen handlers (lock screen: recovery → password), else history back. On root paths, a second back press within 2s exits the app | `lib/native/back-navigation.ts:1-90`; `components/layout/android-back-handler.tsx:23-26`; `components/lock/vault-gate.tsx:77-81` |
| Route skeletons | While the store loads, `VaultContent` shows a per-route skeleton (passwords, emails-mobile, shared, settings) | `components/layout/vault-content.tsx` (owned by Agent C) |
| Mobile add FAB | On `/passwords` and `/emails-mobile` the floating + links to `?new=1`. On `/shared` (no `addLabel`) it opens the generic Quick Add menu. It is hidden on `/settings*` | `components/layout/bottom-tab-bar.tsx:47-66`; `lib/nav.ts:43,58-59,113-117` |
| Navigation entry points | Bottom tab bar: Home, Documents, Cards, **Passwords**, More. Emails & Mobile, Shared and Settings are reachable on mobile only via "More" | `components/layout/bottom-tab-bar.tsx:11-16,74-83` |

---

## 1. Passwords

### 1.1 Route `/passwords`
- Page: `app/(app)/passwords/page.tsx`. URL params: `?id=<credentialId>` opens that login's detail. `?new=1` opens the add form. Once the overlay closes, the URL is replaced with `/passwords` (`components/passwords/passwords-view.tsx:105-108`). An `?id` that isn't loaded yet is held for 1.5s, then the toast "That password isn't in your vault anymore" appears (`passwords-view.tsx:36,70,88-103`).
- Inbound deep links: Quick Add "Password" (`lib/nav.ts:69`), mobile FAB, command search results (`lib/relations.ts:348-350`), contact "Used in" (`lib/selectors.ts:53-55`), Home security-score tile (first tip href `/passwords`, `lib/security-score.ts:23,33`; `components/dashboard/dashboard-view.tsx:62`).
- Loading: route skeleton `app/(app)/passwords/loading.tsx` (header, search, chips, pinned tiles, 6 rows).
- Purpose: store logins and reach username and password quickly.

**List screen (`passwords-view.tsx:329-394`)**
- Header: "Your passwords", "{n} saved · {w} weak · {r} reused · {o} old" (counts coloured) (`:333-340`).
- Buttons: "Generate" (outline, all sizes) and "Add password" (**hidden on mobile**, `max-md:hidden`, `:347`). Mobile adds through the FAB.
- Toolbar (`components/passwords/passwords-toolbar.tsx`):
  - Search "Search logins…". It matches name, username, URL, notes, category label and custom field labels and values (`lib/credentials.ts:111-121`). Clear-X button. The **`/` key** focuses search (when not typing or in a dialog). A `/` hint shows at `lg` (`passwords-toolbar.tsx:29-38,64-68`).
  - Sort select: "Name" / "Last used" (`:24,81-93`). Not persisted (local state).
  - Filter chips: All, "Needs attention" (shown only if count > 0), one chip per category with count > 0 (Social, Banking, Work, Shopping, Email, Other) (`:40-46`; `lib/credentials.ts:9-16`). Chips scroll horizontally on mobile and wrap on desktop.
  - Filter, search and sort are **not reflected in the URL**.
- Pinned strip (only when not filtering and at least one is pinned): heading "Pinned · Tap the key to copy the password". Tiles have a monogram, a key quick-copy and the name (opens detail). They scroll horizontally on mobile and form a 3/5-column grid on desktop (`components/passwords/pinned-strip.tsx`).
- "All passwords" list (`passwords-view.tsx:368-370`). Sticky section header with meta "A–Z · same sites grouped" or "Recently used first…". Logins on the same registrable domain are **grouped into an accordion** (`lib/credentials.ts:46-53,89-109`; `credential-group.tsx`). Groups are **collapsed by default** when not filtering and **open by default** when filtering (`passwords-view.tsx:207-220`). The group row shows the shortest name, a count, a pin marker, a health indicator and the joined usernames.
- Row (`components/passwords/credential-row.tsx`):
  - Monogram SiteMark tinted by category (`site-mark.tsx`). There is no favicon.
  - Name (or username inside a group) and username · host.
  - Desktop only: masked "••••••••••" and health text (`:52-57`). `lg` only: "last used" label (`:59-61`).
  - Health on mobile: one compact icon + label (`:44`; `health-indicator.tsx`).
  - Actions: **username quick-copy, desktop only and revealed on hover/focus** (`:64-74`). **Password quick-copy on all sizes** (`:75`). "More" menu (`:76`).
  - Tapping the row opens detail.
- Row "More" menu (`credential-row-menu.tsx`): View details · Edit login · Pin to top / Unpin · Open website (only if URL is safe) · Delete login (destructive).
- Copying the password from a row, tile or detail calls `touch()`, which **saves the credential with a new `lastUsedAt`**, so every copy is an encrypted write and a sync change **(inferred from `passwords-view.tsx:136-139`)**. "Open website" also touches.

**States**
- Empty vault: "No passwords yet" with "Add password" + "Generator" (`passwords-view.tsx:307-327`).
- No results: "No logins match “q”" or "Nothing in {filter}". Needs attention with no query shows "Every password is strong, unique and changed within the last year." Action: "Clear search and filters" (`:376-390`).
- Loading: route skeleton plus store-phase skeleton (§0).
- Error, offline, locked: no module-specific UI. Handled by `VaultContent` and `VaultGate` (§5) **(inferred)**.

### 1.2 Overlay: Credential detail (`components/passwords/credential-detail.tsx`)
Entry: tap row/tile, menu "View details", `?id=`. Sheet on desktop, drawer on mobile.
- Header: large monogram, name, host (or category label).
- Health warnings (weak / reused, naming up to 3 other logins / old), each with an explanation, plus an "Update saved password" button that opens edit (`:58-77,114-127`).
- Field list:
  - Username: `CopyField`, **not masked**. Label "Username · {contact label}" if linked to a contact (`:130`).
  - Password: **always masked** "••••••••••••" with eye reveal, copy and strength meter (`password-field.tsx`). Reveal resets each time the sheet opens (`key` includes `open`, `:131`). It **ignores the global privacy mode**.
  - Website: host + external-open icon (touches). If the URL is unsafe: "This link can't be opened safely. Edit it to fix." (`:132-147`).
- Related items section (`:150`).
- Accordion (all collapsed): Recovery (contact value with copy + link "View in Emails & mobile" → `/emails-mobile?id=`), Custom fields (each `CopyField`, **unmasked**), Notes (plain text, **unmasked**), Details (category, last used, password changed, last updated, added) (`:152-195`).
- Footer "Encrypted in your vault" (`:197-200`).
- Footer actions: "Edit login" (outline, full width) + "More" (Pin/Unpin, Delete login) (`:86-111`). Open website is in the field list, not the footer. Pin, edit and delete are each reachable in 2 places (row menu and detail).
- Opening the detail marks the item accessed (`useTrackAccess`, `passwords-view.tsx:112`; `lib/vault-store.tsx:357-363`).

### 1.3 Overlay: Add / Edit login (`components/passwords/credential-form.tsx` inside `FormOverlay`)
Entry: Add button (desktop), FAB / `?new=1`, empty state, row menu "Edit login", detail "Edit login", warning "Update saved password", generator "Save as a password".
- Title "Add password" / "Edit {name}". Description "Enter the website and we'll suggest the name. Only a name and password are required." Submit "Save password" / "Save changes" (`passwords-view.tsx:273-282`).
- Field order (`credential-form.tsx:173-434`):
  1. **Website** (optional, URL input). Typing suggests the name (`siteNameFromUrl`) and detects the category from the domain until the user picks one (`:101-113`; `lib/credentials.ts:55-73`). Hint "Saved as {normalized}". Validated on blur.
  2. **Name** (required) with live monogram preview.
  3. **Username or email** (optional). `UsernameField` has a book icon dropdown of saved emails and mobile numbers (`username-field.tsx`), plus "Use {fact}" chips from personal details when empty (`components/personal/personal-suggestions.tsx`). Hint shows "Linked to your {label} email" when the value matches a contact. The link (`contactId`) is set automatically on save (`credential-form.tsx:85-86,157`).
  4. **Password** (required, `SecretInput`: masked, eye toggle, mono, `autoComplete="new-password"`). Buttons: **Paste** (clipboard read; error toast tells the user to long-press to paste, `:119-131`) and **Generate**, which toggles an inline generator panel. Live strength meter + feedback. Reuse warning "Same password as X, Y and N more" (`:300-311`).
  5. "More details" accordion (collapsed; opens automatically if the first error is inside it): Category select · Recovery email or number (select of contacts, disabled with a hint if there are none, plus personal suggestions) · "Pin to top" switch · Notes (placeholder "Security questions, PIN hints, recovery steps…") · Custom fields.
- Validation on submit focuses the first invalid field in order url → name → username → password → notes → custom fields (`:133-148`; `lib/credentials.ts:129-158`). Name, username and password are also checked on blur.
- `passwordChangedAt` updates only if the password changed (`:168`).
- No field links related items. Relations exist only in detail.
- Save: haptic, toast "{name} added/saved". A new item becomes the selected one, but the detail does **not** open after adding. Edit opened from detail returns to detail on close (`passwords-view.tsx:146-157,177-183`).
- A generated password pre-filled from the generator counts as unsaved (`credential-form.tsx:83`).

### 1.4 Overlay: Password generator (`generator-dialog.tsx`, `password-generator.tsx`)
Entry: "Generate" header button, empty-state "Generator". The inline version sits inside the form.
- Desktop dialog / mobile drawer "Password generator".
- Output: colourised characters, regenerate, copy (clipboard clear applies), strength meter.
- Length 8–64 with −/+ buttons and slider (default 20). Switches: Uppercase, Lowercase, Numbers, Symbols (the last enabled one can't be turned off). "Avoid look-alikes" (I l 1 O 0 o).
- **Options persist in `localStorage` key `vault:password-generator`** (`password-generator.tsx:34-55`).
- Primary: "Save as a password" closes the generator, waits 200ms, then opens the add form with the password pre-filled (`passwords-view.tsx:159-165`). Inside the form the button label is "Use this password".

### 1.5 Deletion
Menu or detail → "Delete {name}?" AlertDialog: "The login for {username or host} will be removed from your vault. Your account on the site isn't affected." with "Delete login". Toast "{name} deleted" with **Undo** (`passwords-view.tsx:172-175,185-190,296-303`).

### 1.6 Pinning
Toggle from menu, detail "More" or form switch. Toast "{name} pinned to top" / "unpinned" (`passwords-view.tsx:167-170`). Menu icon is a Star while the list marker is a Pin (`credential-row-menu.tsx:48`; `credential-row.tsx:43`).

### 1.7 Password health engine (logic consumed by the UI)
- Strength 0–4 ("Very weak"…"Very strong"). Weak means score ≤ 1. Rules: length/class thresholds, passphrase bonus, common-word/leet and sequence penalties (`lib/password-health.ts:68-100`).
- Reused: identical password string on another credential. Old: `passwordChangedAt` more than 365 days ago (`:5,126-156`).
- Security score (Home KPI): 100 − 60×atRisk/total − 10×old/total − 15 if no recovery key − 10 if auto-lock Never − 5 if stay-unlocked. Tips link to `/passwords` or `/settings/security` (`lib/security-score.ts`). Tips link to `/passwords` **without** the "Needs attention" filter, because filters can't be set by URL.

---

## 2. Emails & mobile numbers

### 2.1 Route `/emails-mobile`
- Page: `app/(app)/emails-mobile/page.tsx`. Params `?id=` (pending for 2s, then the toast "That email or mobile number isn't in your vault anymore") and `?new=1`. The URL is replaced after use (`components/contacts/contacts-view.tsx:28,49-78`). There is **no param to pre-select the kind**; a new contact defaults to email unless the Mobile filter is active (`:117`). Quick Add "Email or mobile number" therefore always opens as Email (`lib/nav.ts:81`).
- Inbound: Quick Add, FAB, password detail Recovery link, search, Settings › Profile "Manage in Emails & Mobile" (`components/settings/profile-details.tsx:153-159`).
- Loading skeleton `app/(app)/emails-mobile/loading.tsx`.
- Purpose: one list of the owner's email addresses and phone numbers, reused by logins, bank accounts and the profile.

**List screen (`contacts-view.tsx:231-323`)**
- Header "Emails & mobile numbers", "{n} emails · {m} mobile numbers". Add button **hidden on mobile** (`:241`).
- Search "Search by address, number or label" matches value, label and note. A phone matches by digits once 3 or more digits are typed (`:91-96`). Result count is announced through `aria-live` (`:293-297`). There is no `/` shortcut (inconsistent with Passwords).
- Segmented filter All / Email / Mobile with counts (`:271-281`; `segmented-control.tsx`).
- Groups "Emails" and "Mobile numbers", sorted primary first then by label (`contact-kinds.ts:59-61`), meta "Primary first".
- Row (`contact-row.tsx`): kind chip, value (mono), "Primary" badge, label, usage "Used in N items" / "Not used yet" (inline on mobile, right column on desktop), copy button (1 tap). Values are **not masked**.
- Usage count = relation index entries + 1 if used by the profile (`contacts-view.tsx:80-83`).

**States**
- Empty vault: "No emails or mobile numbers yet" with "Add email" and "Add mobile number" (`:209-229`).
- A filtered kind with none: per-kind empty state with "Add email" / "Add mobile number" (`:305-317`).
- Search with no results: "No results for “q”" + "Clear search" (`:285-290`).

### 2.2 Overlay: Contact detail (`contact-detail.tsx`)
- Header: kind chip, title = label, description = "Email address" / "Mobile number".
- Fields: value (`CopyField`, mono, unmasked) and Status "Primary/Secondary {kind}".
- If the contact is used by the profile: link row "Shown on your profile" → `/settings/profile`.
- "Used in" related section (implicit edges from credentials' `contactId`/`recoveryContactId`, bank links, explicit links).
- "More details" accordion: note, added-on date.
- Footer: "Edit {kind}" (**primary/filled** button, whereas Passwords uses outline) + "More" menu opening upward: "Make primary" (disabled with "Already primary" when primary) and "Delete {noun}". Delete is **disabled when the contact is on the profile**, with the inline hint "Change your profile email first" (`:54-77`).
- There are **no call, SMS or email (mailto/tel) actions**.

### 2.3 Overlay: Add / Edit contact (`contact-form.tsx`, owns its own `FormOverlay`)
- Type segmented (Email | Mobile number), **disabled when editing** (`:104-111`).
- Value (required; email/phone input meta; normalized and formatted on blur). A soft **duplicate warning**, "Already saved as “X”. You can still save a second copy." (`:135-140`).
- Label (required, max 40, hint "like Personal, Work or Jio").
- "Primary {kind}" switch. On by default for the first contact of a kind. Hint explains which contact it replaces (`:87-91,156-165`).
- "More details" accordion: Note (max 500).
- Errors show only after the first submit (`submitted` flag) (`:44,51-55`).
- Save: haptic, toast "{Email|Mobile number} added/saved". Becoming primary clears other primaries of that kind and **updates `profile.emailId`/`phoneId`**, swapping with `altPhoneId` when needed (`contacts-view.tsx:125-148`).

### 2.4 Deletion
AlertDialog "Delete {value}?" whose description lists what uses it ("Your profile, HDFC account, X login use it…"), linked items that will be unlinked, and a loss-of-primary warning. Confirm label "Delete {kind}". Toast with Undo (`contacts-view.tsx:150-176,198-205`). The store strips the reference from credentials and bank accounts (`lib/vault-store-core.ts:219-230`). Undo restores those changed items (`:716-717`).

---

## 3. Personal details (cross-cutting)

There is no screen. It is a derived model built in the store provider from profile, contacts and documents (`lib/vault-store.tsx:297-298`; `lib/personal/details.ts:211-288`).
- Facts: full name, DOB, gender, blood group, father's name, nationality, place of birth, email, phone, alternate phone, address, city, country, Aadhaar, PAN, passport (+ issue, expiry, place), driving licence (+ expiry), voter ID (`details.ts:16-38`). Sources: profile (confirmed), documents whose holder matches the owner name (confirmed) or partially matches (unconfirmed), and expired documents (labelled).
- UI surfaces:
  - `PersonalSuggestions` chips "Use {label} {preview} · {source}". They appear only while the field is empty. Identity numbers and phones preview as "•••• 1234" (`components/personal/personal-suggestions.tsx`; `details.ts:319-324`).
  - Used in: credential form (username, recovery), custom fields editor (by label alias, `details.ts:172-180`), and document, bank, credit card and vehicle forms.
  - "Suggested from your documents" in Related items (`details.ts:350-358`).
- The owner name falls back to a **hard-coded `OWNER_NAME` constant** (`lib/personal/owner.ts`). It is used when the profile name is empty, by `SampleDataButton` (`components/settings/sample-data-button.tsx:20`). Ownership matching uses `profile.name` (`details.ts:212`).
- Editing personal details happens only in Settings › Profile (name, DOB, contacts, city, country) and in documents. **Address, gender, blood group and similar can't be edited in Profile.** They come only from documents.

---

## 4. Settings

### 4.1 Routes and navigation
- `/settings` (`app/(app)/settings/page.tsx`): at `lg+` it renders the **Profile** section next to the list. Below `lg` it shows only the list (`settings-list.tsx:20`: list hidden below `lg` once inside a section).
- `/settings/[section]` for `profile | security | vault | reminders | appearance | data | offline | about` (`components/settings/settings-sections.ts`; `generateStaticParams` in `app/(app)/settings/[section]/page.tsx`). Unknown section → `notFound()`. Loading skeleton `[section]/loading.tsx`, plus the `VaultContent` settings skeleton.
- Layout: 2 columns at `lg` (14rem list + content, max 2xl) (`settings/layout.tsx`).
- Section header: back arrow "Back to settings" (below `lg`, `Link replace`), icon (`lg`), title + description (`settings-detail.tsx:83-111`).
- Groups: Account (Profile, Security) · Preferences (Privacy [id `vault`], Reminders, Appearance) · Data (Data & backup, Offline, About).
- Entry: account menu "Settings" (`components/layout/account-button.tsx:57-61`), sidebar, mobile "More" sheet. Mobile path to a section: More → Settings → section = 3 taps.
- Branding: copy says "Vault" throughout (for example `settings-sections.ts:9,13`; `lib/settings-sections.ts:7` `appInfo.name: "Vault"`; `lock-shell.tsx:10`; `(auth)/layout.tsx:25`; `app/s/layout.tsx:17`). G0 requires RomOS branding. Two settings-section files exist: `components/settings/settings-sections.ts` (used) and `lib/settings-sections.ts`, which exports only `appInfo`. Credits are duplicated with different content (`lib/settings-sections.ts:11-17` vs `settings-detail.tsx:19-26`).

### 4.2 Profile (`profile-details.tsx`)
- Overview card: avatar initials, name or "Add your name", subtitle = profile email or "Personal vault". "Member since" and "Account ID" (`VLT-XXXX-XXXX`) with a skeleton while loading (`:22-54,72-90`; `components/account/use-account.ts:26-29`).
- "Personal details": Full name, Date of birth (DatePicker, not in the future and not more than MAX_AGE_YEARS ago). Each is an inline-edit row: pencil → form with Cancel / "Save changes", Escape cancels, focus returns to the pencil (`profile-field-row.tsx`).
- "Contact": selects for Email (required, no "None"), Mobile, Alternate phone (optional, excludes Mobile). If no contacts exist: static "No emails saved in your vault yet." Link "Manage in Emails & Mobile".
- "Address": City, Country.
- Each save: toast "Profile saved · Encrypted and synced to your devices." **No undo** (`:65-68`).
- **Two-way inconsistency**: choosing an email or mobile here only updates `profile.*Id`. It does **not** set or clear `contact.primary` (`profile-details.tsx:125,137-139`), while "Make primary" in Contacts updates both (`contacts-view.tsx:125-138`). "Primary" in Emails & mobile can therefore disagree with the profile.

### 4.3 Security (`security-settings.tsx`, `master-password-section.tsx`)
One long page with 7 groups:
1. **Master password**:
   - Status row: "Vault is unlocked on this device"; offline-keys note; badge "Recovery key set" / "No recovery key".
   - "Change master password" → **Change** opens a dialog (§4.3a).
   - "Recovery key" → "Create key" / "Create new key" opens a dialog (§4.3b).
   - Both are disabled unless unlocked.
2. **Auto-lock** (device-local; `lib/vault/preferences.ts:6-21`):
   - "Lock after inactivity" select: 1, 5 (default), 15, 30, 60 min, Never.
   - "Lock when hidden" switch (default off) + "When hidden, lock" select: Immediately, 15s, 30s (default), 1 min, 5 min.
   - "Stay unlocked on this device" switch: enabled only when inactivity is Never and Lock when hidden is off.
   - "Lock now" ("in every open tab").
   - **Selecting Never immediately opens a confirm about a different setting**: "Stay unlocked after a restart?", with the destructive-styled "Stay unlocked" and "Ask for my password" (`master-password-section.tsx:31-36,149-160`).
   - Activity events that reset the idle timer: pointerdown, pointermove, keydown, wheel, touchstart, plus a check on focus (`lib/vault/auto-lock.ts:16,55-80`).
3. **Where you're signed in**:
   - Sessions list. Each row: device icon, name, "This device" badge, "Active {relative}", "Signed in {relative}", approximate location, IP, and a "Sign out" button per other session (`components/account/session-row.tsx`).
   - Refresh icon. "Sign out other devices" and "Sign out everywhere", each confirmed (`sessions-panel.tsx:32-52`).
   - States: loading skeleton, error + Retry, "ended" + "Sign in again", empty "No active sessions were found." (`:165-207`).
   - Failure toasts have a "Try again" action (`:71-77`).
4. **Device history** (`devices-list.tsx`):
   - Devices with badges (This device, Trusted, Signed out) and "Offline on".
   - The current device has a "Trust this device" switch. Its explanation says trust only labels the device in this list.
   - Other devices can be removed (trash, confirmed).
   - States: skeleton, error + Retry, empty.
5. **Recent security activity**: last 20 events, warning-toned icons, relative time. States: skeleton, error + Retry, ended, empty (`security-activity.tsx`).
6. **This device**: "Sign out" (`components/auth/sign-out-button.tsx`). Sign-out while offline is refused with the toast "Couldn't sign out" (`components/auth/use-sign-out.ts:23-27`).
7. **Danger zone**: "Delete account" (§4.6c). **Duplicate of the same control in Data & backup.**

**4.3a Change master password dialog** (`change-master-password-dialog.tsx`):
- Fields: current password, new password + confirm (`MasterPasswordFields`: hint "At least 12 characters", strength meter; `lib/vault/policy.ts:3`).
- Validation: same-as-current, mismatch, weak.
- Live 3-step progress: Check → Encrypt → Save.
- The dialog can't be dismissed while pending (`settings-overlay.tsx:42-46`).
- On success: toast "Master password changed · Vault is locked…" The device locks, other devices are signed out, and the sign-in password is realigned. If realignment fails, a 15s error toast explains that sign-in still uses the old password (`:111-133`).
- Errors: wrong password clears and refocuses the current field; network errors append "Your master password hasn't changed."

**4.3b Create / regenerate recovery key dialog** (`regenerate-recovery-key-dialog.tsx`):
- Master password → key shown in a **locked** overlay with no close and no footer (`settings-overlay.tsx:25,57,80`).
- Then `RecoveryKeyStep`: grouped key, Copy, Download (.txt), "I've saved it" → **confirm a random group** → Finish. Toast "Recovery key saved…" (`components/lock/recovery-key-step.tsx`).
- If the vault locks mid-flow, the key is held and shown again after unlock (`vault-gate.tsx:40-59`).

### 4.4 Privacy (`vault-preferences.tsx`)
- One switch, "Privacy mode", with the description "Mask card numbers, passwords and account numbers by default. Same as the eye toggle in the top bar."
- The same preference is toggled from the top bar (`components/layout/privacy-toggle.tsx`; toast "Sensitive values shown/hidden").
- **Passwords don't follow it**: always masked in detail, never shown in lists. **Contacts and credential custom fields and notes ignore it**: never masked. It applies to `MaskedValue` consumers, document cards, search snippets, money amounts and reminder notification amounts (grep of `maskByDefault`: `masked-value.tsx:33`, `document-card.tsx:28`, `command-search.tsx:74`, `use-show-amounts.ts:7`, `reminder-sync.tsx:20`).
- Default `maskByDefault: true` (`lib/vault-store-core.ts:146`). Synced across devices (stored in the vault), unlike auto-lock, which is per device.

### 4.5 Reminders (`reminder-settings.tsx`)
- "Credit card bills" group: "Payment reminders" switch. When on:
  - Permission row (unsupported: "delivered by the Vault Android app"; granted; denied + "Open settings"; default + "Allow").
  - "Remind me" day chips (warning shown if none are selected).
  - Time select.
- Permission is refreshed on visibility change.
- Only card bills are configurable here. Bill and date reminders live elsewhere (Agent B/C).

### 4.6 Data & backup (`data-settings.tsx`)
- **Storage**: server file usage vs quota, items and files counts. Loading skeleton, error + Retry (`:28-95`).
- **Backup & restore**:
  - "Export" opens a dialog (`backup-export-dialog.tsx`): master password → syncs first → progress (phases and counts) → done: "{file} saved with N items and M files", failure summary, "Download again". Toast success or "downloaded with gaps".
  - "Restore" opens a dialog (`backup-restore-dialog.tsx`): file picker (`.vaultbackup`, max 512 MB) with summary (items, files, size, date) → backup master password → "When an item already exists": Keep current / Use backup. Use backup asks "Replace items with the backup?" → progress → report (Restored / Skipped / Failed, failure reasons).
- Note: "Only the backup files you download are guaranteed…"
- **Sample data**: "Add samples" (idempotent; toast "already in your vault"; requires phase ready) (`sample-data-button.tsx`).
- **Danger zone**:
  - "Erase vault" (§4.6b): confirm "Erase all vault data?" describing counts. Only an AlertDialog: no typed confirmation, no password, **no undo**. Keeps profile, contacts and preferences (`erase-data-button.tsx`; `lib/vault-store-core.ts:145,825-835`).
  - "Delete account" (§4.6c): password + type `DELETE`. It wipes the device and redirects to `/login?signedOut=1` (`components/account/delete-account-dialog.tsx`; `account-schemas.ts:4`).
- The erase file count includes **only document files** (`data-settings.tsx:105`). Vehicle and reminder files are deleted too (`vault-store-core.ts:197-203`) but not counted.

### 4.7 Appearance (`theme-picker.tsx`)
Light / Dark / System radio cards (next-themes). Also a top-bar `ThemeToggle` (`components/layout/top-bar.tsx:29`).

### 4.8 Offline (`offline-settings.tsx`, `offline-status.ts`)
- **App**: Install button or "Installed" badge.
- **Offline access** ("Applies only to this browser"):
  - Status row with readiness badge: Off / Preparing / Not ready / Files missing / Ready (`offline-status.ts:9-34`).
  - "Use Vault offline" switch (disabled offline when off). Toasts on enable and disable.
  - "App shell" warning if service workers aren't supported.
- **Sync**:
  - Status text + "Sync now" (toasts for up to date / offline / failed / session ended).
  - Pending changes count.
  - "Discard changes that can't sync" (confirmed).
  - Offline files row (`components/offline/offline-files-row.tsx`, not read in depth).
- **Storage on this device**: usage estimate + "Keep data on this device" (persistent storage request).
- **Danger zone**: "Clear local data" (confirmed; if changes are unsynced, a second "Discard unsynced changes?" appears).

### 4.9 About
- `AppUpdate` "Version": app version, installed update, last updated, update status (11 states), Check / Reload / Restart (`app-update.tsx`).
- "Vault" group with a `<details>` "Technical details": encryption line + credits chips (`settings-detail.tsx:48-72`).

---

## 5. Lock, unlock, master password and login (UI behaviour)

### 5.1 Vault gate (`components/lock/vault-gate.tsx`)
Wraps the whole `(app)` group (`app/(app)/layout.tsx:21`). Screen chosen by session status:
- `unlocked` → app (or a recovery-key step if a key is pending).
- `needs-setup` → `SetupMasterPassword`.
- `locked` → `LockScreen` or `RecoveryUnlock`.
- `loadError` → `VaultUnavailable`.
- Anything else → `VaultLoading` ("Opening your vault…" skeleton).

All screens render inside `LockShell`: brand "Vault" plus the footer "Your master password never leaves this device…". `SessionWatchdog` runs here too.

**Android back**: on the recovery screen, back returns to the password screen. Otherwise back exits (`:77-81`).

**Password handoff**: right after login, the typed password unlocks the vault automatically (no second prompt) (`use-password-handoff.ts`; `vault-gate.tsx:61-68`) **(inferred; confirm in app)**.

### 5.2 Lock screen (`lock-screen.tsx`)
- Brand mark, "Vault is locked", "Enter your master password to continue." ("new master password" after a change).
- Mismatch note when the login password differs.
- `LockNotice` (password changed / changed elsewhere / keys changed elsewhere) (`lock-notice.tsx`).
- Offline chip "Offline. You can still unlock." when keys are cached.
- Field: password (`autoFocus`, eye toggle).
- Buttons: "Unlock" / "Unlocking…" / **rate-limit countdown "Try again in Ns"** (`use-retry-countdown.ts`), and the link "Forgot master password?".
- Footer: "Finished here? [Sign out]".
- A wrong password clears the field and shows the error inline.

### 5.3 Recovery unlock (`recovery-unlock.tsx`)
- No recovery key: "No recovery key" explanation + "Back to unlock".
- Otherwise "Reset master password": recovery key (mono, uppercase) + new password + confirm → "Reset and unlock" (with countdown) → new recovery key shown (`RecoveryKeyStep` reason "recovery").

### 5.4 Setup (`setup-master-password.tsx`)
"Create your master password" + confirm + strength → "Create vault" → recovery key step (reason "setup").

### 5.5 Recovery key step (`recovery-key-step.tsx`)
- Key in numbered groups (screen-reader text included), Copy, Download `vault-recovery-key.txt`, clipboard warning, "I've saved it".
- Then "Confirm you saved it": enter group N (O→0 and I/L→1 tolerated), with "Show key again".
- Can't be skipped.

### 5.6 Vault unavailable (`vault-unavailable.tsx`)
offline / network / corrupt → "Try again" + Sign out. signed_out → "Sign in" link.

### 5.7 Login `/login` (`app/(auth)/login/page.tsx`, `components/auth/login-form.tsx`)
- Single field "Master password" with hint "First time? Use your temporary password." There is **no username or email field** and **no "forgot password" link** on the login page.
- URL params `?next=` (sanitized), and `?signedOut=1|all`, `?reset=1`, `?session=ended` → notice banners (`lib/auth/messages.ts:20-49`).
- A server "setup" state swaps to `SetupPasswordForm` ("Choose your password": new + confirm, must differ from the temporary password, "Back to sign in") (`setup-password-form.tsx`).
- Auth layout: brand, Install app ghost button, encryption footer (`app/(auth)/layout.tsx`).
- A development-only pre-filled password constant exists in `login-form.tsx:36` (value deliberately not repeated here).

### 5.8 Session lifecycle
- `SessionWatchdog`: checks the session every 5 min, on focus and on visibility (with a 30s minimum gap). A revoked or missing session ends the session (wipe + redirect to login with `next`) (`components/auth/session-watchdog.tsx`).
- Account menu: "Settings", "Lock vault", "Sign out" (**no confirmation**) (`components/layout/account-button.tsx:57-79`).
- Lock is available in 3 places (account menu, Security › Lock now, auto-lock). Sign out in 3 places (account menu, Security › This device, lock screen).

---

## 6. Shared links (owner side)

### 6.1 Route `/shared` (`components/shared/shared-view.tsx`)
- Page `app/(app)/shared/page.tsx`, param `?id=` (opens that share's detail and selects its tab). The URL isn't cleared afterwards, and nothing in the codebase links to `/shared?id=` (grep) **(inferred)**. The nav label is "Shared Documents" (`lib/nav.ts:43`), the page title "Shared Documents". The sidebar badge counts live shares (`lib/selectors.ts:69`).
- Loading skeleton `app/(app)/shared/loading.tsx`.
- Header:
  - Stats "{n} active links · {u} ending soon · {v} views" (`share-stats.tsx`).
  - Primary button **"Choose documents" → `/documents`**. Shares are created only from Documents (`components/documents/share-document-sheet.tsx`, owned by Agent B).
- Server banner when the status check fails: "Couldn't check link status. Showing what's saved in your vault." + Retry (`:127-138`).
- Tabs Active / History with counts and arrow/Home/End keyboard support (`:104-113,141-170`). Search "Search links" matches recipient, URL and document titles (`:67-77`). Tab and search are **not in the URL**.
- Row (`share-row.tsx`): document-type icon, heading (doc title or "N documents"), recipient, status badge (mobile under the text, desktop right). Copy-link button for active links (clipboard clears in 30s).
- Badges (`share-status-badge.tsx`):
  - Active: "Expires in X" (warning tone when urgent: < 2h, or < 24h and less than 20% remaining, `share-sync.ts:189-193`).
  - "Revoking…" while the server hasn't confirmed.
  - History: "Revoked {date}" / "Expired {date}" / "View limit reached {date}".
- Empty states: Active "Nothing shared right now" + "Go to documents"; History "No past links"; search "No links match “q”" + Clear (`shared-empty-state.tsx`).
- Background:
  - Server list polled at `STALE_MS.shares`, clock ticks every 30s (`use-share-server.ts:11-41`).
  - Locally revoked links the server hasn't confirmed are retried every 60s, with a one-time toast "A revoked link is still active" (`:69-95`).
  - Terminal states are written back to the vault (`:53-55`).

### 6.2 Overlay: Share detail (`share-detail-sheet.tsx`)
- Header icon + status badge. Title = heading, description "Shared with {recipient}".
- Link panel: display URL (struck through when inactive) + copy. Revoke-pending warning. Expiry meter with Created / Ends. When inactive: "This link no longer opens for anyone".
- Documents list: each links to the document. Labels "Edited after sharing · recipient sees the earlier version" and "N files shared / details only". If all documents were deleted: "Revoke the link to remove its copy."
- Accordion:
  - Access: view, download button, password Required / Not set (only when server data is loaded), total views / max.
  - Activity timeline: created, viewed, downloaded, wrong password, blocked after end/revoke, revoked, with device.
- Footer note "Recipients only see a copy…".
- Footer action (active only): **"Revoke access"** (destructive) / "Try revoking again".
- Missing actions: no **extend expiry, edit, re-share, remove from history or delete history**.

### 6.3 Revoke dialog (`revoke-share-dialog.tsx`)
- "Revoke link for {title}?" "{recipient} will lose access immediately. The link stays in History."
- Buttons "Keep link" / "Revoke link". While pending, closing is blocked. An inline error turns the button into "Try again".
- Success toast "Link revoked · {title} moved to History." **No undo** (it's server-side and irreversible).

### 6.4 Share creation (pointer only, Agent B scope)
`components/documents/share-document-sheet.tsx` (672 lines). Fields (from `components/shared/share-form.ts`):
- Expiry presets 1h / 24h / 7d / 30d / custom date (1h–90d).
- "Who is this for?" recipient (max 80).
- Download switch.
- Optional password and view limit (≤ 4 digits).
- Per-file selection.

Result panel: Copy link + native `navigator.share` (`share-document-sheet.tsx:109,159-202`). It also lists a document's active links (`:657`).

---

## 7. Public share viewer `/s/[token]` (recipient side, no auth)

- Layout: brand "Vault", "Encrypted link" chip, footer about in-browser decryption. `robots: noindex`, `referrer: no-referrer` (`app/s/layout.tsx`).
- Page streams `ShareViewer` with a skeleton fallback (`app/s/[token]/page.tsx`).
- Flow (`share-viewer.tsx:125-177`): read the key from the URL **fragment** → request access → decrypt the bundle → load files 3 at a time.
- States:
  - loading skeleton
  - password form "Enter the password" → "Open documents" / "Checking…"; wrong-password and rate-limit errors inline (`share-password-form.tsx`)
  - problem panels: incomplete link (missing key), not found, expired, revoked, view limit reached, too many attempts (retry), can't be unlocked, something went wrong (retry), couldn't connect (retry) (`share-status-panel.tsx`)
  - ready
- Ready screen:
  - Title (doc title or "N shared documents"), shared and expiry timestamps, badge "Download button on/off", note "This is a copy from when the link was created…".
  - Per-document card (`shared-document-card.tsx`):
    - Number in `SharedValue`, **masked by default** with reveal + copy (`shared-value.tsx`).
    - Files viewer: preview (PDF or image), full-screen button, file thumbnails strip, Download if allowed. Each download re-checks access, with toasts per denial reason (`share-viewer.tsx:69-77,192-216`).
    - Details, "Issue and validity", "Additional details".
- **Test harness routes** `app/s/zz-cc-harness` and `app/s/zz-docs-harness` exist under the public `/s` prefix. They import from `tests/store/fake-engine`. They are noted here and not inventoried.

---

## 8. Top tasks

Tap counts are from the module list unless noted. Mobile assumes the user starts on Home.

**T1. Copy a password on the phone and sign in to the site**
- Steps: Passwords tab (1) → find the login (scroll, or tap search (1) + type) → tap key icon (1) → switch to browser → paste. If the login is in a same-site group (for example 3 Instagram accounts), add 1 tap to expand the group.
- Best case 2 taps (pinned tile key). Typical 3–4.
- Friction:
  - "Open website" is behind the row menu (2 taps) and doesn't copy anything. The user juggles copy → open → paste, and username copy isn't available from the mobile list (`credential-row.tsx:64-74`), so copying both means opening detail (row tap, copy username, copy password).
  - The clipboard-clear promise ("clears in 30s") is probably **not kept** after switching apps without clipboard-read permission (`lib/use-copy.ts:48`) **(inferred)**.
  - If "Lock when hidden" is on with "Immediately", switching apps locks the vault mid-task (`master-password-section.tsx:107-125`; `auto-lock.ts:57-63`).
  - Each copy writes `lastUsedAt` (sync traffic) **(inferred)**.

**T2. Find a specific login among similar ones (for example the work GitHub account)**
- Steps: search "github" (groups auto-open when filtering) → rows show username → copy.
- Friction:
  - Without search, groups are collapsed and the group row shows the *shortest* name only (`lib/credentials.ts:99`).
  - Sort by "Last used" depends on copy/open "touches". "Not opened from Vault" appears for all fresh items (`lib/credentials.ts:38-42`).
  - On desktop, search is reachable with `/`. On mobile there is no global quick search for passwords other than the command search (Agent C).

**T3. Save a new login on the phone**
- Steps: FAB (1) → website (type) → name auto-filled → username (type, or tap the book icon (1) + pick (1), or tap a suggestion chip (1)) → password (type, Paste (1), or Generate (1) + "Use this password" (1)) → Save (1).
- About 4–6 taps plus typing.
- Friction:
  - The category and recovery contact are hidden under "More details".
  - After saving, the detail doesn't open, so the user doesn't see what was saved.
  - Auto-category detection works only for the domains in `CATEGORY_HINTS` (`lib/credentials.ts:62-68`).
  - No duplicate-login warning (same site + same username). Only password reuse is flagged.

**T4. Fix weak or reused passwords**
- Steps: Home security tile (1) → `/passwords` (unfiltered) → tap "Needs attention" chip (1) → tap row (1) → read warning → "Update saved password" (1) → Generate (1) → Use (1) → Save (1) → then change it on the actual site separately.
- About 8 taps.
- Friction:
  - The security tile can't deep-link to the filter (`lib/security-score.ts:23`; filter not URL-driven).
  - The "Needs attention" chip is hidden when the count is 0, so it can't be found as a concept.
  - Updating the vault before or after changing the password on the site has no guidance. The old password is lost on save (no history in `Credential`, `lib/types.ts`).

**T5. Find my mobile number or email to paste into a form**
- Mobile: More (1) → Emails & Mobile (1) → copy icon (1) = 3 taps. Alternatively command search (Agent C).
- Friction:
  - Not in the bottom bar.
  - No call, SMS or mail action.
  - Contacts aren't masked (consistent with being low-sensitivity, but inconsistent with the "privacy mode" story).

**T6. Unlock the vault and continue**
- Steps: type the master password → Unlock (1).
- Friction:
  - On mobile, `autoFocus` raises the keyboard immediately (`lock-screen.tsx:94`). Probably desirable here, but it is against the guideline "avoid autoFocus on mobile".
  - After repeated failures there is a countdown with no explanation of why.
  - No biometric unlock in the UI (none found in `components/lock`) **(not verified in the native shell)**.

**T7. Share a document and later revoke the link**
- Create (Agent B): Documents → document → Share → options → Create → Copy/Share.
- Revoke: More (1) → Shared Documents (1) → row (1) → "Revoke access" (1) → "Revoke link" (1) = 5 taps.
- Friction:
  - The Shared page can't create a share. Its primary button sends the user to Documents.
  - No extend-expiry or edit.
  - The copied link is cleared from the clipboard after 30s unless the user switched apps. Pasting it into a messenger later may fail **(inferred)**.

**T8. Make sure I can get back in (recovery key / backup)**
- Path: More → Settings → Security → "Create key" → password → copy/download → confirm group. Backup: Settings → Data & backup → Export → password → download.
- Friction:
  - Recovery key and backup are in different sections.
  - The Home score penalizes a missing recovery key (`security-score.ts:24-27`) but says nothing about backups.
  - Erase vault is one alert away, and its confirmation suggests exporting a backup but doesn't link to Export.

---

## 9. Usability problems

Severity: **critical** = risk of data loss, security misconception or blocked task · **major** = repeated friction on a top task or a misleading control · **minor** = polish or consistency.

| # | Problem | Evidence | Task | Sev | Heuristic |
|---|---|---|---|---|---|
| U1 | Privacy mode claims to mask passwords and "sensitive values", but passwords never follow it, and credential custom fields, notes and contacts are never masked. Turning privacy off shows the toast "Sensitive values shown" but passwords stay hidden. Turning it on leaves PINs in custom fields visible | `vault-preferences.tsx:14`; `privacy-toggle.tsx:13-14`; `password-field.tsx:28`; `credential-detail.tsx:171,178`; `copy-field.tsx` | T1, T2 | **critical** | Match between system and real world; consistency; security mental model |
| U2 | The clipboard toast always promises "Clipboard clears in 30s". The code skips clearing when the page was hidden or blurred and read permission is missing, which is the normal mobile copy-and-switch case | `lib/use-copy.ts:48,60-69,110` | T1, T7 | **critical** (inferred, verify) | Visibility of system status (honest status); error prevention |
| U3 | The same-site accordion is collapsed by default, so a login under a multi-account site needs an extra tap and is invisible on scan. The group shows only the shortest name | `passwords-view.tsx:207-209`; `lib/credentials.ts:99` | T1, T2 | major | Recognition rather than recall; flexibility |
| U4 | Username copy is missing from the mobile list and hover-only on desktop (not discoverable on touch laptops) | `credential-row.tsx:64-74` | T1 | major | Flexibility and efficiency; discoverability |
| U5 | "Add" buttons are hidden on mobile in Passwords and Contacts. The only add affordance is the FAB, whose `?new=1` route always opens Email for contacts | `passwords-view.tsx:347`; `contacts-view.tsx:117,241`; `bottom-tab-bar.tsx:55`; `lib/nav.ts:81` | T3, T5 | major | User control; consistency |
| U6 | Filters, search, sort and tabs are not URL state. The security tile can't link to "Needs attention". Back/forward loses context | `passwords-toolbar.tsx`; `shared-view.tsx:41-42`; `security-score.ts:23` | T4 | major | Visibility; web guideline "URL reflects state" |
| U7 | Profile email/mobile and Contacts "primary" are two sources of truth that can disagree | `profile-details.tsx:125,137-139` vs `contacts-view.tsx:125-138` | T5 | major | Consistency; system integrity |
| U8 | Choosing "Never" for auto-lock opens a destructive-styled confirm about a *different* switch ("Stay unlocked after a restart?") | `master-password-section.tsx:31-36,149-160` | Settings | major | Match; error prevention; clarity |
| U9 | The Security page packs 7 groups (master password, auto-lock, sessions, device history, activity, sign out, delete account). Delete account is duplicated in Security and Data & backup | `security-settings.tsx:44-68`; `data-settings.tsx:149-154` | T8 | major | Aesthetic and minimalist design; consistency |
| U10 | "Erase vault" (irreversible, every device) needs only one AlertDialog. "Delete account" needs password + typed `DELETE`. Erase suggests a backup but doesn't link to it, and its file count ignores vehicle and reminder files | `erase-data-button.tsx:25-38`; `delete-account-dialog.tsx:88-117`; `data-settings.tsx:105` | T8 | **critical** | Error prevention; consistency of safeguards |
| U11 | `ConfirmDeleteDialog` is used for non-destructive confirmations ("Stay unlocked", "Replace items", "Discard changes"), so every confirm looks like a delete | `confirm-delete-dialog.tsx:34`; usages in `master-password-section.tsx:149`, `backup-restore-dialog.tsx:226`, `form-overlay.tsx:101` | many | minor | Consistency; signal accuracy |
| U12 | Shared page can't create shares ("Choose documents" goes elsewhere), and offers no extend/edit/delete-history | `shared-view.tsx:119-124`; `share-detail-sheet.tsx:103-110` | T7 | major | User control and freedom |
| U13 | Emails & mobile, Shared and Settings are buried under "More" on mobile, while Passwords is a top tab. Contacts have no call/SMS/mail actions | `bottom-tab-bar.tsx:11-16`; `contact-detail.tsx` | T5 | minor | Flexibility; match |
| U14 | After adding a login, the detail doesn't open; the list just updates | `passwords-view.tsx:177-183` | T3 | minor | Visibility of system status |
| U15 | Each password copy or "open website" saves the credential (encrypted write + sync change) just to record `lastUsedAt` | `passwords-view.tsx:136-139,235,242` | T1 | minor (perf/offline, inferred) | Efficiency |
| U16 | Detail footers are inconsistent: Passwords "Edit login" is outline, Contacts "Edit {kind}" is primary, Shared footer is destructive "Revoke access". The "More" menu opens down in Passwords and up (`side="top"`) in Contacts | `credential-detail.tsx:88`; `contact-detail.tsx:50,60` | all | minor | Consistency and standards |
| U17 | Search differs per module: Passwords has the `/` shortcut, a sort select and chips; Contacts has a segmented control and an aria-live count; Shared has tabs. Empty-state copy differs too ("No logins match" / "No results for" / "No links match") | `passwords-toolbar.tsx:29-38`; `contacts-view.tsx:248-297`; `shared-view.tsx:140-194` | T2, T5 | minor | Consistency |
| U18 | Pin icon semantics: the menu uses Star / StarOff, the list shows a Pin | `credential-row-menu.tsx:48`; `credential-row.tsx:43` | T1 | minor | Consistency |
| U19 | Branding still says "Vault" in lock, login, share viewer, settings and download filenames (`vault-recovery-key.txt`, `.vaultbackup`). G0 requires RomOS in the UI | `lock-shell.tsx:10`; `(auth)/layout.tsx:25`; `app/s/layout.tsx:17`; `recovery-key-step.tsx:46,58` | all | minor (gate requirement) | Consistency |
| U20 | Personal details (address, gender, blood group) can't be edited in Profile, only derived from documents. Profile shows name, DOB, contacts, city and country only | `profile-details.tsx`; `lib/personal/details.ts:16-38` | profile | minor | Visibility; user control |
| U21 | Profile edits save instantly with toast but no undo. The email select has no "None" | `profile-details.tsx:65-68,120-126` | profile | minor | User control and freedom |
| U22 | Sign out from the account menu has no confirmation and fails offline with a generic toast | `account-button.tsx:68-79`; `use-sign-out.ts:23-27` | session | minor | Error prevention |
| U23 | The lock and login screens `autoFocus` the password on mobile (keyboard pops up immediately). The recovery confirm also autofocuses | `lock-screen.tsx:94`; `login-form.tsx:155`; `recovery-key-step.tsx:106` | T6 | minor (debatable) | Web guideline "autoFocus sparingly" |
| U24 | Passwords list is not virtualized. Sample data has 47 logins in one rendered list, close to the >50 guideline threshold | `lib/sample-data.ts:38-86`; `passwords-view.tsx:368-370` | T2 | minor | Performance guideline |
| U25 | Shared `?id` deep link isn't cleared from the URL and has no pending/missing handling (unlike Passwords and Contacts) | `shared-view.tsx:39-59` vs `passwords-view.tsx:88-108` | T7 | minor | Consistency |
| U26 | The generator's options are saved in plain localStorage (only options, not passwords). This should be acknowledged when redesigning | `password-generator.tsx:34-55` | T3 | minor (info) | Transparency |

---

## 10. Objects (OOUX, from types and store)

| Object | Key attributes | Relationships | Actions (store/contract) |
|---|---|---|---|
| **Credential** (login) | name, url, username, password, category (social/banking/work/shopping/email/custom), favorite (pinned), notes, customFields[], createdAt, updatedAt, passwordChangedAt, lastUsedAt. Derived: health (weak, reused + reusedWith ids, old, ageDays), strength (`lib/password-health.ts`), platform group (`lib/credentials.ts:46`). No password history | contactId → Contact (sign-in identity); recoveryContactId → Contact; links[] → any LinkableCollection (`ItemRef`); implicit edges to contacts (`lib/relations.ts:199-201`); reuse peers (other Credentials) | save, remove (+undo), markAccessed, link/unlink (`lib/vault-store-core.ts:107-127`); UI: copy username/password, reveal, open site, pin, generate |
| **Contact** (email or phone) | kind (email/phone), value, label, primary, note, addedOn | Used by Credential (contactId, recoveryContactId), BankAccount (mobileId, emailId), Profile (emailId, phoneId, altPhoneId); links[]. Kept on "erase vault" (`vault-store-core.ts:145`) | save, remove (strips references, undo restores), make primary (also updateProfile), link/unlink |
| **Profile** (singleton) | name, emailId, phoneId, altPhoneId, dateOfBirth, city, country. Derived read-only: vaultId, memberSince (`vault-store-core.ts:176-185,770-777`) | → Contacts by id. Feeds PersonalDetails | updateProfile (patch) |
| **PersonalDetails** (derived) | facts by key, each with value, source, confirmed, contactId; ownerName; owned identity documents | Built from Profile + Contacts + VaultDocuments | none directly; suggestions and pre-fill in forms |
| **Preferences** (singleton, synced) | maskByDefault (default true), cardReminders {enabled, days[], hour} | Read by MaskedValue, search, money, reminders | setPreference |
| **Lock preferences** (device-local, not in the store) | autoLockMinutes, lockOnHide, hideGraceSeconds, stayUnlocked | Session | set* via `useVaultSession` (`lib/vault/preferences.ts`) |
| **Vault session** | status (loading/needs-setup/locked/unlocked), hasRecoveryKey, keyringSource (cache/server), lockNotice, unlockRetryAt, loadError | Wraps the store | unlock, unlockWithRecovery, setup, changeMasterPassword, regenerateRecoveryKey, lock, lockAndWipe (from component usage) |
| **Share** | link {id, url, createdAt, expiresAt, allowDownload, views, recipient}, documentIds[], fileIds[], status (active/expired/revoked), endedAt, activity[]. Server meta: hasPassword, maxViews, exhausted, revokePending, serverActivity | → VaultDocuments (deleting a document removes its shares, `vault-store-core.ts:208-210`) | createShare(NewShare: expiresAt, allowDownload, recipient, documentIds, password, maxViews), revokeShare; no edit/extend/delete in contract |
| **ShareActivity** | action (created/viewed/downloaded; server adds denied_password/expired/revoked), device, location, at | → Share | read only |
| **Session (auth)** | device, kind, current, lastActiveAt, signedInAt, location, ip | Account | revoke one / others / all (`components/account/sessions-api.ts`) |
| **Device** | label, trusted, revoked_at, last_seen_at, offline_enabled | Account | trust toggle (current), remove |
| **Security event** | kind, at, meta | Account | read only (last 20) |
| **Backup** (file) | itemCount, attachmentCount, attachmentBytes, createdAt | Whole vault | export, restore (skip-existing / overwrite) |
| **Recovery key** | grouped string, shown once | Session | create / regenerate, confirm a group |

Gaps between the contract and the current UI (record only): `markAccessed`/`ItemMeta.accessedAt` exists in the store but Passwords uses its own `lastUsedAt` field for "Last used" (`lib/vault-store-core.ts:52,727-733` vs `passwords-view.tsx:138`). The store contract does not expose share editing or extending.

---

## 11. Unknowns (need the running app)

1. Whether the clipboard is really left uncleared after copy → switch app → paste on Android/Chrome and in the Capacitor WebView (U2).
2. Whether password handoff after login skips the lock screen in practice. How the lock screen looks when a session ends in the background.
3. Actual Android back behaviour inside nested overlays (form inside detail, picker drawer inside form), and whether the discard prompt appears on back.
4. Whether `navigator.vibrate` haptics fire in the Capacitor shell (iOS has none).
5. Biometric unlock: no UI found in `components/lock`. The native shell wasn't inspected.
6. How the sticky section header in Passwords (`top-[calc(3.5rem+…)]`) interacts with the top bar at each breakpoint, and whether it covers focused rows.
7. Real-world scroll length and performance of 47+ logins on a low-end phone. Whether groups collapsed by default hide too much.
8. Whether the `/shared?id=` deep link works on a cold load (initial view computed before shares hydrate).
9. Visual hierarchy, contrast and dark mode of all the screens above (no screenshots yet; depends on D2).
10. Toast placement on mobile relative to the FAB and bottom bar (`app/layout.tsx:53` uses a CSS variable offset).
11. What `OfflineFilesRow` and `InstallAppButton` show (not read in depth).
12. Exact rate-limit and backoff timings shown on the lock screen (`lib/vault/backoff.ts` not read).
13. Whether `touch()` writes on every copy cause visible "syncing" indicators or conflicts across devices.

---

## 12. Coverage checklist (domain)
- Routes: `/passwords` ✔ · `/emails-mobile` ✔ · `/settings` + 8 sections ✔ · `/shared` ✔ · `/s/[token]` ✔ · `/login` ✔ · harness routes noted ✔
- Overlays: credential detail, credential form, generator, delete login, contact detail, contact form, delete contact, change master password, recovery key (settings + gate), stay-unlocked confirm, sign-out confirms (one/others/all), remove device, delete account, erase vault, export, restore + replace confirm, discard failed changes, clear local data (+ force), share detail, revoke share, lock/recovery/setup/unavailable screens, share-viewer password and problem panels ✔
- Out of my depth on purpose: share creation sheet (Agent B), command search, top bar, sidebar, Home (Agent C), relations internals (Agent B).
