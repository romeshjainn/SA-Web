# Phase Gates

Covers spec §36. Gates ensure quality; they must not create artificial blockers.

## A phase is COMPLETE only when

> **Lean mode (owner directive, 2026-11-26):** agents do not write or run tests (Jest, Playwright, axe, screenshots) and do not run independent reviews. The owner tests and reviews later. The only automated check is `npx tsc --noEmit` before each checkpoint commit.

1. **Implemented** — every requirement in the phase file is implemented as real, working functionality (or explicitly deferred with an ADR).
2. **Typechecks** — `npx tsc --noEmit` passes.
3. **Documented** — module READMEs, ADRs, security notes, limitations updated.
4. **Checkpointed** — progress files updated, work committed.
5. **Traceable** — `docs/REQUIREMENTS_TRACEABILITY.md` rows for this phase point at the implementing files.

Statuses: `COMPLETE` or `COMPLETE_WITH_LIMITATIONS` (limitations documented and scheduled for revisit).

## Environmental-limitation policy

- Do not demand evidence that is impossible to obtain in the current environment when reasonable alternative evidence exists.
- Do not make physical device availability a prerequisite for web development. Do not launch Android emulators or install Android tooling.
- Do not block the whole project on an unavailable tool, device, or integration.
- Document the limitation, use alternative validation (e.g. Playwright device emulation and viewport tests, browser benchmarks, CPU throttling), continue, and revisit in Phase 20.
- Clearly distinguish **measured** from **simulated** results. Never invent mobile hardware benchmarks.

## What IS a genuine blocker

- A real security flaw whose fix requires a decision the agent cannot reasonably make (e.g. irreversible data-loss risk).
- Missing credentials/secrets the user must supply (Supabase project URL/keys) **and** no local alternative (use the Supabase local stack or a documented mock-free dev setup first; only block if impossible).
- Instructions that contradict each other in a way that cannot be reconciled by an ADR.

For a genuine blocker: record it in STATUS.md, complete everything not dependent on it, and clearly report what is needed.

## Security gate additions

Phases touching crypto, auth, storage, sharing, backup, recovery, RLS also record a threat-model delta and residual risks. (Independent review deferred to the owner.)

## Gate checklist (copy into PHASE_LOG entry)

```
[ ] All phase requirements implemented
[ ] npx tsc --noEmit passes
[ ] Docs/ADRs updated
[ ] Traceability updated
[ ] Progress files updated; checkpoint committed
[ ] Limitations/risks documented honestly (state: not tested, not reviewed)
```
