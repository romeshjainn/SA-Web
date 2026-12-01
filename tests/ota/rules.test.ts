import { describe, expect, it } from "vitest";
import {
  decideOtaBoot,
  emptyOtaState,
  isObsoleteCache,
  OTA_BLOCK_MS,
  otaBundleCache,
  otaStatus,
  parseOtaManifest,
  type OtaState,
} from "@/lib/pwa/sw-rules";

const HASH = "a".repeat(64);
const raw = {
  schema: 1,
  id: "abc1234-mx1",
  version: "0.1.0",
  commit: "abc1234",
  builtAt: "2026-12-01T10:00:00.000Z",
  channel: "production",
  minNativeApi: 1,
  assets: { "/_next/static/chunks/a.js": HASH },
};
const manifest = parseOtaManifest(raw)!;
const older = { id: "old1234-mx0", version: "0.1.0", commit: "old1234", builtAt: "2026-11-01T10:00:00.000Z" };
const state = (patch: Partial<OtaState> = {}): OtaState => ({ ...emptyOtaState("production", 1), confirmed: older, ...patch });

describe("parseOtaManifest", () => {
  it("accepts a well-formed manifest", () => {
    expect(manifest.id).toBe("abc1234-mx1");
  });

  it.each([
    ["unknown schema", { schema: 2 }],
    ["bad id", { id: "../x" }],
    ["bad date", { builtAt: "nope" }],
    ["bad native level", { minNativeApi: 0 }],
    ["no assets", { assets: {} }],
    ["foreign asset url", { assets: { "https://evil.example/a.js": HASH } }],
    ["path traversal", { assets: { "/_next/static/../../x.js": HASH } }],
    ["non-static path", { assets: { "/api/x.js": HASH } }],
    ["short hash", { assets: { "/_next/static/a.js": "abc" } }],
  ])("rejects %s", (_name, patch) => {
    expect(parseOtaManifest({ ...raw, ...patch })).toBeNull();
  });

  it("rejects non-objects", () => {
    for (const value of [null, "x", 1, []]) expect(parseOtaManifest(value)).toBeNull();
  });
});

describe("decideOtaBoot", () => {
  it("never gates before a build was confirmed or for the confirmed build", () => {
    expect(decideOtaBoot(state({ confirmed: null }), "new", 9, 0).serve).toBe("network");
    expect(decideOtaBoot(state(), older.id, 9, 0).serve).toBe("network");
  });

  it("rolls back after two unconfirmed boots and blocks the build for a day", () => {
    let current = state();
    for (let boot = 0; boot < 2; boot += 1) {
      const decision = decideOtaBoot(current, "new", 1, 0);
      expect(decision.serve).toBe("network");
      current = decision.state;
    }
    const rolledBack = decideOtaBoot(current, "new", 1, 1000);
    expect(rolledBack.serve).toBe("confirmed");
    expect(rolledBack.state.blocked).toEqual({ new: 1000 });
    expect(decideOtaBoot(rolledBack.state, "new", 1, 1000 + OTA_BLOCK_MS - 1).serve).toBe("confirmed");
    expect(decideOtaBoot(rolledBack.state, "new", 1, 1000 + OTA_BLOCK_MS).serve).toBe("network");
    expect(decideOtaBoot(rolledBack.state, "newer", 1, 1000).serve).toBe("network");
  });

  it("keeps the confirmed build when the update needs a newer APK", () => {
    const decision = decideOtaBoot(state(), "new", 2, 0);
    expect(decision.serve).toBe("confirmed");
    expect(decision.state.attempt).toBeNull();
    expect(decideOtaBoot(state({ nativeApi: 2 }), "new", 2, 0).serve).toBe("network");
  });
});

describe("otaStatus", () => {
  const { id } = manifest;
  it("describes every lifecycle step", () => {
    expect(otaStatus(state(), manifest, older.id, 0)).toBe("available");
    expect(otaStatus(state({ staged: manifest }), manifest, older.id, 0)).toBe("ready");
    expect(otaStatus(state(), manifest, id, 0)).toBe("installing");
    expect(otaStatus(state({ confirmed: manifest }), manifest, id, 0)).toBe("current");
    expect(otaStatus(state({ confirmed: manifest }), manifest, older.id, 0)).toBe("ready");
    expect(otaStatus(state({ blocked: { [id]: 0 } }), manifest, older.id, 1)).toBe("rolled-back");
    expect(otaStatus(state(), { ...manifest, minNativeApi: 2 }, older.id, 0)).toBe("incompatible");
  });
});

describe("cache names", () => {
  it("keeps update bundles across service worker versions", () => {
    expect(isObsoleteCache(otaBundleCache("x"))).toBe(false);
    expect(isObsoleteCache("vault-shell-v0")).toBe(true);
  });
});
