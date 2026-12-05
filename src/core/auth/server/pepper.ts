import "server-only";
import { createHmac, randomBytes } from "node:crypto";
import { getServerConfig } from "@/core/config/server";
import { decodeServerPepper, MIN_SERVER_PEPPER_BYTES } from "@/core/config/schema";
import type { Db } from "@/core/data/server";
import { AppError } from "@/core/errors";
import { logger } from "@/core/logging";
import { asBuffer } from "./bytes";

/**
 * Server pepper (AUTH_DESIGN §5): keys the fake pre-login salts and the rate-limit bucket keys.
 * It is never a vault key and never leaves the server.
 *
 * - `PV_SERVER_PEPPER` (base64 ≥ 32 bytes) wins when set.
 * - Otherwise, outside production (or with PGlite, which production only allows for E2E via
 *   PV_ALLOW_PGLITE_IN_PROD=1), a random pepper is generated once and kept in `app_secrets`
 *   through the privileged connection (PGlite superuser).
 * - Production with the pg driver and no pepper: every auth request fails closed (500).
 */
const log = logger.child({ module: "auth.pepper" });
const SECRET_NAME = "server_pepper";
const devCache = new WeakMap<Db, Promise<Buffer>>();

async function loadDevPepper(db: Db): Promise<Buffer> {
  // Insert-if-absent then read: safe if two requests race on first use.
  await db.privileged.query(
    "insert into public.app_secrets (name, value) values ($1, $2) on conflict (name) do nothing",
    [SECRET_NAME, randomBytes(32)],
  );
  const { rows } = await db.privileged.query<{ value: Uint8Array }>(
    "select value from public.app_secrets where name = $1",
    [SECRET_NAME],
  );
  const row = rows[0];
  if (!row) throw new Error("dev pepper missing after insert");
  return asBuffer(row.value);
}

export async function getPepper(db: Db): Promise<Buffer> {
  const config = getServerConfig();
  if (config.serverPepper !== undefined) {
    const bytes = decodeServerPepper(config.serverPepper);
    if (!bytes || bytes.length < MIN_SERVER_PEPPER_BYTES) throw new AppError("internal");
    return Buffer.from(bytes);
  }
  if (config.nodeEnv === "production" && config.db.driver === "pg") {
    log.error("auth.pepper_missing", {});
    throw new AppError("internal");
  }
  let pending = devCache.get(db);
  if (!pending) {
    pending = loadDevPepper(db);
    devCache.set(db, pending);
    pending.catch(() => devCache.delete(db));
  }
  return pending;
}

/** HMAC-SHA-256(pepper, label) — label is domain-separated by the caller ("purpose|…"). */
export function pepperHmac(pepper: Buffer, label: string): Buffer {
  return createHmac("sha256", pepper).update(label, "utf8").digest();
}
