# Store contract — `useVault` as the UI consumes it

Status: Phase 6–9 technical inventory (brief 04 §T) · 2026-12-04 · Owner: Technical Architect
Scope: what the **read-only** data layer (`lib/vault-store.tsx`, `lib/vault-store-core.ts`, `lib/types.ts`, `lib/vault/session-provider.tsx`) gives the UI.
Every claim cites `file:line` and was read in source on 2026-12-04 (**V** = verified in code). **U** = not verified / inferred. Nothing here may be changed;
if a screen needs something listed in §9, stop and report it (README "Data contract").

## 1. Hooks and where they work

| Hook / export | Returns | Where it works | Ref |
|---|---|---|---|
| `useVault()` | `VaultState & { actions: VaultActions }` | Inside `VaultProvider` only, which renders only while the vault is unlocked (`VaultGate` unmounts children otherwise). Throws outside | `lib/vault-store.tsx:54,312-316`; `components/lock/vault-gate.tsx:83-85`; `app/(app)/layout.tsx:20-21` |
| `useVaultSync()` | `VaultSync` (§6) | Same | `lib/vault-store.tsx:56-68,324-347` |
| `useItemMeta()` | `Readonly<Record<id, ItemMeta>>` — `{ createdAt, updatedAt, accessedAt? }` per item id | Same | `lib/vault-store.tsx:353-355`; `lib/vault-store-core.ts:52` |
| `useTrackAccess(key, id, active = true)` | void; calls `markAccessed` once `phase === "ready"` | Same | `lib/vault-store.tsx:357-363` |
| `useOptionalSyncEngine()` | `SyncEngine \| null` (null outside provider; used by file transport) | Anywhere | `lib/vault-store.tsx:349-351` |
| `usePersonalDetails()` | `PersonalDetails` built from profile + contacts + documents (form prefill / suggestions) | Inside `VaultProvider` (default value outside) | `lib/personal/context.ts:6-8`; `lib/vault-store.tsx:297-298,304` |
| `useVaultSession()` | `VaultSession` (§7: lock, unlock, auto-lock prefs) | Inside `VaultGate` (wraps `VaultProvider`) | `lib/vault/session-provider.tsx:40-58,260-264`; `components/lock/vault-gate.tsx:24-30` |
| Re-exported types | `CollectionKey, Collections, ConflictNotice, ItemMeta, ItemOf, NewShare, VaultAccount, VaultState` | — | `lib/vault-store.tsx:37` |

Provider tree inside `VaultStoreProvider`: `VaultSnapshotContext › VaultContext › PersonalDetailsContext › QueryCacheProvider` (`lib/vault-store.tsx:301-309`).

## 2. State shape

`VaultState = Collections & { profile: Profile; preferences: Preferences }` (`lib/vault-store-core.ts:44`).

| Key (`CollectionKey`) | Type | Linkable (`ItemRef`) | Has `links?` field | Ref |
|---|---|---|---|---|
| `contacts` | `Contact[]` | yes | yes | `vault-store-core.ts:28`; `types.ts:394-403` |
| `documents` | `VaultDocument[]` | yes | yes | `:29`; `types.ts:115-134` |
| `shares` | `Share[]` | no | no | `:30`; `types.ts:218-226` |
| `vehicles` | `Vehicle[]` | yes | yes | `:31`; `types.ts:153-205` |
| `bankAccounts` | `BankAccount[]` | yes | yes | `:32`; `types.ts:239-263` |
| `debitCards` | `DebitCard[]` | yes | yes | `:33`; `types.ts:267-281` |
| `creditCards` | `CreditCard[]` | yes | yes | `:34`; `types.ts:312-338` |
| `credentials` | `Credential[]` | yes | yes | `:35`; `types.ts:285-302` |
| `notes` | `NoteItem[]` | yes | yes | `:36`; `types.ts:354-370` |
| `holdings` | `Holding[]` | no | no | `:37`; `types.ts:342-348` |
| `reminders` | `Reminder[]` (dates, birthdays **and bills**) | no | no | `:38`; `types.ts:374-390` |

- Linkable set: `LinkableCollection` (`types.ts:52-60`), `LINKABLE_COLLECTIONS` (`lib/relations.ts:59-68`). V
- **Order:** every collection is sorted by store `meta.createdAt` descending, ties by id (`vault-store-core.ts:332-337`). Any other order is UI work. V
- **Before ready** the state is `emptyVaultState(userId)`: all arrays empty, default profile, `{ maskByDefault: true }` (`vault-store.tsx:108-121`; `vault-store-core.ts:265-267`). Use `phase`, not empty arrays, to tell "loading" from "empty". V
- Arrays are replaced (new references) only for collections that changed (`vault-store-core.ts:339-348`), so `useMemo` on a collection is effective. V

## 3. Entity fields (from `lib/types.ts`)

`?` = optional. Shared: `CustomField = { id, label, value }` (`:87-91`); `ItemRef = { collection: LinkableCollection; id }` (`:62`);
`BalanceTracking = { balanceUpdatedOn?: string; balanceHistory?: BalanceChange[] }`, `BalanceChange = { from, to, at }` (`:228-233`).

| Type | Fields | Ref |
|---|---|---|
| `Profile` | `name, emailId, phoneId, altPhoneId?, dateOfBirth, city, country, vaultId, memberSince` (`emailId/phoneId/altPhoneId` are **Contact ids**) | `:20-30` |
| `Preferences` | `maskByDefault: boolean; cardReminders?: CardReminderSettings` (`{ enabled, days: number[], hour }`) | `:405-414` |
| `Contact` | `id, kind: "email"\|"phone", value, label, primary?, note?, addedOn, links?` | `:392-403` |
| `VaultDocument` | `id, type: DocumentTypeId, title, holder, number, issuer, issuedOn?, expiresOn?, values: Record<string,string>, customFields, files: DocumentFile[], updatedAt, tags?, customTypeLabel?, set?, reminderDays?, favorite?, links?` | `:115-134` |
| `DocumentTypeId` | `aadhaar, pan, passport, driving-license, voter-id, certificate, marksheet, medical, insurance, custom` | `:64-74` |
| `DocumentFile` | `id, name, kind: "pdf"\|"image", sizeKb, pages?, mime?, sizeBytes?, sha256?, wrappedKey?` (encrypted attachment when `wrappedKey`+`sha256`) | `:93-103`; `vault-store-core.ts:187-195` |
| `Vehicle` | `id, type: car\|motorcycle\|scooter, tone: blue\|amber\|teal\|violet, nickname, make, model, variant, year?, fuel: Petrol\|Diesel\|Electric\|CNG\|Hybrid, colour, registrationNumber, specs: Record, registration{rto, registeredOn, validTill, chassisNumber, engineNumber, vehicleClass}, ownership{owner, serial, purchasedOn, dealer, financer?}, insurance{provider, policyNumber, plan, idv, premium, ncb, validTill}, puc?{certificateNumber, centre, validTill}, service{odometerKm?, lastServiceOn, nextServiceOn, workshop}, customFields, documents: VehicleDocument[], updatedAt, links?` | `:136-205` |
| `VehicleDocument` | `id, kind: rc\|insurance\|puc\|invoice\|service\|other, title, file: DocumentFile, addedOn, expiresOn?` (stored **inside** the vehicle, not in `documents`) | `:142-151` |
| `Share` | `id, link: ShareLink, documentIds, fileIds?, status: active\|expired\|revoked, endedAt?, activity: ShareActivity[]` | `:207-226` |
| `ShareLink` | `id, url, createdAt, expiresAt, allowDownload, views, recipient?` | `:105-113` |
| `ShareActivity` | `id, linkId, action: created\|viewed\|downloaded, device?, location?, at` | `:209-216` |
| `BankAccount` | `BalanceTracking & { id, bank: BankId, bankName, nickname, type: Savings\|Salary\|Current\|NRE\|NRO, holder, jointHolder?, accountNumber, ifsc, micr?, swift?, branch, branchAddress?, customerId?, upiId?, nominee?, openedOn?, balance?, primary?, mobileId?, emailId?, customFields, links? }` (`mobileId/emailId` = Contact ids) | `:235-263` |
| `BankId` | `hdfc, sbi, icici, axis, kotak, other` | `:235` |
| `DebitCard` | `id, accountId (BankAccount id), nickname, number, expiry, cvv, network: visa\|mastercard\|rupay\|amex, tier, contactless, atmLimit?, posLimit?, customFields, links?` | `:265-281` |
| `CreditCard` | `BalanceTracking & { id, nickname, bank, bankName, holder, number, expiry, cvv, network?, tier, contactless, creditLimit, outstanding, availableCredit?, minimumDue, statementDay?, dueDay?, statements?: CardStatement[], autopay, autopayAccountId?, rewards?, annualFee?, notes?, customFields, links? }` | `:312-338` |
| `CardStatement` | `id, statementDate, dueDate, amount, paidOn?` | `:304-310` |
| `Credential` | `id, name, url, username, contactId?, recoveryContactId?, password, category: social\|banking\|work\|shopping\|email\|custom, favorite, notes?, customFields, createdAt, updatedAt, passwordChangedAt, lastUsedAt?, links?` | `:283-302` |
| `NoteItem` | `id, type: note\|link, title, content?, url?, siteName?, tags, pinned, createdAt, updatedAt, archived?, favorite?, checklist?: { id, text, done }[], category?, links?` | `:350-370` |
| `Holding` | `BalanceTracking & { id, kind: wallet\|cash\|mutual-fund\|stock, name, amount, invested? }` | `:340-348` |
| `Reminder` | `id, title, date, birthday?, time?, note?, files: DocumentFile[], urls: string[], notify, bill?: { amount? }, repeat?: { every: monthly\|yearly; day }, alertDays?: number[], completedAt?, createdAt, updatedAt` | `:372-390` |

**Entity timestamps are the caller's job.** The store never writes `updatedAt`, `createdAt`, `passwordChangedAt`, `addedOn` etc. inside the item; it keeps its own `ItemMeta` (`vault-store-core.ts:466-470`). Build items with the existing `lib/` helpers (`applyDraft`, `applyReminderDraft`, `withBankBalance`…) so stored data matches today's paths (README UI-composition rule). V
**Ids:** `newId(prefix)` → `` `${prefix}-${crypto.randomUUID()}` `` (`lib/format.ts:103-105`). Singletons: `PROFILE_ID = "profile"`, `PREFERENCES_ID = "preferences"`, cash holding `CASH_ID = "cash"` (`vault-store-core.ts:143-144`; `lib/money.ts:60`). V

## 4. Actions (`useVault().actions`)

Types: `lib/vault-store.tsx:39-52`. Wrapper behaviour when the store is not mounted (locked / not yet created): `lib/vault-store.tsx:275-294`.
All writes are **optimistic**: state updates synchronously, then encrypt + enqueue run serially in the background (`vault-store-core.ts:451-520`).
If enqueue fails, the item is rolled back and `localError` + toast "A change couldn't be saved on this device, so it was undone. Try again." fire (`:149,503-513`; `vault-store.tsx:230`). No per-call promise reports this.

| Action | Signature → return | Semantics | No store mounted | Ref |
|---|---|---|---|---|
| `save` | `(key, item: ItemOf<K>) → void` | Upsert whole item by `item.id`. Missing/empty id → silently ignored. No validation, no merge, no equality check (saving an unchanged item still bumps `meta.updatedAt`). Keeps `meta.createdAt` on edit | no-op | `core:679-683,466-468` |
| `remove` | `(key, id) → undo: () => void` | Deletes item **with cascade** (§5), schedules file/share cleanup, returns an undo closure | returns no-op | `core:685-720` |
| `discardAttachments` | `(ids: string[]) → Promise<number>` (count that failed and are queued for retry) | Deletes uploaded attachments no longer referenced by any item (used when a form drops new uploads). Never deletes ids still referenced | rejects "Your vault is locked. Unlock it and try again." | `core:563-583,722-725`; `vault-store.tsx:276,280` |
| `markAccessed` | `(key, id) → void` | Writes `meta.accessedAt` inside the encrypted item; does **not** bump `updatedAt`; throttled to once per 60 s per item. Prefer `useTrackAccess` | no-op | `core:295,727-733,466-469` |
| `link` | `(owner: ItemRef, refs: ItemRef[]) → number` (links added) | Adds refs to **owner's** `links` only (one-sided storage; the relation index makes it two-way). Skips refs that don't exist, are the owner, are already linked either way; cap `MAX_LINKS = 50` per item | returns 0 | `core:735-747`; `lib/relations.ts:70,129-142,211-256` |
| `unlink` | `(a: ItemRef, b: ItemRef) → undo: () => void` | Removes the link from **both** sides. Undo re-adds it to each side that still exists; never expires (until lock) | returns no-op | `core:749-768` |
| `updateProfile` | `(patch: Partial<Profile>) → void` | Merges into stored profile; strips `vaultId`, `memberSince`, `verified` (derived). `name` falls back to the `OWNER_NAME` constant when blank | no-op | `core:770-777,269-287` |
| `setPreference` | `(key: keyof Preferences, value) → void` | Merges into stored preferences over defaults `{ maskByDefault: true }`. **Synced** to every device | no-op | `core:146,779-782` |
| `createShare` | `(input: NewShare) → Promise<Share>` | `NewShare = { expiresAt, allowDownload, recipient?, documentIds, password?, maxViews? }`. Resolves docs, calls sharing service, saves an `active` Share. Throws "Choose at least one document to share." if none. **Not used by today's UI** (see §9 G-6) | rejects (locked) | `core:46-50,784-814` |
| `revokeShare` | `(linkId) → Promise<void>` | Server revoke first (throws on failure; server "not_found" is treated as success), then marks the local share `revoked` + `endedAt`. Already non-active → no local change | rejects (locked) | `core:816-823`; `vault-store.tsx:155-161` |
| `eraseAll` | `() → Promise<void>` | Deletes every item **except `contacts`, `profile`, `preferences`**; waits for writes, then revokes live shares and deletes files. **No undo** | rejects (locked) | `core:145,825-835` |
| `flush` | `() → Promise<VaultState \| null>` | Awaits all queued writes, returns the latest state | resolves `null` | `core:843-845`; `vault-store.tsx:286-289` |

`useVaultSync()` also gives `syncNow()` (engine sync, or store retry without engine) and `retry()` (re-hydrate after `phase: "error"`) (`vault-store.tsx:335-341`; `core:667-677`).

## 5. Remove, cascade and undo (ruling D-10)

### 5.1 Cascade performed by `remove` (`vault-store-core.ts:205-240`)
| Removed | Also changes | Ref |
|---|---|---|
| any linkable item | Its ref is stripped from every other item's `links` (those items are re-saved) | `:232-239` |
| `documents` | Every `Share` whose `documentIds` includes it is **deleted** (multi-document shares too) | `:208-210` |
| `bankAccounts` | Debit cards with `accountId === id` are **deleted**; credit cards with `autopayAccountId === id` get `autopayAccountId: undefined, autopay: false` | `:212-217` |
| `contacts` | Credentials: `contactId` / `recoveryContactId` cleared; bank accounts: `mobileId` / `emailId` cleared. **`profile.emailId/phoneId/altPhoneId` are not cleared** (observation, not classified) | `:219-230` |

UI copy that names the cascade must derive it from state before calling `remove` (e.g. `cardsForAccount`, `sharesForDocument` in `lib/selectors.ts:23,35`).

### 5.2 Undo timing
| Case | What the store does | Undo window | Ref |
|---|---|---|---|
| Removed set (incl. cascade) has **no** attachment ids and **no** live share (`status === "active"` and `expiresAt` in the future) | No cleanup scheduled | **Unbounded** until the store is disposed (lock / sign-out / unmount) → D-10 "U-open" | `core:600-612,707,710-719` |
| Removed set has attachments (documents' `files`, vehicles' `documents[].file`, reminders' `files`) or live shares | Cleanup (revoke links + delete files) scheduled after `finalizeDelayMs` | **10 000 ms** from the `remove()` call (default; the provider passes no override). Not exported as a constant → D-10 "U-timed" | `core:197-203,294,526-546,707`; `vault-store.tsx:225-231` |
| Undo called after cleanup started | Nothing restored; `onError(UNDO_EXPIRED)` → `toast.error("Too late to undo. The deleted item's files and share links were already removed.")` | — | `core:150,712-714`; `vault-store.tsx:230` |
| Undo called a second time / after dispose | Silent no-op | — | `core:711` |
| Undo succeeds | Re-saves removed items with their original `createdAt` (list position restored) and restores cascade-changed items to their **pre-delete snapshot** (overwrites later edits to those items) | — | `core:716-718` |
| Lock / auto-lock / VaultProvider unmount | `dispose()` **runs** all pending cleanups immediately; pending undos become no-ops | ends | `core:867-887`; `vault-store.tsx:236-239,257-265` |
| Session ended remotely (`session_revoked`) | `endSession()` **cancels** pending cleanups without running them (protected defect B19) | ends | `core:847-859`; `vault-store.tsx:240-246` |

Implementation consequences (V unless marked):
- The store exposes **no deadline, no "has cleanup" flag, no list of pending undos.** To show the real deadline the UI must (a) predict U-timed vs U-open itself from the item (use `attachmentIdsOf` from `lib/vault-store-core.ts:187` on `files` / vehicle `documents[].file` / reminder `files`, plus `isShareLive` from `lib/selectors.ts:31` on shares that contain the document), and (b) start its own 10 s timer at the `remove()` call. The closure stays the authority: a late call yields the `UNDO_EXPIRED` toast.
- Sonner pauses its own timer on hover/expand/interaction and when the document is hidden (`node_modules/sonner/dist/index.mjs:667-668`), so a Sonner `duration` must not be used as the U-timed deadline. `duration: Infinity` disables auto-close (`index.mjs:644`); `toast.dismiss(id)` exists (`index.d.ts:145`). V (answers D-5)
- Bulk delete = one `remove()` per item → one independent 10 s finalizer each (`components/documents/documents-view.tsx:301-308`).
- "Undo last change" (palette / Alt+T, `ux/interaction-rules.md` §7.2) needs the UI to keep undo closures for the session; they all die on lock (above). Subscribe with `useVaultSession().onLock` to drop them and show the post-unlock notice.
- Non-delete undos are UI compositions, not store features: balance edits re-save via `undoBankBalance / undoOutstanding / undoHoldingAmount` and refuse with "Can't undo — A balance has changed since then." when the amount moved (`components/money/use-update-balance.ts:42-61`); bill actions re-save the whole pre-change card (`components/credit-cards/use-bill-actions.tsx:31-35`); share-inbox import undo removes the created notes (`components/notes/share-inbox-sync.tsx:84`).

## 6. Loading, sync and offline flags (`useVaultSync()`)

| Field | Type / values | Meaning | Ref |
|---|---|---|---|
| `phase` | `"loading" \| "ready" \| "error"` | `ready` once the local mirror or first sync succeeds. `error` only if never ready (and after `endSession`) | `core:56,614-640,854` |
| `status` | `SyncStatus { state: "idle"\|"syncing"\|"offline"\|"error"; pending; failed; lastSyncAt?; error?; errorCode?; offlineReady; localReady? }` | Live engine status | `lib/sync/types.ts:44-55` |
| `status.errorCode` | `network, auth, session_revoked, collection_mismatch, quota_exceeded, invalid_item, server, local_storage, local_quota` (user messages in `lib/sync/errors.ts:15-25`) | — | `lib/sync/errors.ts:13-25` |
| `undecryptable` | number of rows that failed to decrypt | — | `core:357,418-423` |
| `localError` | last local write failure message or `null` | — | `core:371-375` |
| `conflicts` / `recentConflicts` | count / last 20 `{ id, collection, winner: "local"\|"server", preserved }` | Non-minor sync conflicts | `core:58,152,431-449` |
| `sessionEnded` | boolean | Session revoked elsewhere; data wiped from memory | `core:847-859` |
| `engine`, `userId` | `SyncEngine \| null`, string | For file transport / settings | `vault-store.tsx:342-343` |

Current shell gate: `VaultContent` shows `SessionEndedState` → children (`ready`) → `VaultLoadFailed` (`error`) → route skeleton (`loading`) (`components/layout/vault-content.tsx:101-109`). Online state: `useOnlineStatus()` (`lib/pwa/use-online-status.ts:22`).

## 7. Lock and session (`useVaultSession()`, read-only `lib/vault/`)

| Member | Type | Ref |
|---|---|---|
| `status` | `"loading" \| "needs-setup" \| "locked" \| "unlocked"` | `lib/vault/session-core.ts:21,38-46` |
| `userId, loadError ("offline"\|"network"\|"corrupt"\|"signed_out"\|null), keyringSource, hasRecoveryKey, unlockRetryAt, lockNotice ("password_changed"\|"password_changed_elsewhere"\|"keys_changed_elsewhere"\|null)` | state | `session-core.ts:22-23,33,38-46` |
| `lock()` | manual lock (`reason: "manual"`) | `session-provider.tsx:231` |
| `onLock(listener(reason))` | reasons `manual, idle, hidden, remote, signed_out, disposed, password_changed, key_changed` | `session-provider.tsx:49`; `session-core.ts:24-32` |
| `unlock, unlockWithRecovery, setup, changeMasterPassword, regenerateRecoveryKey, lockAndWipe, verifyKeyring, retry, getVaultKey, deriveSubkey` | from controller | `session-provider.tsx:40-49,221-236` |
| `autoLockMinutes / setAutoLockMinutes`, `lockOnHide / setLockOnHide`, `hideGraceSeconds / setHideGraceSeconds`, `stayUnlocked / setStayUnlocked` | **device-local** (localStorage `vault:*` keys) | `session-provider.tsx:50-57,237-253`; `lib/vault/preferences.ts:1-4` |

On any lock, `VaultGate` unmounts the whole app subtree (unsaved form state is lost; G2 #2 keeps this) and the store is disposed (`vault-gate.tsx:83-85`; `vault-store.tsx:236-239`).

## 8. Read-only `lib/` helpers the UI already uses

Import freely; never edit. Signatures: see the cited export lines.

| Module | Use for | Key exports (line) |
|---|---|---|
| `lib/format.ts` | Dates, money, masking, ids | `todayIso 15`, `daysUntil 26`, `formatDate 30`, `formatRelative 52`, `formatInr 65`, `MASKED_AMOUNT 73`, `maskNumber 75`, `lastFour 81`, `endingOf 85`, `plural 99`, `newId 103`, `getExpiryStatus 143`, `expiryToneClass 157` |
| `lib/balances.ts` | Balance edits with history (+ undo) | `sameAmount 9`, `withBankBalance 21`, `withOutstanding 27` (settles statements at ≤0), `withAvailableCredit 38`, `undoBankBalance 42`, `undoHoldingAmount 46`, `undoOutstanding 50`, `withHoldingAmount 70` |
| `lib/money.ts` | Money overview totals and entries | `getMoneySummary 124`, `bankEntry 95`, `cardEntry 107`, `holdingEntry 82`, `getMoveTargets 161`, `getMoveSources 169`, `canMove 173`, `addKinds 65` |
| `lib/card-bills.ts` | Credit-card bills and statements | `getBills 162`, `getOpenBills 170`, `summarizeBills 198`, `billUrgency 180`, `markStatementPaid 254`, `saveStatement 234`, `removeStatement 247`, `outstandingAfterPayment 228`, `suggestedStatement 276` |
| `lib/credit-cards.ts` | Utilisation, billing dates | `utilizationOf 14`, `availableOf 18`, `creditUsage 27`, `utilizationTone 57`, `nextStatementDate 93`, `amount(value, visible) 4` |
| `lib/cards.ts` | Card faces, numbers, expiry | `debitCardFace 31`, `creditCardFace 44`, `detectNetwork 48`, `maskedCardNumber 80`, `getCardExpiry 62`, `cardDetailsText 84`, `validateCardBasics 94` |
| `lib/banks.ts` | Bank metadata, validation | `banks 25`, `bankNameOf 90`, `bankFace 96`, `validateBankAccountDraft 172` |
| `lib/credentials.ts` | Logins | `hostOf 22`, `safeHref 34`, `groupByPlatform 89`, `matchesQuery 111`, `validateCredentialFields 129` |
| `lib/password-health.ts` | Strength / reuse / age | `getStrength 68`, `getPasswordHealth 126`, `healthIssues 160`, `findReuse 169` |
| `lib/document-types.ts` | Document type config, expiry, sort | `documentTypes 62`, `getDocumentType 250`, `documentExpiryStatus 336`, `missingParts 355`, `sortDocuments 387`, `matchesDocumentQuery 438` |
| `lib/vehicles.ts` | Vehicle config, renewals, form | `getRenewals 143`, `urgentRenewal 178`, `vehicleName 199`, `validateVehicleForm 345`, `withKindExpiry 446`, `deleteVehicleDescription 470` |
| `lib/important-dates.ts` | Reminders, bills, birthdays | `IMPORTANT_DATES_HREF 9`, `reminderStatus 97`, `groupReminders 110`, `dueReminders 118`, `withCompleted 158`, `applyReminderDraft 273`, `reminderHref 67` |
| `lib/notes.ts` | Notes filters, drafts, checklist | `filterNotes 131`, `sortNotes 144`, `applyDraft 327`, `toggleChecklistItem 183`, `editorSync 359`, `linkify 196` |
| `lib/relations.ts` | Links and related items | `buildRelationIndex 211`, `relatedOf 258`, `describeRef 327`, `hrefForItem 348`, `iconFor 340`, `tintFor 344`, `MAX_LINKS 70` |
| `lib/selectors.ts` | Cross-collection queries | `byId 11`, `contactValue 15`, `cardsForAccount 23`, `isShareLive 31`, `sharesForDocument 35`, `contactUsage 45`, `getCounts 65`, `getExpiringItems 102`, `getRecentItems 169` (needs `useItemMeta`) |
| `lib/shares.ts` | Share status/labels | `shareStatus 8`, `remainingFraction 21`, `compareShares 27`, `shareRecipient 46` |
| `lib/security-score.ts` | Security score | `securityScore 16` |
| `lib/sample-data.ts` | Fictional data for dev/test (via Settings › "Add samples") | `buildSampleData 88`, `addSampleData 396` (no shares) |
| `lib/use-copy.ts` | Copy + toast + clipboard clear (30 s) | `useCopy 123`, `copyText 105`, `CLIPBOARD_CLEAR_MS 6` |
| `lib/use-media-query.ts` · `lib/use-today.ts` · `lib/use-settled.ts` · `lib/haptics.ts` | `useIsDesktop` (≥768px) 17 · `useToday` 17 · `useSettled` 5 · `haptic(kind)` 3 | — |
| `vault-store-core.ts` | `attachmentIdsOf 187`, `UNDO_EXPIRED 150`, `COLLECTION_KEYS 129` | — |

UI-layer modules (in `components/`, may be reworked under the UI-composition rule): `components/layout/vault-search.ts` (`searchVault 214`), `components/relations/use-relations.ts` (`useRelations 43`), `components/money/use-update-balance.ts`, `components/credit-cards/use-bill-actions.tsx`, `components/money/use-show-amounts.ts`.

## 9. What the contract does NOT expose

| # | Missing | Today's evidence | Consequence for the redesign |
|---|---|---|---|
| G-1 | **Device-local privacy mode** (G2 #3) | Only synced `preferences.maskByDefault` exists (`types.ts:411-414`); top-bar toggle and Settings both write it (`components/layout/privacy-toggle.tsx:13`; `components/settings/vault-preferences.tsx:18`) | Must be UI-layer device state (precedent: `vault:*` localStorage keys, `lib/vault/preferences.ts:1-4`). Note `maskByDefault` also drives reminder-notification amounts (`components/reminders/reminder-sync.tsx:20`) and search masking (`components/layout/command-search.tsx:74`); which value those read is a spec decision (S2), not a store change. Whether sign-out must clear the new key: **U** |
| G-2 | Pin / favourite for bank accounts, debit and credit cards, vehicles, contacts | Only `VaultDocument.favorite`, `Credential.favorite`, `NoteItem.pinned/favorite` exist; `BankAccount.primary`, `Contact.primary` mean "primary", not pin | Any pinning of these is a new field → owner decision |
| G-3 | Confirm a balance **without changing it** (refresh `balanceUpdatedOn`) | `withBankBalance` / `withOutstanding` / `withHoldingAmount` return the item unchanged when the amount is the same (`lib/balances.ts:22,28,71`); no existing path sets `balanceUpdatedOn` alone | New value semantics → owner decision |
| G-4 | Undo deadline, U-timed flag, pending-undo list, "undo last" history | §5.2 | UI computes and holds them; see §5.2 consequences |
| G-5 | Batch remove / batch save | One call per item | Bulk = loop; N toasts or one aggregated toast is a UI choice |
| G-6 | `createShare` with file selection or progress | `NewShare` has no `fileIds`, no progress (`core:46-50`); the real share sheet bypasses it, calling `createShareLink` from `lib/sharing/client` and then `actions.save("shares", …)` (`components/documents/share-document-sheet.tsx:330-366`) | Keep the existing sheet logic path; `actions.createShare` is not equivalent |
| G-7 | Archive for anything but notes | Only `NoteItem.archived` | — |
| G-8 | Links on reminders, holdings, shares | Not in `LinkableCollection` (`types.ts:52-60`) | No related-items section for these |
| G-9 | Trash / recently deleted, restore after lock | Undo dies on dispose | — |
| G-10 | Write-result per call | `save` returns `void`; failures surface only as rollback + toast + `localError` | Await `flush()` where a flow must know writes finished (e.g. `components/settings/sample-data-button.tsx:25`) |
| G-11 | Store-level search, sorting, filtering | — | UI-layer (`vault-search.ts`, `lib/*` sorters) |
| G-12 | Item-level field validation | `save` checks only `id` | Use `lib/*` validators (`validateBankAccountDraft`, `validateCredentialFields`, `validateVehicleForm`, `validateReminder`, `validateDraft`…) |
| G-13 | Clearing profile contact references on contact delete | `withoutItem` skips `profile` (`core:219-230`) | UI must tolerate a `profile.emailId/phoneId` that no longer resolves (`contactValue` returns undefined, `lib/selectors.ts:15`) — U how today's UI renders it |

## 10. Not verified
- Behaviour of `revokeShare` / `createShare` against a real server (only code and `tests/store/vault-store-core.test.ts:482-524` read).
- Whether the Android WebView exposes `window.navigation` used by back handling (`lib/native/back-navigation.ts:103`).
- Runtime behaviour of any flow; no dev server or tests were run for this document.
