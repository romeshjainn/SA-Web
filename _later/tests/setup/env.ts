// Jest env bootstrap. Tests always use an in-memory PGlite database (synthetic data only).
process.env.PV_DB_DRIVER = process.env.PV_DB_DRIVER ?? "pglite-memory";
