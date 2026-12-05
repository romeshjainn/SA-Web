# <Module name> (`src/features/<module-id>`)

## Purpose
One or two sentences: what the module does for the user and what it deliberately does not do.

## Public API
Everything exported from `index.ts` (types, hooks, services, components). Anything not listed is private.

| Export | Kind | Description |
|---|---|---|
| `...` | type / function / component | ... |

## Data shape
Record type(s) owned (`recordTypes` in the registration).

| Field | Stored as | Notes |
|---|---|---|
| `...` | **Encrypted** (inside the AES-GCM envelope) | secrets, names, notes, amounts, anything user-identifying |
| `...` | Plaintext metadata | only what the server needs: id, owner, type, version, timestamps |

State why each plaintext field cannot be encrypted. Money uses decimal arithmetic, never floats.

## Registration
`registerModule` fields this module uses (omit unused ones).

- `id` / `name`:
- `recordTypes`:
- `routes`:
- `searchProvider`:
- `quickActions`:
- `reminderSources`:
- `relationTypes`:
- `dashboardWidgets` (opt-in unless `defaultEnabled`):

## Security notes
- What sensitive data the module handles and where it lives in memory.
- Logging: confirm no secret reaches the logger or an error message.
- Clipboard, export, share or reveal behaviour and its auto-clear/confirmation rules.
- Authorisation: how server access relies on RLS (`db.withUser`).

## UI states covered
Tick each state from `src/core/state/ui-state.ts` that the module renders, and note any not applicable.

- [ ] loading  - [ ] empty  - [ ] error  - [ ] success  - [ ] saving / saved
- [ ] offline  - [ ] pending_sync / sync_failed  - [ ] partial_failure  - [ ] conflict
- [ ] validation_error  - [ ] unauthorized / session_expired

## Tests
Paths and what each proves (unit, component, route handler, E2E, a11y). Include the canary-string test for secrets where relevant.

## Requirement IDs
Spec sections and addenda covered (e.g. S10, A03), matching `docs/REQUIREMENTS_TRACEABILITY.md`.
