# Requirement R-PRIV — Consistent privacy mode (HIGH PRIORITY · UX + security)

Status: **Binding requirement for P2–P7** (owner, 2026-12-04). It is documented here and nothing has been implemented.
Scope guard: this requirement covers **presentation only**. Encryption, storage, sync and the existing
`preferences.maskByDefault` logic are not changed. The redesign uses the existing preference as the single
source of truth for privacy mode, and keeps per-value reveal as local UI state.

## 1. Problem (evidence)
Privacy mode today means different things in different places:

| Finding | Evidence |
|---|---|
| The toggle says it hides "sensitive values", but passwords ignore it. They are always masked, and turning privacy off still leaves them hidden | `components/settings/vault-preferences.tsx:14`; `components/layout/privacy-toggle.tsx:12-15`; `components/passwords/password-field.tsx:28` |
| Four separate masking implementations with different rules and mask formats: `MaskedValue`, `SecretField` (credit only), `CvvValue`, `SecretInput` | `components/common/masked-value.tsx:29-63`; `components/credit-cards/secret-field.tsx`; `components/cards/cvv-value.tsx:76-111` |
| Debit and account numbers follow privacy mode; credit card numbers and CVVs are always masked | inventory-c §1.8 |
| Amounts use a **per-page** eye that resets on navigation (`useState` per page) | `components/money/use-show-amounts.ts:6-17` |
| Never masked: credential custom fields (can hold PINs), credential notes, note content (sample Wi-Fi password), document holder/DOB/address/type values, vehicle policy number, UPI ID, customer ID, MICR/SWIFT, card and account custom fields, utilization and "Balance %" | `credential-detail.tsx:171,178`; `note-detail.tsx`; `document-detail-sheet.tsx:221-226`; `bank-account-details.tsx:187-189,254-278`; `credit-card-details.tsx:241-248`; `debit-card-details.tsx:329-336`; `dashboard-view.tsx:66-70`; `card-usage.tsx` |
| Holding edit form shows balance history unmasked (`show` hard-coded) | `components/money/money-item-form.tsx:382-388` |
| Inline balance editors show the real value on focus even while hidden | `components/money/balance-input.tsx:78-83,121-122` |
| Document detail shows the number twice (face always masked, field revealable). Revealing one doesn't reveal the other | `document-detail-sheet.tsx:221,226` |
| Copy toast always promises "Clipboard clears in 30s"; the clear is skipped when the page was hidden and clipboard-read permission is missing (likely on mobile, to be verified at runtime) | `lib/use-copy.ts:48,60-69,110` |

Search snippets (`vault-search.ts:207-212`) and card-reminder notification bodies (`lib/reminders/plan.ts:50-56`) already respect privacy and must keep doing so.

## 2. Sensitivity classes (designated sensitive information)

| Class | Contents | Default mask format |
|---|---|---|
| **S1 · Secrets** | Passwords, CVV, card PIN / ATM PIN (incl. custom fields holding them), recovery key, share passwords | `••••••••` (no partial reveal) |
| **S2 · Identifiers** | Full card numbers, bank account numbers, UPI ID, customer ID, document numbers (passport, Aadhaar, PAN, licence…), policy numbers, chassis and engine numbers | `•••• 4821` (last 4 visible) |
| **S3 · Money** | Balances, outstanding, bill amounts, totals and net worth, balance history, and **derived figures** (utilization %, balance %, per-card % used) | `₹ ••••` |
| **S4 · Personal records** | Date of birth, address, document holder details and type-specific values, sensitive custom fields, note content flagged private (see decision P-3) | `••••` with field label visible |
| **Not sensitive by default** | Item names, banks, networks, expiry dates, emails and mobile numbers (decision P-2) | shown |

## 3. Required behaviour

1. **One global privacy mode** ~~backed by the existing `preferences.maskByDefault`~~. **Superseded by owner decision G2 #3 (2026-12-04): privacy mode is per device**, stored as a device-local UI preference; `maskByDefault` stays untouched. Behaviour: `ux/privacy-security.md` §2. There are no per-page amount toggles. Every screen,
   overlay, search result, notification, tooltip, card face and form obeys the same mode.
2. **Privacy ON (default):** every S1–S4 value is masked everywhere, including card faces, KPIs and derived percentages.
3. **Privacy OFF:** S2–S4 are shown. **S1 stays masked until revealed** (recommended; decision P-1). The control's label states
   exactly what it does, e.g. "Hide numbers and amounts. Passwords always stay hidden."
4. **Per-value reveal** is always explicit (eye button, labelled "Show <field>"). It is local UI state and re-masks automatically when the
   item closes, on navigation, on lock or app hide, and after a fixed timeout (proposal: 30 s). One reveal covers every
   representation of that value on screen (e.g. a document face and its number field).
5. **Copy never requires reveal.** Copying gives honest feedback: the toast only promises clipboard clearing when the app can actually
   guarantee it, and otherwise says "Copied. Clear your clipboard when done" (copy text decided in P4).
6. **One component family** renders every sensitive value (`SensitiveValue` / `SensitiveInput` in the P4 design system), with a single
   mask format per class. The four current implementations are replaced in the UI layer only.
7. **Editing:** an edit field for a masked value starts masked and reveals only on an explicit action or after the user starts typing a
   replacement. Focus alone does not reveal it.
8. **Derived and aggregate values follow their source class.** No figure leaks information that its inputs would hide.
9. **Visible state:** the shell always shows whether privacy mode is on. Toggling announces the new state via a live region.
10. **Accessibility:** masked values are announced as "<field>, hidden"; reveal and copy buttons have names; nothing relies on colour.
11. **Screenshots and agents:** QA screenshots are captured with privacy mode ON and fictional data only.
12. **Out of scope (record only):** Android `FLAG_SECURE` and app-switcher blur are native-shell features. Note them for a later phase.

## 4. Acceptance checks (P6 / P7)
- A matrix of every S1–S4 field × {privacy on, privacy off, revealed} × {list, detail, card face, search, form, notification} passes.
- No page-local amount toggle remains.
- Turning privacy ON hides every S2–S4 value on the current screen without reload.
- Copy works for every S1–S2 value without revealing it, and the toast text matches actual behaviour.

## 5. Decisions (resolved at G1, 2026-12-04)
- **P-1 → Yes.** Passwords and CVV stay concealed even when privacy mode is off; one-at-a-time reveal.
- **P-2 → Not sensitive.** Emails and mobile numbers are not masked by privacy mode.
- **P-3 → Stronger than recommended.** With privacy on, note previews **and note contents** are hidden in lists **and** detail views until explicitly revealed (UI only).

### Original options (for reference)
- **P-1** Should S1 secrets (passwords, CVV) stay masked even when privacy mode is off? **Recommended: yes** (standard password-manager behaviour).
- **P-2** Should emails and mobile numbers count as sensitive (S4)? Recommended: no (they are pasted into forms often), but they follow privacy on Home and in search.
- **P-3** Note content: notes have no "private" flag in the data contract. Options: (a) mask all note bodies in lists when privacy is on (UI only);
  (b) mask notes in a chosen category; (c) add a private flag later as a data change (a backend-phase item). **Recommended: (a) for lists, full text in the open note.**
