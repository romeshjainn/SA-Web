import { describe, expect, it } from "vitest";
import { encryptJson } from "@/lib/crypto/aead";
import { decryptJson } from "@/lib/crypto/aead";
import {
  buildShareUrl,
  generateShareKey,
  generateShareToken,
  hashShareToken,
  importShareKey,
  isShareToken,
  parseShareFragment,
} from "@/lib/sharing/token";
import { TOKEN } from "./fixtures";

describe("share tokens", () => {
  it("generates unique 32-byte base64url tokens", () => {
    const tokens = new Set(Array.from({ length: 200 }, generateShareToken));
    expect(tokens.size).toBe(200);
    for (const token of tokens) {
      expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
      expect(isShareToken(token)).toBe(true);
    }
  });

  it("rejects malformed tokens", () => {
    expect(isShareToken("short")).toBe(false);
    expect(isShareToken(`${TOKEN}A`)).toBe(false);
    expect(isShareToken(TOKEN.replace("A", "+"))).toBe(false);
    expect(isShareToken(`${TOKEN.slice(0, 42)}B`)).toBe(false);
    expect(isShareToken(123)).toBe(false);
  });

  it("hashes tokens to stable lowercase SHA-256 hex", async () => {
    const first = await hashShareToken(TOKEN);
    expect(first).toMatch(/^[0-9a-f]{64}$/);
    expect(await hashShareToken(TOKEN)).toBe(first);
    expect(await hashShareToken(generateShareToken())).not.toBe(first);
    await expect(hashShareToken("nope")).rejects.toThrow();
  });
});

describe("share keys", () => {
  it("round-trips the fragment key", async () => {
    const shareKey = await generateShareKey();
    expect(shareKey.encoded).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(shareKey.key.extractable).toBe(false);
    const env = await encryptJson(shareKey.key, { hello: "world" }, "aad");
    const imported = await importShareKey(shareKey.encoded);
    expect(await decryptJson(imported, env, "aad")).toEqual({ hello: "world" });
  });

  it("rejects keys with the wrong length or encoding", async () => {
    await expect(importShareKey("abc")).rejects.toMatchObject({ code: "invalid_key_material" });
    await expect(importShareKey("!!!!")).rejects.toMatchObject({ code: "invalid_key_material" });
  });

  it("builds a link with the key only in the fragment", () => {
    const url = buildShareUrl("https://vault.example.com/some/path?x=1", TOKEN, "K".repeat(42) + "A");
    expect(url).toBe(`https://vault.example.com/s/${TOKEN}#k=${"K".repeat(42)}A`);
    const parsed = new URL(url);
    expect(parsed.pathname).toBe(`/s/${TOKEN}`);
    expect(parsed.search).toBe("");
    expect(parseShareFragment(parsed.hash)).toBe(`${"K".repeat(42)}A`);
  });

  it("parses only well-formed fragments", () => {
    expect(parseShareFragment("")).toBeNull();
    expect(parseShareFragment("#k=")).toBeNull();
    expect(parseShareFragment("#k=short")).toBeNull();
    expect(parseShareFragment(`#x=1&k=${"a".repeat(43)}`)).toBe("a".repeat(43));
  });
});
