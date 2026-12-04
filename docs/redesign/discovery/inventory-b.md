# Discovery inventory B: Records

Domain: Documents, Files (upload and preview), Notes (with checklists, quick capture, link previews and the share inbox), Bills & Dates (reminders), Vehicles, and links between items, plus how these modules use `components/common`.

Method: static reading of source on branch `redesign/romos`. The app was **not** run. Any claim that is not read directly from code is marked **(inferred)**. Paths are relative to the repo root. Line numbers are given where they were captured; a bare path means the behaviour is in that file but the line was not pinned.

Heuristic lens: Nielsen's 10 heuristics (H1 visibility of status, H2 match with the real world, H3 user control and freedom, H4 consistency and standards, H5 error prevention, H6 recognition over recall, H7 flexibility and efficiency, H8 aesthetic and minimalist design, H9 error recovery, H10 help) and the Web Interface Guidelines from the `web-design-guidelines` skill.

---

## 0. Shell context for these modules

- **Nav entries** (`lib/nav.ts`): Documents `/documents` · Bills & Dates `/notes/dates` · Vehicles `/vehicle` · Shared Documents `/shared` · Notes `/notes`. `isActivePath` keeps Notes from highlighting on `/notes/dates`.
- **Quick-add links** (`lib/nav.ts`): `/documents?new=1`, `/notes/dates?new=bill`, `/notes?new=1`, `/notes/dates?new=1`, `/vehicle?new=1`. `sectionAddItem` generates `?new=1`.
- **Background syncers** mounted in `app/(app)/layout.tsx` inside `VaultGate`/`VaultProvider`: `ReminderSync` (credit-card bills only, `components/reminders/reminder-sync.tsx:15,27`), `ShareInboxSync`, `ImportantDateNotifications`, `OfflineCopySync`.
- **Vault-level states** come from `components/layout/vault-content.tsx`, not from each module:
  - Loading: a per-route skeleton (`ROUTE_SKELETONS`, lines 25–38). `/documents`, `/notes`, `/notes/dates` and `/vehicle` each have their own `loading.tsx`.
  - Load failed or offline: `VaultLoadFailed`. Offline shows "You're offline". Other failures show "Couldn't load your vault". Both have "Try again" (lines 69–99).
  - Session ended: `SessionEndedState` (line 105).
  - Locked: handled by `VaultGate` (`components/lock/vault-gate.tsx`). Android back is captured while gated (line 77).
  - Route error: `app/(app)/error.tsx` shows "Something went wrong" with retry and a link to the dashboard. `app/(app)/not-found.tsx` and `app/(app)/template.tsx` also exist.
- **Global search** (`components/layout/vault-search.ts`, `command-search.tsx:74,106`) indexes `documents`, `vehicles`, `bankAccounts`, `debitCards`, `creditCards`, `credentials`, `contacts` and `notes` (lines 80–180). **It does not index reminders (Bills & Dates).**
  - Private fields such as document number, policy, chassis and engine numbers, note content and checklist items are matched. When masking is on, only "Matches X" is shown, not a snippet (line 210).
  - Vehicle papers are searchable by title only (line 106). File names are not searched.
- **Privacy toggle** (`components/layout/privacy-toggle.tsx:10-13`) flips `preferences.maskByDefault`. Every masked surface in this domain reads that one preference.
- **Harnesses**: `app/s/zz-cc-harness/page.tsx` and `app/s/zz-docs-harness/page.tsx` exist. They are not covered further here.

### Shared components used by these modules (`components/common`)

| Component | Behaviour | Used by |
|---|---|---|
| `DetailOverlay` (`detail-overlay.tsx:17-49`) | Right **Sheet** (`sm:max-w-md`) at ≥768px; bottom **Drawer** (`max-h-92dvh`) below 768px. Title and description are truncated. Optional footer. | Document detail, share sheet, note detail, reminder detail, licence sheet, vehicle doc preview (inferred for the last two) |
| `FormOverlay` (`form-overlay.tsx:97-211`) | Centred **Dialog** on desktop, **Drawer** on mobile. Footer has Cancel + Submit, both 44px on mobile. Has a discard guard (`ConfirmDeleteDialog` "Discard unsaved changes?" / "Keep editing"), a `beforeunload` guard, and drawer swipe-dismiss disabled while dirty. **Mobile only:** Enter in a text input moves to the next field (`moveToNextField`, 133–145). | Document form, note editor, reminder form, vehicle form, vehicle doc form, link picker |
| `ConfirmDeleteDialog` (`confirm-delete-dialog.tsx`) | AlertDialog with a destructive action. Also used for discard prompts. | All deletes |
| `MaskedValue` (`masked-value.tsx:240-276`) | Mono value. Masked with `maskNumber` only when `sensitive && maskByDefault && !revealed`. Eye toggle (40px mobile / 32px desktop) and Copy. Reveal state is per instance and resets on remount. | Document number, vehicle detail rows |
| `CopyField` (`copy-field.tsx`) | Label, value and copy button. Never masks. | Detail rows (inferred) |
| `useCopy` / `copyText` (`lib/use-copy.ts:105-121`) | Toast "Copied X". The clipboard auto-clears after 30s, with the toast description "Clipboard clears in 30s". | All copy actions |
| `EmptyState` (`empty-state.tsx`) | Dashed panel with a stacked-icon illustration that uses `from-hero-from to-hero-to` gradient tokens. | All module empty states |
| `DetailAccordion` (`detail-accordion.tsx`) | Multiple-open accordion in a card. | Document detail, vehicle overview |
| `DatePicker` (`date-picker.tsx`) | Typed date plus a calendar in `PickerOverlay`. Year is optional (birthdays). Range is 130 years back to 75 ahead. | Document, reminder and vehicle forms |
| `CustomFieldsEditor` | Label/value rows, with personal-detail suggestions. | Document and vehicle forms |

Other shared pieces:
- **Breakpoint**: `useIsDesktop` is `(min-width: 768px)` (`lib/use-media-query.ts:164-166`). Its SSR fallback is `false`, so the first paint on desktop renders the mobile Drawer variant before hydration **(inferred)**.
- **Haptics**: `haptic()` (`lib/haptics.ts`) uses `navigator.vibrate`.
  - Calls in this domain: `documents-view.tsx:272` (save), `share-document-sheet.tsx:380` (link created), `important-dates-view.tsx:114,124` (save and toggle), `vehicle-garage.tsx:85` (save).
  - **Notes never calls haptic.** Deletes, archives and favourites never do.
- **Android back** (`lib/native/back-navigation.ts`): it closes the top open `dialog`, `alertdialog`, `menu` or `listbox` by dispatching Escape, then traverses history, then navigates home.
  - The only module-specific `useBackHandler` in this domain is document selection mode (`documents-view.tsx:189`).
- **Long-press**: none anywhere in this domain. No `onContextMenu` or long-press handler was found in `components/{documents,notes,important-dates,vehicles,files,common}`.

---

## 1. Inventory by module

### 1.1 Documents

**Route** `app/(app)/documents/page.tsx`

| Param | Effect |
|---|---|
| `?id=<docId>` | Opens the detail overlay. An unknown id shows the toast "Document not found" and the URL is replaced (`documents-view.tsx`). |
| `?new=1` | Opens the Add form. |

Loading: `app/(app)/documents/loading.tsx`, a skeleton of the toolbar, chips and groups.

**Screen: Documents list** (`components/documents/documents-view.tsx`, `document-toolbar.tsx`, `document-groups.tsx`, `document-list.tsx`, `document-card.tsx`)

- **Toolbar** (`document-toolbar.tsx`):
  - search with clear
  - Select/Done toggle (aria "Select documents")
  - **Add button hidden below md** (`document-toolbar.tsx:101`, `max-md:hidden`)
- **Filter chips**:
  - All, Favorites, Expired, Due soon (`attention`), Missing info (`incomplete`), plus one chip per type
  - each chip shows a count and **only renders when its count is above 0**
- **Sort and tag selects**: only shown when there is more than one document. Sort defaults to urgency.
- **Groups**: "Needs attention" first, then categories Identity, Education, Health and insurance, Other. **Only the first group is expanded by default** unless a filter is active.
- **Sets**: rendered as a stack. Tapping expands it in place, with "Add to set" and close controls.
- **Item rendering** differs by breakpoint:
  - **Mobile**: thumbnail row with the number masked as `•••• last4` when `maskByDefault` is on.
  - **md+**: an ID-card-styled "face" (`document-face.tsx`).
  - Every card has an eye toggle (44px).
  - Status precedence: expiry badge, otherwise "Missing …", otherwise file count. A star marks favourites.
- **Results bar**: when filtered, shows a count and "Clear".
- **States**:
  - empty: "No documents yet"
  - no results (with clear)
  - skeleton (route)
  - no error state specific to this module; it relies on the vault-level one
- **Selection mode**:
  - SelectionBar offers All/Clear, Delete (toast with Undo) and Share
  - Android back exits selection (`documents-view.tsx:189`)
  - no long-press entry; it can only be entered from the toolbar toggle

**Overlay: Document detail** (`document-detail-sheet.tsx`, rendered in a `DetailOverlay`)

- **Header**: type icon, valid/expiry badge, favourite star (toggle; toast, no undo).
- **Body, in order**:
  1. Expiry banner: "Renewed it already? Update the new expiry date." with **Update** (`:196-200`). Update opens the full edit form, not the date field.
  2. Missing-info banner with "Add X".
  3. `DocumentFace` with **`revealed={false}` hard-coded** (`:221`).
  4. Number in `MaskedValue size=lg` (`:226`). Eye and copy.
  5. Tags.
  6. `DocumentPreview`: the active file with fullscreen, download, replace and delete, plus a thumbnail strip.
  7. Accordion: Details · Dates and issuer · Additional details · Sharing ("Manage links" / "Create share link").
  8. `RelatedItemsSection`.
  9. "Last updated".
- **Footer**: Edit · Share · ⋯ menu ("Download files", "Delete document").
- **Masking**: only the number. Holder, DOB, address, mobile and other type `values` show in plain text, both in the detail and on the face (`document-face.tsx`).

**Overlay: Add/Edit document** (`document-form.tsx`, `FormOverlay` titled "Add document", description "Add a photo or file, then choose the type")

Field order:
1. FileDropzone
2. Type (required select)
3. Kind of document (custom type only)
4. Document name (required; auto-filled from the type or from the file name via `titleFromFileName`)
5. Number (required for Aadhaar, PAN, passport, DL and voter ID; formatted and validated)
6. PersonalSuggestions
7. Expires on (only for types that expire)
8. Remind me (default 60 days; options 7/15/30/60/90/180, `REMINDER_OPTIONS` in `lib/document-types.ts`)
9. Expiry status preview
10. Set (datalist)
11. Linked documents (`document-links-field.tsx`; documents only)
12. **More details** accordion: name on document, type-specific fields, issuer, issued on, tags (`document-tags-input.tsx`: Enter or comma adds; "Used before" suggestions), custom fields
13. **Save and add another** (add mode only)

Behaviour:
- **Validation** focuses the first invalid field and auto-opens More details.
- **Save**:
  - haptic success
  - edit: toast "X saved", then back to the detail
  - add: toast "X added · N files attached"
  - "Save and add another" carries the template forward and increments the trailing number in the title (`nextTitle`)
  - "Add to set" seeds the template from the last document in that set
- **Discard**: `useUnsavedChanges` guard. Files uploaded but not saved are deleted on close, with the toast "Discarded N unsaved file".
  - If that cleanup fails: "Couldn't delete N removed file yet".

**FileDropzone** (`file-dropzone.tsx`)
- **Mobile**: "Take photo" (`capture=environment`, single file) and "From gallery" (multiple). **Desktop**: drag and drop.
- **Per file**: move earlier, remove, preview. Upload rows show progress, retry and dismiss.
- **Help text**: "PDF or image · encrypted · up to 25 MB each" and "Add the front and back. The first file shows first."

**Overlay: Share document** (`share-document-sheet.tsx`, `DetailOverlay`)
- **Form**:
  - included files as checkboxes; files not yet uploaded are disabled
  - snapshot warning
  - expiry presets 1h / 24h / 7d / 30d / custom (1h–90d)
  - recipient label
  - "Allow download" switch
  - **Extra protection**: password (minimum 8, strength meter) and view limit (1–1000)
- **Progress**: encrypting, then uploading. **Close is blocked while busy.**
- **Result**: copy link, native share, a warning that the key is in the link, a summary, "Create another link". Haptic on success (`:380`).
- **Active links** accordion: copy and revoke for each link. Revoke confirm, then "Link revoked"; an error toast on failure.
- **Limits**: 20 documents and 50 files (`lib/sharing/constants.ts`). Needs a session and connectivity.

**Confirms**
- Delete document: the copy mentions that active share links are revoked. Toast with **Undo**.
- Bulk delete: toast with Undo.
- Delete file inside the document preview: "This file will be removed from X. You can't undo this." (`document-preview.tsx:214`). **No undo.**

**Search** (`lib/document-types.ts:438-…`, `matchesDocumentQuery`)
- Matches title, holder, issuer, type labels, set, tags, values and custom fields. The number is matched in compact form. A leading `#` searches tags only.
- **File names are not matched.**

### 1.2 Files: upload, preview, download

- **Accepted types**: pdf, png, jpeg, webp, gif, heic/heif (`ATTACHMENT_ACCEPT`). **HEIC is accepted but cannot be previewed in the browser** (`lib/files/sniff.ts:130`).
- **Preview states** (`components/files/file-preview-frame.tsx`):
  - unavailable (not stored)
  - vault locked
  - error with retry
  - loading with progress
  - "Preview failed"
  - "No preview for this format"
- **PDF** (`pdf-pages.tsx`): password prompt for protected PDFs; pages render lazily.
- **Fullscreen viewer** (`file-viewer-dialog.tsx`):
  - zoom levels 0–3, pinch, double-tap zoom
  - swipe between files; previous/next buttons
  - keys: ←/→ and +/−
  - Android back exits fullscreen first (`back-navigation.ts`, `closeTopOverlay`)
- **Upload queue** (`use-upload-queue.ts`):
  - concurrency 2
  - statuses: queued, uploading, failed (retryable)
  - if the vault is locked the upload fails with a message
  - uploads go into the sync-engine queue when it is available (`lib/files/attachments.ts`), so offline uploads are likely deferred **(inferred)**
- **Download** (`use-download-files.ts`): loading toast; partial failures are reported. Disabled when locked or unavailable (`download-action.ts`). Uncached files offline give "This file isn't available offline".
- **Replace** (`use-replace-file.ts`): cancellable until the saving phase. Cancelling shows "Replace cancelled".
- **Error copy** (`lib/files/errors.ts`):
  - "Files can be up to 25 MB"
  - unsupported type
  - type mismatch
  - storage full
  - upload network error
  - offline-unavailable
  - integrity
  - delete failures

### 1.3 Notes

**Route** `app/(app)/notes/page.tsx`

| Param | Effect |
|---|---|
| `?id=<noteId>` | Opens the detail. An unknown id shows the toast "That note isn't in your vault anymore". The URL is replaced. |
| `?new=1` | Opens the new-note editor. |

Hash `#share&…`: the PWA share-target landing (see the share inbox below).

**Screen: Notes list** (`components/notes/notes-view.tsx`)

- **NotesTabs** (`notes-tabs.tsx`): Notes | Bills & dates. The dates tab shows a due-count badge.
- **Heading** "Notes & links" with a summary. **"New note" is hidden below md** (`notes-view.tsx:220`).
- **QuickCapture** (`quick-capture.tsx`):
  - Enter saves; Shift+Enter adds a newline
  - hint reads "Saves as link" or "Saves as note"
  - URL text becomes a link note
  - the new note inherits the active tag, category, pinned view or favourites view
  - toast "Note added" with an **Edit** action
- **Toolbar** (`notes-toolbar.tsx`):
  - `/` focuses search; a kbd hint shows at lg
  - view radios: All / Pinned / Favorites
  - **Filter** panel: type, sort, Archived toggle, categories, tags; shows an active-filter count and removable chips
- **List** (`notes-list.tsx`): Pinned and Other sections.
- **Card** (`note-card.tsx`):
  - favourite and pin buttons are revealed on hover on desktop and always visible on mobile
  - Restore on archived notes
  - checklist preview of two items, which can be toggled from the card
  - up to two tags; relative time
- **Empty states** (`notes-view-empty.tsx`): none yet, pinned-empty, favourites-empty, archived-empty, "everything archived". No-results is handled too.

**Overlay: Note detail** (`note-detail.tsx`)
- **Footer**: Edit · Pin/Restore · Star · ⋯ (Archive, Delete).
- **Link notes**: Open link, Copy link.
- **Body**:
  - "Copy" for text; text is linkified
  - checklist can be toggled
  - category and tag chips act as list filters when tapped
  - Related items; Dates accordion; "Encrypted" footnote
- **Masking: none.** Note content is always plain. The sample "Home Wi-Fi" note contains `Password: sample-wifi-pass` and is pinned (`lib/sample-data.ts:327`).

**Overlay: Note editor** (`note-editor.tsx`, `note-form.tsx`, `checklist-editor.tsx`)
- **Fields**:
  - Note/Link radio
  - URL with preview
  - Title (falls back to the first line or the site name)
  - Content
  - Checklist (Enter adds an item; Backspace on an empty item deletes it; max 100)
  - **More details**: category (suggestions), tags (Enter, comma, Backspace), site name, Pin switch, Favourite switch
- **Autosave** while editing an existing note after 800 ms, with status idle / saving / saved / invalid. **New notes need an explicit "Add note".**
- **Conflict banner**: Keep mine / Use theirs / Save as new.
- **Discard guards**: new, invalid, conflict, deleted. A `beforeunload` guard is active.

**Toasts**
- Pin and favourite: toast, no undo.
- Archive: toast with **Undo**.
- Delete: confirm, then toast with **Undo**.

**Share inbox** (`components/notes/share-inbox-sync.tsx`, `lib/share-inbox/import.ts`, `public/sw.js:696-717`)
- **Trigger**: imports when the vault is ready and whenever the app becomes visible.
- **Sources**: the Android native inbox, or the PWA launch hash.
- **Dedupe** by URL: "That link is already in your vault".
- **Success** toast with **Undo**.

### 1.4 Bills & Dates (reminders)

**Route** `app/(app)/notes/dates/page.tsx`

| Param | Effect |
|---|---|
| `?id=` | Opens the detail. |
| `?new=1` | Opens the form. |
| `?new=bill` | Opens the form preset to Bill (`startAsBill`). |

Loading: `app/(app)/notes/dates/loading.tsx`.

**Screen: Bills & Dates** (`components/important-dates/important-dates-view.tsx`)
- **Header**:
  - NotesTabs
  - summary "N overdue · N today · N upcoming"
  - **"Add bill or date" hidden below md** (`:161`)
  - `NotificationNotice`, shown only when the platform supports reminders and permission is not granted (`notification-notice.tsx:11`); so **never on web/PWA**
- **Filters**: search; chips All · Due soon (14 days) · Overdue · Bills · Birthdays.
- **Sections**: Overdue · Today · Upcoming · Completed (collapsible). "All caught up". Empty and no-results states.
- **Row** (`reminder-row.tsx`):
  - circular checkbox (a cake for birthdays unless the birthday is today)
  - title, when, amount (masked through `useShowAmounts`), Monthly/Yearly, "Turns N", attachment count, bell-off icon, relative distance
  - ⋯ menu: Edit, Delete
- **Toggle**:
  - marks the item paid or done (haptic, `:124`)
  - a recurring item advances, with a toast like "Next one is due …"
  - Undo available

**Overlay: Reminder detail** (`reminder-detail.tsx`)
- **Primary action**: Mark paid/done, or Mark not done.
- **Other actions**: Edit, Delete (confirm, then Undo), "Notify me" switch.
- **Shows**: status, amount, repeats, note (linkified), attachments (inline preview, fullscreen, download) and links.

**Overlay: Reminder form** (`reminder-form.tsx`)
- **Type**: Date / Bill / Birthday.
- **Fields**:
  - Name (autofocus)
  - Amount (bills only, optional)
  - Date (year optional for birthdays); quick dates Today, Tomorrow, Next week, End of month
  - Repeats: Once / Monthly / Yearly
- **Notify** switch with alert chips 1 week / 3 days / 1 day / on the day. A missed-time warning appears.
- **More details**: time (default 9:00), note, attachments (files plus up to 10 links).
- **Bill defaults**: monthly, alerts 3/1/0.
- **On save**: asks for notification permission on native.

**Notifications**
- `ImportantDateNotifications` exits early unless `remindersSupported()` (`important-date-notifications.tsx:25`). That function is true **only on native Android/Capacitor** (`lib/reminders/native.ts:21-27`). Notifications are planned up to 200 (`lib/important-dates.ts`).
- `ReminderSync` covers credit-card bills only (`reminder-sync.tsx:15,27`). Tapping one routes to a path.
- **No notification code exists for document expiry or vehicle papers.**

**Linking**: `Reminder` has no `links` field, and `reminders` is not part of `LinkableCollection` (`lib/types.ts`; `lib/relations.ts:59-68`).

### 1.5 Vehicles

**Route** `app/(app)/vehicle/page.tsx`

| Param | Effect |
|---|---|
| `?id=` | Selects that vehicle (`:7-10`). An unknown id shows an inline notice. **`id` is not cleared from the URL.** |
| `?new=1` | Opens Add, then `new` is cleared. |

Loading: `app/(app)/vehicle/loading.tsx`.

**Screen: Garage** (`components/vehicles/vehicle-garage.tsx`)
- **Header**:
  - "Your garage" with a summary: renewals needing attention, dates not added, or "all papers in order"
  - **LicenceSheet** button
  - **Add vehicle hidden below md** (`:160`)
- **VehicleSlider** carousel:
  - scroll-snap, dots, previous/next, arrow keys
  - an "Add another vehicle" tile at the end
  - each card (`vehicle-card.tsx`): tone header, illustration, NumberPlate, and either the most urgent renewal, "Some dates not added", or "Papers up to date"
- **Active vehicle section**, rendered **inline on the page, not in an overlay**:
  - name
  - VehicleActions: Edit; ⋯ "Download all", "Delete vehicle"
  - VehicleOverview
- **Empty state** copy: "…keep its RC, insurance and PUC in one place, **with reminders before they expire**." (`:134`)
- **Delete vehicle**: the confirm explains that linked items stay. Toast with **Undo**. Haptic on save (`:85`).

**VehicleOverview** (`vehicle-overview.tsx`)
- **NeedsAttention**: tapping a renewal opens the whole vehicle form.
- **VehicleDocuments**.
- **Linked items** (`RelatedItemsSection`).
- **Details accordion**:
  - Registration: the registration number is copyable. Chassis and engine are `sensitive` and masked through `MaskedValue`. Includes a licence-cover check.
  - Insurance: policy number copyable, **not masked**.
  - PUC: hidden for electric vehicles.
  - Service, Specs, Custom.
  - Rows built with `detail-rows.tsx`.

**VehicleDocuments** (`vehicle-documents.tsx`)
- **Slots**: RC, Insurance, PUC (not for EVs), Invoice, Service. Each slot has a camera button (mobile) and Attach.
- **Kind guessing**: the kind is guessed from the file name (`guessDocumentKind`). The toast offers "Edit details".
- **More ways to add**: "Attach another document" (drag and drop); "Link from Documents" opens `LinkItemsPicker` limited to documents.
- **Delete**: "…will be permanently deleted from X. This can't be undone." (`:328`). **No undo.**
- **Preview sheet** (`document-preview-sheet.tsx`): Download, Replace, Edit details, Delete, plus metadata.
- **Doc form** (`vehicle-document-form.tsx`):
  - fields: type, name, valid till
  - a later date syncs to the vehicle's renewal
  - hint text: "Shown as expiring 60 days before"

**LicenceSheet** (`licence-sheet.tsx`): opens a read-only `DocumentDetailSheet` for the driving licence. Download is the only action.

**Vehicle form** (`vehicle-form.tsx`): uncontrolled FormData, with an error summary banner.
- **Main fields**, always shown:
  - type radio
  - make (required), model (required), registration number (required, formatted)
  - fuel, chassis, engine, owner
  - RC valid till, policy number, insurance valid till, PUC valid till (replaced by an "Electric vehicles don't need a PUC" note for EVs)
- **More details**: every non-main field renders only if it already has a saved value. `field()` returns `null` when `vehicleFieldSections[name] !== "main" && !hasSaved(name)` (`vehicle-form.tsx:333-340`). Each section renders only if one of its fields was saved (`:335-337`, `:461,491,504,551,566`).
  - Fields affected (`lib/vehicles.ts:235-267`): nickname, variant, year, colour, RTO, registered on, owner serial, purchased on, dealer, financer, **insurer (provider)**, plan, NCB, IDV, premium, PUC number, PUC centre, **odometer, last service, next service**, workshop.
  - They **cannot be entered** on a new vehicle, or on any vehicle where they were never set. Only "Custom fields" is always present (`:588-604`).

**Renewals** (`lib/vehicles.ts`, `getRenewals`): insurance, PUC, registration and service. Fixed 60-day window (`EXPIRY_WINDOW_DAYS = 60`, `lib/format.ts`).

### 1.6 Relations and linking

**Model** (`lib/relations.ts`)
- **Linkable collections** (`:59-68`): documents, vehicles, bankAccounts, debitCards, creditCards, credentials, contacts, notes. **Reminders are excluded.**
- **`MAX_LINKS = 50`** per item (`:70`). Links are stored on both items' `links` arrays (inferred from `actions.link`). The index is built bidirectionally (`:236-239`).
- **Implicit relations** that are computed, not user-made (`:180-209`): debit card → account, credit card autopay → account, credential → contact, account → mobile/email.
  - None involve this domain's objects. Documents, vehicles and notes only have explicit links.

**`RelatedItemsSection`** (`components/relations/related-items-section.tsx`)
- **Layout**: heading "Related" with a count; "Link item" button (40px mobile / 28px desktop) when the item has links.
- **States**:
  - loading skeleton while `phase === "loading"`
  - empty: "No related items" / "Link accounts, cards, documents or notes that belong together." with "Link item"
- **Items**: grouped by collection. Each row is a link to `hrefForItem` with an Unlink button. Unlink is revealed on hover on desktop and always visible on mobile.
- **Unlink** toast "Unlinked X" with **Undo** (`:135-138`).
- **"Suggested from your documents"**: one-tap "Link" based on personal details (`relevantDocuments`). Toast "Linked X", no undo.

**`LinkItemsPicker`** (`link-items-picker.tsx`, a `FormOverlay` titled "Link items", description "Connect related records so you can jump between them.")
- **Search**: "Search your vault", tokenised, matching title, subtitle and collection label.
- **Filter chips** by collection, shown when more than one collection is available.
- **Rows**: multi-select checkbox rows. Already related items are disabled and labelled "Linked" or the implicit reason.
- **Limit**: counter text near `MAX_LINKS`, plus errors.
- **States**: loading skeleton; "Nothing to link yet"; "No matches for 'q'" with Clear filters.
- **Submit**: "Link N items", then toast "Linked N items".

**`DocumentLinksField`** in the document form is a separate picker that links documents to documents only. The form's `syncLinks` keeps document-to-document links in step.

---

## 2. Top tasks (current steps, taps, friction)

Tap counts start from the module's landing screen on mobile (375px) and assume data exists. They are **inferred** from the component structure and not measured.

### T1. Find the passport number and copy it
1. Open Documents (1 tap via nav, or bottom bar / sheet, see Agent A).
2. Either type "passport" in search, or scroll to the Identity group. The group is collapsed unless it is first or a filter is on.
3. Tap the row to open the detail drawer.
4. Tap the eye to reveal, or tap copy directly.

**About 3–4 taps plus typing.**
- **Friction**: the face on the detail is never revealed (`document-detail-sheet.tsx:221`), so the user reads the number from the separate `MaskedValue`.
- Reveal resets each time the drawer remounts **(inferred)** from `useState` in `masked-value.tsx:242`.
- The clipboard auto-clears after 30s, which may surprise users pasting into slow government forms (`lib/use-copy.ts:6`).

### T2. Add a document from a phone photo (front and back)
1. Global add, then Document. The inline Add is hidden on mobile (`document-toolbar.tsx:101`).
2. "Take photo", then the camera captures a single shot (`capture=environment`).
3. Tap "Take photo" again for the back.
4. Pick Type (select).
5. Number (required for 5 types).
6. Expiry, if any.
7. Save.

**About 8–10 taps plus typing.**
- **Friction**:
  - the camera takes one file per launch
  - Type comes after the photo but drives which fields and requirements appear
  - "Remind me" implies a notification that never fires (§3, P1)
  - HEIC from some phones uploads but cannot be previewed (`lib/files/sniff.ts:130`)

### T3. See what bill is due next, and mark it paid
1. Bills & Dates (nav item, or the Notes tab).
2. Today/Upcoming sections are visible; the amount is masked when privacy is on.
3. Tap the circle to mark paid. Recurring bills advance, with toast and Undo.

**2 taps.** This is the most efficient flow in the domain.
- **Friction**:
  - the Home "due" card exists (`components/dashboard/due-reminders-card.tsx`), but notifications fire only on native Android
  - on web/PWA, the "Notify me" switch is shown but does nothing, with no explanation (`important-date-notifications.tsx:25`; `notification-notice.tsx:11`)

### T4. Renew vehicle insurance (record the new policy and date, attach the PDF)
1. Vehicles. Pick the vehicle in the carousel (swipe or dots).
2. NeedsAttention shows "Insurance expires …". Tapping it opens the **whole** vehicle form.
3. Edit policy number and insurance valid till. **Insurer name cannot be entered unless it was saved before** (`vehicle-form.tsx:340`; `lib/vehicles.ts:256`).
4. Save.
5. Scroll to VehicleDocuments, then the Insurance slot, then Attach. Pick the file.
6. Optionally "Edit details" to set valid till. A later date syncs back to the vehicle.

**About 8–10 taps across two separate surfaces.**
- **Friction**:
  - two disconnected places hold the same fact (vehicle field vs paper's valid-till)
  - a Documents "Insurance" type also exists, and is unrelated
  - the old paper's deletion cannot be undone (`vehicle-documents.tsx:328`)

### T5. Share a document with someone (time-limited link)
1. Open the document detail.
2. Share (footer).
3. Choose files, expiry and options.
4. Create, which encrypts and uploads; close is blocked meanwhile.
5. Copy link or native share.

**About 5–6 taps.**
- **Friction**:
  - needs connectivity and a session; offline behaviour is unverified
  - a warning says the key is in the link
  - bulk share is only available through selection mode, which can only be entered from the toolbar toggle (no long-press)

### T6. Save a link shared from another app
- **Android native or PWA share target**: the app opens, and the link is imported automatically when the app becomes visible. Toast with Undo.

**0–1 taps.**
- **Friction**:
  - if the vault is locked, the import waits until unlock **(inferred)** ("when vault ready")
  - the PWA path depends on the SW redirect to `/notes#share&…` (`public/sw.js:696-717`); unverified on iOS, where share_target is not supported **(inferred, platform knowledge)**

### T7. Jot a quick checklist
1. Notes, then type in QuickCapture. This creates a plain **note**, not a checklist.
2. To get a checklist: open the note, Edit, use the ChecklistEditor, then autosave.

**About 4–5 taps.**
- **Friction**:
  - quick capture cannot create checklist items
  - "New note" is hidden on mobile (`notes-view.tsx:220`)
  - no haptic feedback in Notes

### T8. Find which documents belong to a vehicle or an account
1. Open the item, then scroll to "Related" / "Linked items".

**1–2 taps.**
- **Friction**:
  - links must be made by hand through the picker
  - suggestions only cover documents, from personal details
  - vehicle papers in `vehicle.documents` are not Documents and cannot be linked from elsewhere

---

## 3. Usability problems

Severity: **Critical** blocks the core promise or risks data or trust · **Major** causes significant friction or misleads · **Minor** is polish.

| # | Problem | Evidence | Task | Severity | Heuristic |
|---|---|---|---|---|---|
| P1 | **Expiry reminders for documents and vehicle papers never notify.** The document form has "Remind me" (7–180 days) and the vehicle empty state promises "reminders before they expire", but the only notification planners are important dates (Android only) and credit-card bills. | `document-form.tsx` (Remind me); `vehicle-garage.tsx:134`; `reminder-sync.tsx:15,27`; `important-date-notifications.tsx:25`; no document/vehicle planner found | T2, T4 | Critical | H2, H1 (system promises what it does not do) |
| P2 | **Notifications do nothing on web/PWA, silently.** The "Notify me" switch and alert chips render on every platform, but `remindersSupported()` is native only. `NotificationNotice` hides itself on unsupported platforms, so the user is never told. | `lib/reminders/native.ts:21-27`; `notification-notice.tsx:11`; `reminder-form.tsx` | T3 | Critical | H1, H5 |
| P3 | **Vehicle form cannot capture most fields on a new vehicle**, including insurer, NCB, IDV, premium, odometer, service dates, nickname, year, colour, RTO and financer. Those inputs only render if a value was saved before. | `vehicle-form.tsx:333-340, 461-566`; `lib/vehicles.ts:235-267` | T4 | Critical (code-confirmed; whether data can arrive via import/sample needs runtime check) | H3, H7 |
| P4 | **Home does not surface expiring documents or vehicle papers.** `getExpiringItems` exists but nothing calls it. | `lib/selectors.ts:102`; grep shows no callers | T1, T4 | Major | H1 |
| P5 | **Sensitive free text is never masked.** Note content (the sample Wi-Fi password, pinned), document holder, DOB, address and type values, and the vehicle policy number all show in plain text while the privacy toggle is on. Masking covers only the document number, chassis, engine and amounts. | `note-detail.tsx`; `lib/sample-data.ts:327`; `document-detail-sheet.tsx:221-226`; `document-face.tsx`; `vehicle-overview.tsx`/`detail-rows.tsx` | T1 | Major | H4, trust/privacy |
| P6 | **Vehicle papers are a parallel document system.** `vehicle.documents` is separate from `documents`: not shareable, not in the Documents list or filters, not linkable, searchable by title only, with a fixed 60-day window against the configurable `reminderDays`. Insurance can live in two places. | `lib/types.ts` (Vehicle.documents); `vault-search.ts:106`; `vehicle-document-form.tsx` hint; `lib/document-types.ts` REMINDER_OPTIONS | T4, T5 | Major | H4, H6 |
| P7 | **Irreversible file deletes, while record deletes have Undo.** Document file delete and vehicle paper delete say "can't undo". Deleting a whole document, note, reminder or vehicle offers Undo. | `document-preview.tsx:214`; `vehicle-documents.tsx:328`; vs `documents-view.tsx`, `notes-view.tsx`, `important-dates-view.tsx`, `vehicle-garage.tsx` | T4 | Major | H3, H4 |
| P8 | **"Update" and "Needs attention" open the full edit form**, not the expiry field. The user must find the date among many fields. | `document-detail-sheet.tsx:196-200`; `vehicle-overview.tsx` (NeedsAttention) | T4 | Major | H7 |
| P9 | **Bills & Dates is absent from global search and from linking.** | `vault-search.ts:80-180` (no reminders case); `lib/relations.ts:59-68` | T3, T8 | Major | H4, H7 |
| P10 | **Inline "Add" is hidden on mobile in all four modules**, so adding depends on the global quick-add **(inferred)**. Empty states may be the only in-page entry. | `document-toolbar.tsx:101`; `notes-view.tsx:220`; `important-dates-view.tsx:161`; `vehicle-garage.tsx:160` | T2, T7 | Major (verify global add discoverability) | H6, H7 |
| P11 | **Bills & Dates identity is split.** It is its own nav item, it lives at `/notes/dates`, and it appears as a tab inside Notes. | `lib/nav.ts`; `notes-tabs.tsx`; `isActivePath` exclusion | T3 | Minor | H4, H2 |
| P12 | **Vehicle detail is inline, all other modules use overlays.** `?id` stays in the vehicle URL but is replaced elsewhere. | `vehicle-garage.tsx`; `app/(app)/vehicle/page.tsx:7-10`; vs `documents-view.tsx`, `notes-view.tsx` | — | Minor | H4 |
| P13 | **Document groups are collapsed by default** except the first, so finding a known item requires expanding a group or searching. | `documents-view.tsx` (group open state) | T1 | Minor | H6 |
| P14 | **Document search ignores file names**, and global search does not index them. A user who uploaded "rent-agreement-2026.pdf" cannot find it by that name. | `lib/document-types.ts:438-453`; `vault-search.ts:80-92` | T1 | Minor | H7 |
| P15 | **HEIC is accepted but not previewable**, so the user sees "No preview for this format" after uploading an iPhone photo. | `lib/files/sniff.ts:130`; `file-preview-frame.tsx` | T2 | Minor | H5 |
| P16 | **Quick capture cannot make a checklist**; checklist creation needs the full editor. | `quick-capture.tsx`; `checklist-editor.tsx` | T7 | Minor | H7 |
| P17 | **Selection and bulk actions exist only in Documents**, with no long-press entry. Notes, reminders and vehicle papers have no multi-select. | `documents-view.tsx:189`; no long-press handler found | — | Minor | H4, H7 |
| P18 | **Favourite, pin and suggested-link toggles have no Undo**, while archive and unlink do. | `documents-view.tsx`; `notes-view.tsx`; `related-items-section.tsx:140-142` | — | Minor | H3, H4 |
| P19 | **Haptics are inconsistent.** Save haptics exist in Documents, Bills and Vehicles, but none in Notes and none on any delete or toggle except reminders. | grep `haptic(` (see §0) | — | Minor | H4 |
| P20 | **Document detail shows the number twice**: the face (always masked) and the `MaskedValue` (revealable). Revealing one does not reveal the other. | `document-detail-sheet.tsx:221,226` | T1 | Minor | H8, H4 |
| P21 | **Manifest name is still "Vault"**, against RomOS naming. | `app/manifest.ts` | — | Minor | H4 |

### Cross-module inconsistencies (summary)

- **Undo**: present for record delete, archive and unlink. Absent for file delete, favourite, pin, suggested link and bulk share.
- **Detail surface**: Documents, Notes and Bills use a `DetailOverlay` (sheet or drawer). Vehicles use an inline section.
- **URL hygiene**: `?id` is replaced in Documents and Notes, and kept in Vehicles.
- **Expiry window**: documents use per-item `reminderDays` (default 60). Vehicles and vehicle papers use a fixed 60. Due-soon in Bills is 14 days. Format constants are URGENT 3 / SOON 14 (`lib/format.ts`).
- **Masking**: `MaskedValue` on the document number, chassis and engine. `useShowAmounts` on bill amounts. Nothing on notes, document values or the policy number.
- **Linking**: a generic picker for most items, a separate documents-only picker in the document form, and reminders cannot be linked.
- **Keyboard**:
  - `/` shortcut in Notes only
  - Enter moves to the next field in forms on **mobile only** (`form-overlay.tsx:133-145`)
  - the arrow-key carousel is in Vehicles only

---

## 4. Objects (OOUX)

Sources: `lib/types.ts`, `lib/relations.ts`, `lib/sample-data.ts`, `useVault` actions (`lib/vault-store.tsx`).

### Document (`VaultDocument`)
- **Attributes**:
  - id, type (10 types plus custom; see `lib/document-types.ts`), customTypeLabel, title, holder
  - **number (masked)**, issuer, issuedOn, expiresOn, reminderDays
  - values (type-specific fields: DOB, address and so on, **unmasked**), customFields, tags, set
  - favorite, files: DocumentFile[], links, updatedAt
- **Derived**: category, expiry status, missingParts (number / expiry / file), urgency sort.
- **Relationships**: has many Files; belongs to a Set (by string); links to any linkable item (≤50); shared through Share (many-to-many); suggested to items via personal details.
- **Actions**: create, create-and-add-another, add-to-set, edit, favourite, delete (Undo), bulk delete (Undo), share, bulk share, revoke link, download files, reveal/copy number, link/unlink.

### File (`DocumentFile`)
- **Attributes**: id, name, kind (pdf | image), mime, sizeKb, sizeBytes, pages, sha256, wrappedKey (E2E).
- **Relationships**: belongs to one Document, or to a Reminder (attachments), or is wrapped inside a VehicleDocument.
- **Actions**: upload (queue, retry), reorder (before save), preview, fullscreen (zoom, swipe), download, replace (cancellable), delete (**no undo**).
- **States**: queued, uploading, failed, stored, unavailable offline, locked, preview error, unsupported format (HEIC).

### Vehicle
- **Attributes**:
  - type, tone, nickname, make, model, variant, year, fuel, colour, registrationNumber
  - registration {rto, registeredOn, validTill, **chassisNumber (masked)**, **engineNumber (masked)**, vehicleClass}
  - ownership {owner, serial, purchasedOn, dealer, financer}
  - insurance {provider, policyNumber, plan, idv, premium, ncb, validTill}
  - puc? {certificateNumber, centre, validTill}
  - service {odometerKm, lastServiceOn, nextServiceOn, workshop}
  - specs, customFields, documents: VehicleDocument[], links
- **Derived**: renewals (insurance, PUC, registration, service), licence cover, EV PUC exemption.
- **Relationships**: owns VehicleDocuments (embedded, not Documents); links to any linkable item; driving licence shown from Documents via LicenceSheet.
- **Actions**: add, edit, delete (Undo), download all, copy registration and policy, reveal chassis/engine, attach paper, link from Documents.

### VehicleDocument (embedded)
- **Attributes**: id, kind (rc | insurance | puc | invoice | service | other), title, file, addedOn, expiresOn.
- **Relationships**: belongs to one Vehicle. Its expiry can push into the vehicle's renewal dates.
- **Actions**: attach (camera or file), edit details, replace, download, delete (**no undo**).

### Note (`NoteItem`)
- **Attributes**: type (note | link), title, content (**unmasked**), url, siteName, checklist [{text, done}], category, tags, pinned, favorite, archived, createdAt, updatedAt, links.
- **Relationships**: links to any linkable item. Created from the share inbox.
- **Actions**: quick capture, create, autosave edit, pin, favourite, archive (Undo), restore, delete (Undo), toggle checklist item, open/copy link, copy text, filter by tag or category, resolve conflict.

### Reminder (Bill / Date / Birthday)
- **Attributes**: title, date (year optional), birthday, time, note, files, urls (≤10), notify, alertDays, bill {amount} (masked through amounts toggle), repeat {every monthly | yearly, day}, completedAt, createdAt, updatedAt. **No links.**
- **Derived**: status (overdue / today / upcoming / completed), next occurrence, age ("Turns N").
- **Relationships**: owns Files. Shown on Home (`due-reminders-card.tsx`). Not linkable, not globally searchable.
- **Actions**: add (Bill / Date / Birthday), edit, mark paid/done (advances if recurring, Undo), mark not done, delete (Undo), toggle notify, view attachments.

### Share (link)
- **Attributes**: link {url, expiresAt, allowDownload, views, recipient}, documentIds, fileIds, status, activity. Password and view limit are set at creation.
- **Relationships**: references many Documents and Files. Revoked when a document is deleted (per confirm copy).
- **Actions**: create, copy, native share, revoke. Listed under Shared Documents (`/shared`, Agent C/A scope).

### Relation (`ItemRef` link)
- **Attributes**: collection, id. linked (explicit) vs implicit reasons.
- **Actions**: link (picker, suggestion), unlink (Undo), navigate.

---

## 5. Unknowns that need the running app

1. Whether the global quick-add is visible and discoverable on mobile in every module, given that inline Add is hidden (P10). This belongs to Agent A.
2. Whether vehicle "More details" sections ever appear for a new vehicle at runtime: is there another entry point, or does sample or import data populate them (P3)?
3. On Android native: do reminder notifications and taps route correctly, and does permission prompting on save behave well?
4. Does the PWA share target work end-to-end, and what happens when the vault is locked at share time?
5. Desktop first paint: does the `useIsDesktop` SSR fallback (`false`) flash a Drawer before the Sheet?
6. Offline behaviour:
   - can documents be added with files while offline (queued uploads)?
   - what does the share sheet show offline?
   - how do previews of uncached files look?
7. Are `MaskedValue` reveal states reset on overlay reopen, and does toggling the global privacy switch re-mask open values?
8. Carousel usability with three or more vehicles on 375px, and whether keyboard arrows conflict with page scroll.
9. Real performance of large PDFs (lazy pages) and HEIC fallbacks on actual devices.
10. Whether Android back closes nested overlays (detail, then share, then the confirm) one at a time as intended.
11. Toast stacking when several Undo toasts fire, for example bulk delete followed by an unlink.
12. The real tap counts in §2. They are inferred from structure.

## 6. Not verified

- No runtime, device or screenshot checks were done. Dev servers were not started, per the rules.
- Vault-store internals (`actions.remove` undo lifetime, `discardAttachments` retries) were not traced line by line.
- The exact line numbers of several statements in `documents-view.tsx`, `notes-view.tsx`, `note-detail.tsx` and `vehicle-overview.tsx` were not pinned. Those claims cite the file only.
- Agent A and Agent C scope (Home, Shared, Settings and global navigation) was only touched where records surface there.
