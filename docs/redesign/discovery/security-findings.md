# Security findings outside the redesign scope

## Status (2026-12-04, separate security task, approved at G1)
- **SF-1 done (except the final purge):**
  - The prefill was removed from source (`login-form.tsx` is identical to its pre-WIP version), and the WIP commit was amended to `295857d`.
  - `redesign/romos` was rebased.
  - The value appears in **0** commits on any branch and **0** tracked files. The backup was regenerated (`wip-changes.patch`, 0 matches).
  - Auth tests pass (8 files, 107 tests); typecheck and lint pass.
  - **Remaining (owner action):**
    1. Purge the now-unreachable old commit objects (`206ad1b`), which are still kept by the reflog. The tool permission system blocked the orchestrator from running this.
    2. Delete the `.next` dev cache (9 compiled files contain the value; it is regenerated automatically).
    3. Rotate the password if it was real.
- **SF-2 done:** harness pages return 404 outside development (`fb1b4fe`). Their components were kept as `harness.tsx`.
  Residual: the harness code may still be compiled into production build chunks, even though no route serves it.
- **SF-3 open:** covered by R-PRIV copy rules; behaviour change decided in P2/P5.

These findings were made during discovery. Originally **nothing here had been changed**. Each item needs the owner's explicit approval
before any action, because it touches authentication files or git history.

## SF-1 — Hard-coded development sign-in password (HIGH)
- **Where:** `components/auth/login-form.tsx:36`, constant `DEV_PREFILL_PASSWORD`. It pre-fills the sign-in field when
  `NODE_ENV === "development"`. It was introduced in the owner's WIP, now commit `206ad1b`. The value is **not** reproduced in any document.
- **Exposure:**
  - Local only. `206ad1b` is on `feat/document-cards-and-previews` and `redesign/romos`, and no remote branch contains it (checked against `origin`).
  - Also present in the off-repo backup patch `D:\VS Learn\romos-baseline-backup-2026-12-04\tracked-changes.patch` (3 matching lines).
  - The orchestrator's tool output showed the line once during verification. No agent prompt or file contains it.
  - The client bundle only receives it in development builds, because of the `NODE_ENV` check. It is still in source and git history.
- **Owner action:** if it is (or was) a real account or master password, rotate it.

### Remediation plan (awaiting approval; nothing done)
1. **Source fix.** Two options:
   - **A (recommended): remove the prefill.** Restore `useState("")` and the reset to `""`, and rely on the browser's password manager in development. Smallest change, no secret anywhere.
   - **B: dev-only env value.** Read `process.env.NEXT_PUBLIC_DEV_LOGIN_PREFILL` inside the `NODE_ENV === "development"` branch, and set it only in a gitignored `.env.development.local` (`.env*` is already ignored).
     Caveat: `NEXT_PUBLIC_*` values are inlined at build time. Verify by inspecting a production build output that the value is absent, and never set the variable in `.env.local`/CI.
2. **History fix (rewrites local commits; needs explicit approval):**
   1. `git switch feat/document-cards-and-previews`, apply the source fix, then `git commit --amend` (so `206ad1b` is replaced; the commit is HEAD of that branch and unpushed).
   2. `git rebase --onto feat/document-cards-and-previews 206ad1b redesign/romos` moves the redesign docs commit onto the cleaned commit.
   3. Verify with `git log --all -S DEV_PREFILL_PASSWORD` (should show nothing reachable from branches).
   4. Optional, irreversible: `git reflog expire --expire=now --all && git gc --prune=now` removes the unreachable old objects. This also removes the reflog safety net, so it needs separate approval.
3. **Backup fix:** regenerate the off-repo backup patch after step 2, or delete the backup folder if the owner no longer needs it.
4. **Before any push:** run step 3 of the history fix again, plus a secret scan of the branch diff against `main`.
5. **Test:** `tests/` has no reference to the constant (searched by identifier). Run the auth tests after the source fix.

## SF-2 — Test harness pages in the public share segment (MEDIUM)
- **Where:** `app/s/zz-cc-harness/page.tsx`, `app/s/zz-docs-harness/page.tsx` (owner WIP, commit `206ad1b`).
- **What:** client pages that render `CreditCardsView` and the documents views with a fake engine and fictional sample data. They import test code
  (`tests/store/fake-engine`). No production guard was found (`NODE_ENV`/`notFound`), and they live under the public `/s/*` share segment.
- **Risk:** test code ships in the production bundle, and the internal UI is publicly reachable (fictional data only; no real data path found).
- **Options (owner decides):** delete them; or return `notFound()` outside development; or move them to a dev-only route group. Not changed.

## SF-3 — Clipboard clearing may not happen (MEDIUM, verify on device)
`lib/use-copy.ts:48,60-69,110` skips clearing when the page was hidden and clipboard-read permission is missing, but the toast always promises
clearing. The UI copy is covered by R-PRIV §3.5. Whether the clearing behaviour itself changes is an owner decision (frontend utility, not encryption).
