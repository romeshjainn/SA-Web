# Future improvements (not in the redesign scope)

Ideas and needs found during the redesign that require data-contract, backend, native or protected-logic changes. They are logged here so
they aren't lost or silently built. Each entry gives its source and the reason it is out of scope.

| # | Improvement | Source | Why deferred |
|---|---|---|---|
| F1 | Expiry notifications for documents and vehicle papers | functional-bugs B2 | `lib/reminders/` (protected) |
| F2 | HEIC → JPEG conversion for previews | functional-bugs B15 | `lib/files/` (protected) |
| F3 | Private flag on notes | requirements-privacy P-3 | Data-contract change |
| F4 | Password history for credentials | inventory-a T4 | Data-contract change |
| F5 | Edit/extend share links | inventory-a U12 | Store/server contract has no edit or extend |
| F6 | Android `FLAG_SECURE` / app-switcher blur | requirements-privacy §3.12 | Native shell |
| F7 | Card payment updates the bank balance automatically | inventory-c U5 | Product decision; may be possible in the UI via `save` (evaluate in P2) |
| F8 | SMS sync change log with undo | inventory-c U9 | SMS state is outside the store contract |
| F9 | Run or persist pending file/share cleanups at session end, so deleted files aren't orphaned | functional-bugs B19 (`lib/vault-store-core.ts:847-851`) | Protected store logic; backend phase |
| F10 | Clear profile contact references when a contact is deleted | functional-bugs B20 (`lib/vault-store-core.ts:219-230`) | Protected store logic; backend phase |
