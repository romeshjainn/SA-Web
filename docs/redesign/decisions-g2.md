# Gate 2 decisions (owner, 2026-12-04)

Architecture approved: **Concept C ("Library") as the base + Money tab hybrid**, subject to the owner's review of RM-1…RM-21 (pending).

| # | Question | Decision |
|---|---|---|
| 1 | Q-6 / RM-17 unlock autofocus | **Yes, on the lock screen only.** RM-17 is withdrawn (autofocus kept there). |
| 2 | FP-2 locking discards unsaved work | **Yes, keep.** Use clear, honest wording (auto-lock settings + notice after unlock). |
| 3 | FP-5 privacy mode scope | **Per device.** Device-local UI preference (ruling D-8), defaulting to ON on a new device. The synced `maskByDefault` stays untouched. |
| 4 | Q-1 / B18 owed after full payment | **Set amount owed to ₹0** when paid ≥ owed (default ticked). |
| 5 | Q-14 credit card number | **Follows privacy mode.** Passwords and CVV remain hidden by default (G1 #3). |
| 6 | Q-15 joint holder | **Show, and allow optional editing.** Never mandatory. |
| 7 | Q-3 platform weighting | **60 phone / 40 desktop** confirmed. |
| 8 | Q-16 Android back | **Keep double-press to exit, from Home (dashboard) only.** Back from any sub-screen goes to the previous screen and never closes the app unexpectedly. |
| 9 | Q-17 UPI in bank details | **Yes, include the UPI ID when available, with its own copy action.** |

Constraints restated by the owner: frontend redesign only. No backend, database, authentication, encryption, sync or persistence changes.
Protected defect **B19** (orphaned files after session end) stays documented for the backend phase (`discovery/functional-bugs.md`, `future-improvements.md`).
