# Cross-module heuristic audit (ranked)

Merges 78 domain findings: inventory-a U1–U26, inventory-b P1–P21, inventory-c U1–U31. IDs are prefixed with their source (A-, B-, C-).
Problems are grouped into **themes**, ranked by severity × frequency of the affected job (`jtbd.md`). The evidence and file references are in the
source inventories. Orchestrator spot-checks are listed at the end.

## Severity scale
**Critical** = data loss, false sense of security, or blocked task · **Major** = repeated friction on a top job or a misleading control · **Minor** = polish/consistency.

## Ranked themes

### 1. Trust and privacy are inconsistent — CRITICAL
- Privacy mode doesn't govern passwords, many sensitive fields are never masked, there are four mask implementations, and amount toggles are per page (A-U1, B-P5, B-P20, C-U3).
- Clipboard-clear promise not always kept (A-U2).
- → **Requirement R-PRIV** (`requirements-privacy.md`). Jobs: J1–J3, J6, J11.

### 2. Destructive actions have inconsistent safeguards — CRITICAL
- Erase vault takes one click while Delete account needs password + typed phrase; erase understates file count; no backup link (A-U10).
- Destructive styling used for neutral confirms (A-U11, A-U8); irreversible file deletes beside undoable record deletes (B-P7); bill removal without confirm (C-U14); 4 s undo (C-U13); Delete account duplicated (A-U9).
- → **Requirement R-DEST** (`requirements-destructive-actions.md`). Job: J16.

### 3. The app promises things it doesn't do — CRITICAL
- Document/vehicle reminders never fire (B-P1); Notify switch is a silent no-op on web/PWA (B-P2); vehicle form can't capture fields (B-P3); expiring items never reach Home (B-P4).
- → `functional-bugs.md` B1–B4. Jobs: J4, J8, J15.

### 4. Navigation is organised by data type, not by job — MAJOR
- 13 module destinations; the phone tab bar picks Home/Documents/Credit cards/Passwords, and the rest (Money, Bank accounts, Debit cards, Contacts, Shared, Settings) sit under More (C-U2, A-U13).
- "Cards" tab opens credit only; debit needs a second switch (C-U2). Bills & Dates is a nav item, a `/notes/dates` route **and** a Notes tab (B-P11).
- Home repeats navigation with an 11-tile grid/list (C-U29). Phone top bar has five icons (C-U30); Settings is reachable from three places (C-U31).
- Inline Add is hidden on mobile in six modules, so the FAB is the only add (A-U5, B-P10). Contacts' `?new=1` always opens Email (A-U5).
- Jobs: all; especially J1–J3, J8.

### 5. Two interaction models for "open an item" — MAJOR
- Money, bank and card modules use carousel + inline detail with no list, search or sort (C-U7). Vehicles use inline detail (B-P12). Everything else uses list + sheet/drawer.
- Different section orders, delete locations, headers and footers (C-U17, C-U18, A-U16).
- Jobs: J2, J7, J9.

### 6. Parallel concepts split the same real-world thing — MAJOR
- Two bill systems with different windows on Home (C-U6, C-U15); vehicle papers vs Documents (B-P6); profile vs contact "primary" (A-U7); Money-path vs form-path creation with different defaults (C-U10).
- Jobs: J4, J5, J8, J15.

### 7. Money picture is incomplete — MAJOR
- No amount on Home; "Balance %" unexplained and unmasked (C-U1). Headline switches between net and total (C-U16).
- "I paid my card" has three verbs and a hidden precondition (C-U4), and isn't connected to bank balances (C-U5). SMS changes balances silently, with no undo (C-U9).
- Jobs: J5, J6, J7.

### 8. Finding things relies on knowing where they are — MAJOR
- Search skips reminders, holdings and file names, and matches numbers by last four only (C-U8, B-P9, B-P14).
- Filter/search/sort state isn't in the URL; Home tiles can't deep-link to filters (A-U6). Groups are collapsed by default in Passwords and Documents (A-U3, B-P13).
- Username copy missing on mobile list (A-U4); credit expiry has no copy (C-U11).
- Jobs: J1–J3, J10, J13.

### 9. Capture is slow — MAJOR/MINOR
- Long forms with key fields hidden in "More details" (A-T3); quick capture can't make a checklist (B-P16); camera takes one shot per launch (B-T2); "Update" opens the whole form instead of the date (B-P8); after saving, the detail isn't shown (A-U14).
- Jobs: J8, J14, J15.

### 10. Pattern drift and polish — MINOR
- Undo coverage (B-P18), haptics (B-P19, C-U26), keyboard shortcuts (B summary, C-U23), empty-state copy and search UI per module (A-U17), pin/star icons (A-U18), bank identity for "Other" (C-U27), autofocus on mobile (A-U23), list virtualisation threshold (A-U24), URL `?id` hygiene (A-U25, B-P12, C-U24), branding still "Vault" (A-U19, B-P21, C-U21).

## Accessibility and responsive notes (from code; runtime confirmation pending)
- Positive: skip link, live regions for sync/count, labelled icon buttons in most places, reduced-motion override (`app/globals.css:419-428`), 44 px targets on phone variants.
- Concerns: hover-only actions on desktop (A-U4); mobile autofocus (A-U23); carousels as the only browse model for cards and accounts (C-U7); per-page toggles that reset (C-U3); five-icon phone top bar (C-U30).
- Not verifiable without the browser: contrast in both themes, focus visibility, sticky-header overlap (A unknown 6), toast vs FAB placement.

## Orchestrator verification log (2026-12-04)
| Claim | Result |
|---|---|
| B-P3 vehicle fields hidden for new vehicles | ✅ `vehicle-form.tsx:333-340` |
| B-P4 `getExpiringItems` unused | ✅ only its definition exists |
| B-P2 reminders native-only | ✅ `lib/reminders/native.ts:21-27` |
| A-U1 password field ignores privacy | ✅ `password-field.tsx` has no privacy reference |
| A-U10 erase vault single confirm | ✅ `erase-data-button.tsx` uses `ConfirmDeleteDialog` |
| C-U1 Home Balance % clamp | ✅ `dashboard-view.tsx:66-70` |
| C-U2 phone tab bar items | ✅ `bottom-tab-bar.tsx:12-15` |
| C-U3 per-page amount state | ✅ `use-show-amounts.ts` (local `useState`) |
| C-U5 Move money excludes cards | ✅ `lib/money.ts:161-166` |
| C-U11 credit expiry has no copy | ✅ debit has `CopyField label="Expiry"` (`debit-card-details.tsx:61`); credit doesn't |
| C-U12 check button has no handler | ✅ but the line ref is wrong: actual `money-row.tsx:46` (inventory said :234) |
| C-U14 remove bill without confirm | ✅ `bill-form.tsx:147` calls `onRemove` directly |
| C-U19 `jointHolder` not editable | ✅ only in validation/search/form default |
| C-U21 "Vault" in metadata/manifest | ✅ `app/layout.tsx:21-26`; `app/manifest.ts:8-9` |
