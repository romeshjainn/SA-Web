# Brief 02b — UX architecture revision (before G2)

Owner: Senior UX Architect · Reviewer: Orchestrator · Date: 2026-12-04
Inputs: `ux/reviews/critique.md` (verdict: approve with required changes), `ux/reviews/a11y-usability.md` (3 blockers, 27 major),
`ux/flows.md` §5 (31 flow problems), `ux/preservation-map.md` §3 (gaps G-1…G-24), `ux/defects-coverage.md`, rulings D-1…D-10 in `ux/rationale.md`.
Rule: still **no visual styling**. Revise the architecture docs in place, keep IDs stable, and record every change in a `## Revision log` at the end of `rationale.md`.

## A. Accepted structural changes (must do)
1. **Bills have one home: Money.** Card bills and other bills live together in Money › Bills & dues (the owner's G1 #9 decision). The Vault chip becomes **"Dates"** (birthdays and important dates only). Home attention rows link to Money. `/notes/dates?id=` and card-bill notification links keep resolving. (Critique R1; heuristic B-P11)
2. **One amount rule:** *amounts are viewed and edited in Money (and the item's detail); details are copied in the Vault.* No balances or owed totals on Vault rows or headers. (Critique R3; a11y usability risks)
3. **One Vault view specification** with an explicit, short list of allowed per-type extensions (e.g. kind chips for Cards, attention filter for Logins). At most 3 rows of chrome above the first item at 375 px. Define the capped "All" overview (sections per type, N items each, "See all"). Correct the "no per-type page design" claim. Fix the second chip row: phone gets one chip row plus a **"Filters · N" button/sheet**, and "All types" sits outside the scroller. (Critique R2; a11y #6; FP-18)
4. **Add button must not cover row actions.** Use a header "Add <type>" in Vault views, and Home keeps a capture entry; define the phone placement so no copy column is ever covered. (Critique R4; a11y #5)
5. **Copy safety:** no visible reordering after copy, mark-paid or live search re-ranking while a finger or focus is on results (freeze order until the list is idle or left). Separate CVV from Number/Expiry in rows. Use word labels. Write a real **E3 error-risk analysis** (wrong-row, wrong-field, stale results). (Critique R5; a11y #5; FP-7, FP-8)
6. **Login rows get an inline "Open site"** when a URL exists; define the palette "Open" ambiguity (item vs site). (FP-1)
7. **Undo model per ruling D-10:** deletes without files/shares keep Undo until dismissed; deletes with them show the real deadline, and Undo is bound to the store's timer, not Sonner's. Add "Undo last change" to the palette. Return focus after undo. Lock or sign-out with pending undo: state what happens. Fix `interaction-rules.md` §7.2 and R-DEST references. (a11y UN-01 blocker)
8. **Desktop palette = APG combobox + grid popup inside a modal dialog.** Define the key model (query editing vs result navigation, inline copy keys), status announcements, and whether the palette stays open after copy (FP-23). Phone search is a plain results page, not a combobox. Resolve the `/` contradiction (G-3): one rule for global vs view filter. Copy shortcut is ⌘⇧C and never defaults to the password. `/` can be turned off (D-8) and never fires inside widgets. (a11y KB-04 blocker, #10)
9. **Focus table** in `interaction-rules.md` for every transition: open/close detail and sheets, save, delete, undo, filter change, lock/unlock, route change. On desktop split view, Enter moves focus to the detail, and Esc/"Back to list" returns it to the row. (a11y KB-06 blocker)
10. **Reveal rules:** a second reveal re-masks the first; turning privacy on clears all reveals; the 30 s re-mask pauses while focused, with "Keep shown"; screen-reader announcements for each class incl. partially masked values; reveal is a toggle button with a stable name; privacy control is a switch "Privacy mode". **Single money values can be revealed while privacy is on** (Home money line, Money headline and rows, Update all previous values). (a11y #4; FP-4, FP-6, FP-19)
11. **Missing-value states** for row actions (no CVV, expiry, username, URL, number). Do **not** use disabled buttons as the only reason carrier: keep them focusable with a visible reason, or hide them with an explanation in the detail. Same rule for T3 confirm buttons: validate on press with inline errors. (a11y #9; FP-11)
12. **One overlay at a time** in T3 flows: on desktop, erase/delete account is a page and Export is its only dialog. Define Android Back during upload, export and erase in progress. (FP-12, FP-13)
13. **History model per platform:** tab switch replaces the history entry, detail/edit pushes one; Android back order; desktop browser history; iOS standalone always has a visible Back. (a11y #7)
14. **Reflow:** 320 px width, short screens, sticky bars that unstick, focused field never hidden by sticky bars, no portrait lock (D-9). (a11y #8)
15. **"Still right" honesty:** check whether any **existing** save path already refreshes `balanceUpdatedOn` without changing the value (read `lib/balances.ts` and the balance editors). If yes, "Still right" may use that exact save (UI-composition rule). If not, label it honestly (e.g. "Checked: no change", session-only) and log "confirm balance without change" as a future improvement. (FP-15; critique E4)
16. **Search duplication:** decide between the Home search field and the Search tab (keep both only with a reason, as a P5 test hypothesis). Vault filters show global results inline when nothing matches locally. (Critique R6)
17. **`/me`:** read-only view whose rows open their source, account metadata moves to Settings, and add a phone entry point that is not only the avatar menu. Profile issues G-18 ("None" for email; non-editable address/gender/blood group): keep them consistent with what the contract supports. (Critique R9)
18. **Quick access:** the primary bank account appears by default (uses the existing `primary` flag). Cards and accounts are pinnable only if the contract supports it; if not, say so and rely on recent and primary. (Critique R8; E2 conditional)

## B. Gaps from the preservation map (resolve or justify each)
G-1…G-24 in `preservation-map.md` §3, notably: G-2 suggestion chips in the vehicle form and custom fields; G-4 standalone password generator entry; G-5 card bills due later than 7 days, "Check autopay" and "Previous bill not paid" on Home or Money; G-6/G-7 debit expiry stats and garage summary; G-8/G-9 add MON-07 and SHELL-31 to the RM list; G-10 list the T1 confirm removals as RM items with CT-11's impact list and DOC-20's share revocation timing; G-11 places for Make primary, Copy summary and Active links; G-12 search "Go to" commands; G-13 Shared links count; G-15 dropped haptics; G-17 ticking checklist items from the list; G-23 Money per-section adds and which form they use. Also: RM-6 must disclose the lost "recently added/updated" view (critique R8), and B14 needs one rule (parent draft vs discard guard).

## C. Scoring narrative
Correct the scoring narrative to the real margins: include the critic's blind scores side by side, and state plainly that C was chosen as the base for the secondary criteria, not for retrieval speed. Re-score error risk properly (it was 4 in 38 of 40 cells). Close the two R-DEST gaps (device count in the counts; verify the erase "kept" list against `vault-store-core.ts`).

## D. Owner decisions (do NOT decide; list them in `rationale.md` §9 with a recommendation)
- **RM-17 / Q-6, phone unlock autofocus:** the critic recommends autofocus (unlock precedes every frequent job). Present both.
- **FP-2, lock wipes unsaved work:** keeping drafts through lock conflicts with `docs/ARCHITECTURE.md` (no decrypted data beyond the unlocked session). Recommended: keep wipe-on-lock, warn honestly in auto-lock settings, and keep forms short.
- **FP-3, "lock when hidden: immediately"** breaks copy-and-switch and may break camera capture: honest wording + device check in P5.
- **FP-5, privacy mode is synced** across devices: keep it synced with a clear label, or make it a device-local preference (D-8 allows it).
- **Q-1/B18, owed set to ₹0** when the paid amount ≥ owed; Q-3 phone/desktop weighting 60/40; bulk delete threshold.
- **T1 confirm removals** (10 single-item deletes lose their confirm dialog in favour of Undo).
- **CRD-04:** credit card number now follows privacy mode (S2) instead of always masked. Passwords and CVV stay always concealed (G1 #3).
- **B16:** joint holder: G1 #10 decided "display when stored". Making it an optional editable field is a separate owner decision (the validator already supports it, `lib/banks.ts`).

## E. Constraints
Data contract, UI-composition rule, R-PRIV, R-DEST, G1 decisions and "no visual styling" all still apply. Keep `preservation-map.md` and `defects-coverage.md` consistent with your changes (update the affected rows; the completeness check must still pass at 436/436).
