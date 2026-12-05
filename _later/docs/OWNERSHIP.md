# Path Ownership (Phase 01, real paths; decided in ADR-0002)

Paths below are the actual repository layout. Layout rationale: `docs/ARCHITECTURE.md` and `docs/decisions/ADR-0002-structure-data-backend.md`.

| Area | Path | Owner | Notes |
|---|---|---|---|
| App shell / routing | `src/app/**` | Lead | Next.js App Router (single project) |
| Request proxy (CSP nonce, headers) | `src/proxy.ts`, `src/core/security/headers.ts` | Lead + Security reviewer | Next 16 `proxy`, not `middleware.ts` |
| Core infrastructure | `src/core/{logging,errors,validation,config,module-registry,search,reminders,state}/**` | Lead | Contracts in each `types.ts`; changes to them go through an interface-change request |
| Crypto & security | `src/core/crypto/**`, `src/core/security/**` | Lead + Security reviewer | Strongest reasoning |
| Auth | `src/core/auth/**` | Lead | Separate from vault crypto |
| Sync / storage | `src/core/sync/**`, `src/core/storage/**` | Lead | |
| Server-only data layer | `src/core/data/server/**` | Lead | `import 'server-only'`; PGlite and `pg` adapters, `migrate.ts`, `getDb` |
| DB schema & policies | `supabase/migrations/**` | Lead owns file ordering and numbering; stream builders write their own `NNNN_*.sql` | One migration per stream |
| Design system | `src/design-system/**` | Design stream | Tokens, themes, primitives |
| Shared UI | `src/shared/ui/**` | Design stream | Composite components |
| Feature modules | `src/features/<module>/**` | One builder per module | No cross-feature deep imports; public `index.ts` + README |
| API route handlers | `src/app/api/**` | Lead / module builder for own module | |
| PWA | `src/pwa/**`, `public/**` | Lead | |
| Jest tests | `tests/**`, `src/**/*.test.ts(x)` | Stream owner | `tests/setup/**` is Lead-owned |
| Jest/TS/Next/package config | `package.json`, `package-lock.json`, `next.config.ts`, `tsconfig.json`, `jest.config.ts`, `eslint.config.mjs` | **Lead only** | Builders list needs under "Requests for Lead" |
| E2E tests | `e2e/**`, `playwright.config.ts` | Test agent | |
| Scripts / CI | `scripts/**`, `.github/workflows/**` | Test agent / Lead | `scripts/validate-kit.sh` is kit-owned |
| Docs | `docs/**`, `docs/templates/**` | Docs agent (Lead for decisions/ADRs) | |
| Progress files | `PROGRESS.md`, `REMOTE_PROGRESS/**`, `ROADMAP.md` | **Lead only** | |

## Agent model (ADR-0002)

The working tree is OneDrive-synced, so per-agent worktrees (each needing its own `node_modules`) are avoided. Parallel agents work in the **main tree on disjoint owned paths**. Only the Lead edits `package.json`, the lockfile, root configs, migration ordering and progress files, and **only the Lead commits**. Worktrees are used only when two streams must touch the same files.

## Rules

- Feature modules: `src/features/<name>` expose a public `index.ts`; everything else is private. Use `docs/templates/MODULE_README.md` for each module README.
- Features talk through core services, the relationships service, or the event bus, never direct imports of another feature's internals.
- Lead-owned files are changed by builders only through a requested "interface change".
- An agent never edits a path owned by another running stream; it reports the need to the Lead.
