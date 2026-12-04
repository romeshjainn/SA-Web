# Requirement R-DEST — Destructive actions and vault deletion (CRITICAL · usability + safety)

Status: **Binding requirement for P2–P7**, approved at G1 (2026-12-04): all three tiers; erase = password + `ERASE`; delete account = password + `DELETE`; accurate counts and a backup opportunity first. Discovery only. **No deletion logic is changed.**
The redesign changes only the confirmation UI around existing store/settings actions (`remove`, `eraseAll`, delete account, revoke…).

## 1. Critical issue: "Erase vault" is weakly protected
| Fact | Evidence |
|---|---|
| Erase vault is irreversible and affects every device, yet needs only one AlertDialog click ("Erase everything") | `components/settings/erase-data-button.tsx:25-38` |
| Delete account (also irreversible) needs the master password **and** typing `DELETE`. Safeguards are inconsistent | `components/account/delete-account-dialog.tsx:88-117` |
| The erase dialog suggests exporting a backup but gives no button or link to Export | `erase-data-button.tsx`; `components/settings/data-settings.tsx` |
| The file count shown before erasing leaves out vehicle-paper and reminder files, so it understates the consequence | `data-settings.tsx:105` |
| Delete account appears in two places (Security and Data & backup) | `security-settings.tsx:44-68`; `data-settings.tsx:149-154` |

## 2. Wider destructive-action inconsistencies
| Finding | Evidence |
|---|---|
| `ConfirmDeleteDialog` (destructive styling) is reused for **non-destructive** confirms ("Stay unlocked", "Replace items", "Discard changes"), so every confirm looks like a delete | `components/common/confirm-delete-dialog.tsx:34`; `master-password-section.tsx:149`; `backup-restore-dialog.tsx:226`; `form-overlay.tsx:101` |
| Choosing "Never" auto-lock opens a destructive-styled confirm about a different setting | `master-password-section.tsx:31-36,149-160` |
| Deleting a record has Undo, but deleting a single file (document file, vehicle paper) is irreversible | `document-preview.tsx:214`; `vehicle-documents.tsx:328` |
| "Remove this bill" deletes with no confirmation and no undo | `components/credit-cards/bill-form.tsx:147`; `use-bill-actions.tsx:234-238` |
| Undo lasts only the 4 s Sonner default, while the store allows undo for 10 s on deletes with files/shares | Sonner `TOAST_LIFETIME = 4000`; `lib/vault-store-core.ts:150,294,707-713` |
| Revoking a share has no undo, by necessity (it is server-side). That is acceptable, but the consequence must be stated | `revoke-share-dialog.tsx` |
| Sign out has no confirmation and fails offline with a generic toast | `account-button.tsx:68-79`; `use-sign-out.ts:23-27` |

## 3. Required model: three tiers

| Tier | Applies to | Required UI |
|---|---|---|
| **T1 · Reversible** | Delete one item (password, document, note, card, account, holding, reminder, bill/statement), archive, unpin, unlink | No confirm dialog. Immediate action with an **Undo toast whose lifetime matches the store's undo window** (≥ 8 s, never shorter than the store allows). Cascades are named in the toast ("Deleted HDFC Savings and 1 linked debit card"). |
| **T2 · Irreversible, scoped** | Delete a single file, revoke a share link, regenerate recovery key, restore-with-overwrite, revoke other sessions, bulk delete above a threshold | Confirm dialog that **names the object and states the consequence** in one sentence. Destructive button labelled with the verb + object ("Delete passport-front.jpg"). Cancel is the default focus. |
| **T3 · Catastrophic** | Erase vault, delete account | Dedicated flow (full sheet on mobile, dialog on desktop), described below. |

### T3 flow (erase vault / delete account): one consistent pattern
1. **Consequences, counted.** A list generated from the real data: items per type, all files (including vehicle papers and reminder attachments), active share links, signed-in devices, and what is kept (e.g. contacts are kept on erase, per `vault-store-core.ts:145`).
2. **Backup first.** An inline "Export backup" action opens the existing export flow without leaving the dialog. A "Last backup: never / 3 days ago" line is shown when known.
3. **Re-authentication.** Master password, exactly as Delete account does today.
4. **Typed confirmation.** The user types a short, specific phrase (proposal: `ERASE` for erase vault, `DELETE` for delete account). Matching is case-insensitive with whitespace trimmed, `autocomplete="off"`, and a phrase that is easy to type on a mobile keyboard.
5. **Final button** stays disabled until steps 3–4 are satisfied, and is labelled with the outcome ("Erase all 128 items").
6. **After the action:** a clear end state that says what happened, and what to do next.

Options considered for step 4: typed phrase (chosen); hold-to-confirm (poor accessibility, no keyboard equivalent);
countdown delay (adds wait without adding understanding). Typed phrase + password matches the existing Delete-account
safeguard, so the two actions become consistent.

### Rules for every confirmation
- Destructive styling is used **only** for destructive actions. Neutral confirms ("Discard changes?", "Stay unlocked?") use neutral styling and specific copy.
- Every destructive action exists in **one** place, so Delete account is not duplicated.
- Destructive actions are never the primary or default button, never placed next to a frequently used action, and always have a 44 px target with spacing.
- On Android, back closes the confirm without performing the action.

## 4. Acceptance checks
- An inventory of every destructive action in the app, each mapped to T1/T2/T3 with the required UI.
- Erase vault and delete account follow the T3 flow, with counts that include every file source.
- No non-destructive confirm uses destructive styling.
- Undo toast lifetime ≥ the store's undo window for each action.

## 5. Implementation note (for G5, not now)
Changing the confirmation UI is a presentation change in `components/settings/*` and `components/account/*`. Those files are
owned by Dev 6 in `TEAM.md`. The underlying `eraseAll`, delete-account and `remove` logic stays untouched. If the counts need data
that the store contract doesn't expose, the developer stops and reports it.
