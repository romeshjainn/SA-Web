import { readFileSync } from "node:fs";
import { join } from "node:path";

type BuildEnv = Record<string, string | undefined>;

const SHA_RE = /^[0-9a-f]{7,40}$/i;

function readJson<T>(file: string): T {
  return JSON.parse(readFileSync(join(process.cwd(), file), "utf8")) as T;
}

export function channelFor(env: BuildEnv): string {
  if (!env.VERCEL) return "local";
  return env.VERCEL_ENV === "production" ? "production" : "preview";
}

export function stampBuild(env: BuildEnv = process.env) {
  const builtAt = (env.VAULT_BUILD_STAMP ??= new Date().toISOString());
  const sha = env.VERCEL_GIT_COMMIT_SHA ?? "";
  const commit = SHA_RE.test(sha) ? sha.slice(0, 7).toLowerCase() : "";
  return {
    VAULT_BUILD_ID: `${commit || "local"}-${Date.parse(builtAt).toString(36)}`,
    VAULT_BUILT_AT: builtAt,
    VAULT_VERSION: readJson<{ version: string }>("package.json").version,
    VAULT_COMMIT: commit,
    VAULT_CHANNEL: channelFor(env),
    VAULT_MIN_NATIVE_API: String(readJson<{ minNativeApi: number }>("ota.config.json").minNativeApi),
  };
}
