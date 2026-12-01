import type { OtaBuild } from "@/lib/pwa/sw-rules";

export const runningBuild: OtaBuild | null =
  process.env.VAULT_BUILD_ID && process.env.VAULT_BUILT_AT
    ? {
        id: process.env.VAULT_BUILD_ID,
        version: process.env.VAULT_VERSION ?? "",
        commit: process.env.VAULT_COMMIT ?? "",
        builtAt: process.env.VAULT_BUILT_AT,
      }
    : null;

export const runningChannel = process.env.VAULT_CHANNEL ?? "local";
