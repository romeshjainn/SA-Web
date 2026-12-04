# Gate 1 decisions (owner, 2026-12-04)

| # | Decision |
|---|---|
| 1 | All 10 discovery themes and 16 JTBD situations are the foundation for UX architecture. Keep the classes distinct: UX problem, frontend defect, protected-logic defect, security issue, future improvement. |
| 2 | Frequency estimates (design assumptions, not measured): see `discovery/jtbd.md`. **Optimize for frequent retrieval, copying, searching and balance checking.** Erasing the vault is extremely rare. |
| 3 | Passwords and CVV stay concealed by default **even when privacy mode is off**. Sensitive information supports controlled, one-at-a-time reveal. |
| 4 | Emails and mobile numbers are non-sensitive by default and are not masked by privacy mode. |
| 5 | With privacy mode on, note previews **and note contents** are hidden in lists **and detail views** until explicitly revealed. |
| 6 | Adopt all three safeguard tiers. Erase vault: password + typed `ERASE`. Delete account: password + typed `DELETE`. Accurate counts and a backup opportunity first. Deletion logic is not modified. |
| 7 | Fix the 18 frontend defects as part of the redesign where appropriate. No unrelated features, no protected business-logic changes, and data-layer tests stay green. |
| 8 | Document reminders, vehicle reminders and HEIC conversion are deferred to the backend/business-logic phase. The UI must not promise features that don't work. |
| 9 | The UX may present vehicle papers alongside Documents and card bills alongside other Bills, grouping records in the UI without changing schemas, storage or data ownership. |
| 10 | Show the joint holder in bank account details when stored. **Not a mandatory field.** |
| 11 | Security fixes run as a separate task from the redesign (see `discovery/security-findings.md`, status section). |
