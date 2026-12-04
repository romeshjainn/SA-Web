# Functional bugs and broken promises found during discovery

These are **defects, not design opinions**. None has been fixed. Each is classified by whether it can be fixed within the frontend-only
redesign scope or whether it touches protected logic and needs an owner decision.

Legend: **FE** = presentation-layer fix possible during P5 · **PROTECTED** = touches logic listed as out of scope (needs owner approval or the backend phase) · **VERIFY** = runtime check needed first.

| # | Bug | Evidence | Severity | Class |
|---|---|---|---|---|
| B1 | **New vehicles can't capture most fields.** Insurer, NCB, IDV, premium, odometer, service dates, nickname, year, colour, RTO and financer render only if already saved. Orchestrator-verified | `components/vehicles/vehicle-form.tsx:333-340`; `lib/vehicles.ts:235-267` | Critical | FE |
| B2 | **Document "Remind me" and vehicle "reminders" never notify.** The UI promises reminders, but only important dates (Android) and card bills have planners | `document-form.tsx`; `vehicle-garage.tsx:134`; `components/reminders/reminder-sync.tsx:15,27` | Critical | PROTECTED (`lib/reminders/`). The UI must stop promising it until then |
| B3 | **"Notify me" does nothing on web/PWA and tells nobody.** `remindersSupported()` is Android-only, and the notice hides itself. Orchestrator-verified | `lib/reminders/native.ts:21-27`; `important-dates/notification-notice.tsx:11` | Critical | FE (honest UI) |
| B4 | **Expiring documents and vehicle papers never reach Home.** `getExpiringItems` has no callers. Orchestrator-verified | `lib/selectors.ts:102` | Major | FE (selector exists) |
| B5 | **Clipboard "clears in 30s" is not always true** | `lib/use-copy.ts:48,60-69,110` | Major | VERIFY, then FE copy (R-PRIV §3.5) |
| B6 | **Erase vault's file count leaves out vehicle-paper and reminder files** | `components/settings/data-settings.tsx:105` | Major | FE (R-DEST) |
| B7 | **Auto-lock "Never" shows a confirm about a different setting**, styled as a delete | `master-password-section.tsx:31-36,149-160` | Major | FE |
| B8 | **Profile primary email/mobile and Contact "primary" can disagree** | `profile-details.tsx:125,137-139`; `contacts-view.tsx:125-138` | Major | FE (both updates exist in store) |
| B9 | **Inline balance "Save" button has no handler**; it works only because the input loses focus | `components/money/money-row.tsx:46`; `editable-balance.tsx:36`; `card-usage.tsx` | Minor | FE, VERIFY on touch |
| B10 | **Input `maxLength` is longer than validation allows** (e.g. credit nickname 60 vs 40), so the user types and then gets an error | `credit-card-form-sheet.tsx`; `bank-account-form.tsx:208-349` | Minor | FE |
| B11 | **"Remove this bill" has no confirm** (corrected in WP1: it *does* offer Undo, `use-bill-actions.tsx:31-35,62-65`). Under R-DEST T1 an undoable delete needs no confirm, so the real defect is only the 4 s undo (see B17) | `components/credit-cards/bill-form.tsx:147` | Minor | FE (R-DEST T1) |
| B12 | **`/money/update` shows the Money skeleton while loading** (prefix match) | `components/layout/vault-content.tsx:31,63-66` | Minor | FE |
| B13 | **Unknown `?id=` silently selects another item** in carousel modules | inventory-c §9 | Minor | FE |
| B14 | **Debit form's "Add a bank account" link may leave without the discard prompt** | `debit-card-form.tsx:193-199`; `form-overlay.tsx:55-76` | Minor | VERIFY |
| B15 | **HEIC photos upload but can't be previewed** | `lib/files/sniff.ts:130` | Minor | FE (message) / PROTECTED (conversion) |
| B16 | **`jointHolder` is stored and searchable but can't be seen or edited** | `lib/types.ts:246`; `vault-search.ts:116` | Minor | FE (owner decides keep/drop) |
| B17 | **Undo toast (4 s) is shorter than the store's undo window (10 s)** | Sonner default; `lib/vault-store-core.ts:150` | Minor | FE (R-DEST) |
| B18 | **"Add bill" with "Already paid" leaves outstanding unchanged** (may be intended) | `use-bill-actions.tsx:223-232` | ? | Owner decision |
| B19 | **Pending file/share cleanups are cancelled on session end without running**, so deleted files may stay orphaned in storage (found in P2) | `lib/vault-store-core.ts:847-851` | Minor | PROTECTED (backend phase) |
| B20 | **Deleting a contact leaves its id in the profile** (`emailId`, `phoneId`, `altPhoneId`); the contact cascade clears credentials and bank accounts only. UI must render a dangling id as "None" (found in P4b) | `lib/vault-store-core.ts:219-230` | Minor | PROTECTED (backend phase; UI mitigation in redesign) |

Owner decision requested at G1: should FE-class bugs be fixed **as part of the redesign** (P5, recommended, since most are rebuilt anyway),
or as separate work? PROTECTED items (B2, B15 conversion) wait for explicit approval or the backend phase. Meanwhile the redesigned UI must
not make promises those features can't keep.
