# core/config

Server environment validation with zod.

## Public API
- `@/core/config/server` (`import "server-only"`): `getServerConfig()` — validated, frozen, cached per process.
- `@/core/config` (pure, testable): `parseServerConfig(env)`, `serverEnvSchema`, `ConfigError`
  (`problems: string[]`), `DB_DRIVERS`, `DEFAULT_PGLITE_DIR`.

## Variables
| Variable | Rule |
|---|---|
| `NODE_ENV` | `development` (default) \| `test` \| `production` |
| `PV_DB_DRIVER` | `pglite` (default outside production) \| `pglite-memory` \| `pg`; must be `pg` in production unless `PV_ALLOW_PGLITE_IN_PROD=1` |
| `DATABASE_URL` | required iff driver is `pg`; `postgres://` or `postgresql://` URL |
| `PV_PGLITE_DIR` | default `.data/pglite` (driver `pglite`) |
| `PV_LOG_LEVEL` | `debug` \| `info` (default) \| `warn` \| `error` |
| `PV_APP_ORIGIN` | optional absolute http(s) URL, normalised to its origin |
| `PV_ALLOW_PGLITE_IN_PROD` | `0` \| `1` |

Empty strings are treated as unset.

## Data shape
`ServerConfig = { nodeEnv, db: { driver: "pglite", dataDir } | { driver: "pglite-memory" } | { driver: "pg", databaseUrl }, logLevel, appOrigin? }`

## Security notes
Error messages name the variable and rule only, never the value (a `DATABASE_URL` contains a password).
Never log `ServerConfig.db.databaseUrl`: its key name is not on the logger's redaction list.
