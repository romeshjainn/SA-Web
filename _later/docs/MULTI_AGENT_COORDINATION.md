# Multi-Agent Coordination Rules

> **Lean mode (owner directive, 2026-11-26):** agents do not write or run tests (Jest, Playwright, axe, screenshots) and do not run independent reviews. The owner tests and reviews later. The only automated check is `npx tsc --noEmit` before each checkpoint commit.

Covers spec §37 (autonomous execution), §38 (model/resource strategy), §39 (git).

## Roles

| Role | Responsibility | Reasoning level |
|---|---|---|
| **Lead** (main session) | Reads phase, decomposes streams, assigns ownership, integrates, runs gates, updates progress files, commits checkpoints | High |
| **Builder** agent | Implements one stream inside its owned paths | Medium (High for crypto/security/data integrity) |
| **Docs** agent | Module READMEs, ADR drafts, user/ops docs | Low–medium |

Use the strongest reasoning for: architecture, cryptography, security, data integrity, recovery, difficult debugging, independent audits. Use bounded agents for routine implementation, docs, tests, UI, repetitive work. Do not spend maximum reasoning on trivial tasks. Do not redo completed work because the session/model changed.

## Decomposition rules

1. Each phase file lists **work streams**. A stream is parallelizable only if its owned paths are disjoint from every other concurrent stream.
2. Shared/core files (`core/**`, design-system tokens, DB schema/migrations, `package.json`, lockfile, config, routing registry) are **lead-owned**. Builders request changes via the lead or via a small "interface PR" merged first.
3. Define interfaces (TypeScript types/contracts) **before** parallel work starts. Commit them as a stream-0 "contracts" commit.
4. Never let two agents edit the same file. If unavoidable, serialize them.
5. Database migrations: one migration per stream, timestamp-prefixed, owned by the stream; the lead resolves ordering at integration.

## Worktrees

```bash
git worktree add ../pv-wt-<phase>-<stream> -b agent/<phase>-<stream> phase/<NN>-<name>
```

- One worktree per concurrent stream. Branch from the current phase branch.
- Agents work only inside their worktree and owned paths.
- Record each worktree in `REMOTE_PROGRESS/STATUS.md` (`open_worktrees`) at creation; remove it at merge (`git worktree remove`).
- Run `npm install`/lockfile changes only in the lead worktree; builders rebase afterwards.

## Agent brief (required content for every delegation)

```
Phase / stream:
Skills to load first (tags from SKILLS.md §4/§8):
Goal (one paragraph):
Owned paths (may edit):
Read-only paths:
Contracts/interfaces to honour:
Requirement IDs covered:
Acceptance criteria:
Security/design/responsive rules that apply:
Do NOT: edit outside owned paths, touch lockfile/schema/core, commit secrets, use real data
Deliverables: code in owned paths, `npx tsc --noEmit` clean for those paths, short report (what changed, risks)
```

## Integration protocol

1. Agent finishes; reports what changed.
2. Lead reviews the diff (not just the report). Reports are claims, not evidence.
3. Integrate; resolve conflicts; run `npx tsc --noEmit`.
5. Remove worktree/branch. Log in `PHASE_LOG.md`.
6. Never claim agent work or verification that did not occur.

## Conflict and failure handling

- Merge conflict: the lead resolves; if semantic, re-brief the owning agent.
- Agent exceeds ownership: revert the out-of-scope changes, re-brief.
- Agent fails twice on the same task: lead takes over or splits the task smaller.

## Merge order within a phase

contracts → core/shared → data/schema → features → UI → docs.

## Parallel-safe stream examples

- Phase 02: tokens/themes, primitives, navigation shell, PWA manifest/icons (disjoint dirs).
- Phase 07: card-OCR, document-scanner, QR scanner (separate feature dirs; shared camera util is lead-owned and built first).
- Phases 08 and 10 concurrently after 06; 12 concurrently with 13.
