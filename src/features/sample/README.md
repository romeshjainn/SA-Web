# features/sample

Minimal reference module proving the feature-module contract (Phase 01 acceptance criterion):
importing `@/features/sample` registers it with the app-wide registry, with no core edits.

## Public API
- `sampleModule` (`./module`) — the `ModuleDefinition` (no side effects; register into any registry).
- `@/features/sample` — side-effect import that calls `registerModule(sampleModule)`.

## Contributes
- Route `/sample` ("Sample").
- Quick action `sample.hello` ("Say hello" → `/sample`).
- Search provider: one static result "Hello" for queries that are a prefix of "hello".

## Data / security notes
Static metadata only; no records, no vault data. No page is mounted at `/sample` yet (app shell is Phase 02).
