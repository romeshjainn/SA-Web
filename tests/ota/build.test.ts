import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { securityHeaderRules } from "@/lib/security/headers";
import { channelFor, stampBuild } from "@/lib/ota/stamp";
import pkg from "@/package.json";

vi.mock("server-only", () => ({}));

describe("stampBuild", () => {
  it("uses one timestamp per build and the deployed commit", () => {
    const env = { VERCEL: "1", VERCEL_ENV: "production", VERCEL_GIT_COMMIT_SHA: "0123456789abcdef0123456789abcdef01234567" };
    const build = stampBuild(env);
    expect(stampBuild(env)).toEqual(build);
    expect(build).toMatchObject({ VAULT_COMMIT: "0123456", VAULT_CHANNEL: "production", VAULT_VERSION: pkg.version });
    expect(build.VAULT_BUILD_ID).toBe(`0123456-${Date.parse(build.VAULT_BUILT_AT).toString(36)}`);
  });

  it("separates channels and ignores malformed commits", () => {
    expect(channelFor({})).toBe("local");
    expect(channelFor({ VERCEL: "1", VERCEL_ENV: "preview" })).toBe("preview");
    expect(stampBuild({ VERCEL_GIT_COMMIT_SHA: "x;rm" }).VAULT_BUILD_ID).toMatch(/^local-[a-z0-9]+$/);
  });

  it("adds build headers only when a build is stamped", () => {
    const all = (rules: ReturnType<typeof securityHeaderRules>) => rules.find((rule) => rule.source === "/:path*")!.headers.map((entry) => entry.key);
    expect(all(securityHeaderRules())).not.toContain("X-Vault-Build");
    expect(all(securityHeaderRules({ build: stampBuild({}) }))).toEqual(expect.arrayContaining(["X-Vault-Build", "X-Vault-Min-Native"]));
  });
});

describe("hashStaticAssets", () => {
  it("hashes shipped code, skipping build manifests and oversized files", async () => {
    const { hashStaticAssets } = await import("@/lib/ota/build-manifest");
    const dir = mkdtempSync(join(tmpdir(), "vault-ota-"));
    for (const name of ["chunks", "media", "build1"]) mkdirSync(join(dir, name));
    writeFileSync(join(dir, "chunks", "a.js"), "a");
    writeFileSync(join(dir, "chunks", "big.js"), "x".repeat(2 * 1024 * 1024 + 1));
    writeFileSync(join(dir, "media", "model.wasm"), "w");
    writeFileSync(join(dir, "build1", "_buildManifest.js"), "m");
    expect(hashStaticAssets(dir)).toEqual({ "/_next/static/chunks/a.js": createHash("sha256").update("a").digest("hex") });
  });
});
