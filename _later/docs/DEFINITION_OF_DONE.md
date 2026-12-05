# Definition of Done (project level)

> **Lean mode (owner directive, 2026-11-26):** agents do not write or run tests (Jest, Playwright, axe, screenshots) and do not run independent reviews. The owner tests and reviews later. The only automated check is `npx tsc --noEmit` before each checkpoint commit.

Covers spec §41. The project is **not** complete merely because it compiles. Completion requires, to the extent the environment supports:

- [ ] All roadmap phases (00–21) addressed and gated
- [ ] Core modules implemented and working: credentials (with service groups), saved emails/phones, cards (debit/credit), bank accounts, documents, vehicles, investments, notes (incl. ideas), subscriptions, reminders, net worth, dashboard, global search, quick actions
- [ ] Scanners: card OCR, document scanner, QR/barcode
- [ ] Security architecture documented (threat model, key hierarchy, recovery limits)
- [ ] Responsive across mobile, tablet, desktop (designed for 360/390/768/1024/1440)
- [ ] Accessible interface (keyboard, screen reader semantics, contrast, reduced motion)
- [ ] Light and dark themes polished
- [ ] Installable PWA (manifest, service worker, icons)
- [ ] Offline support: encrypted local persistence, queue, sync, conflict handling
- [ ] Data integrity: no silent data loss; backups restorable
- [ ] Performance considered (lazy-loading, code splitting)
- [ ] Documentation: architecture, security, user guide, ops/deployment, recovery
- [ ] Deployment readiness and release procedure
- [ ] Honest limitations and residual-risk register

Do **not** claim perfection, complete security, or tests that were not performed.
