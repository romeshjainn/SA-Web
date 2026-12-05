import {
  base64UrlDecode,
  base64UrlEncode,
  concatBytes,
  constantTimeEqual,
  utf8Decode,
  utf8Encode,
  wipe,
} from "@/core/crypto/encoding";
import { randomBytes, randomId } from "@/core/crypto/random";
import { CryptoError } from "@/core/crypto/errors";

describe("base64url", () => {
  it("round-trips and matches Node's base64url for lengths 0..130", () => {
    for (let n = 0; n <= 130; n++) {
      const bytes = randomBytes(n);
      const enc = base64UrlEncode(bytes);
      expect(enc).toBe(Buffer.from(bytes).toString("base64url"));
      expect(enc).not.toMatch(/[=+/]/);
      expect(Array.from(base64UrlDecode(enc))).toEqual(Array.from(bytes));
    }
  });

  it.each([
    ["padding", "AAA="],
    ["standard alphabet +", "AB+C"],
    ["standard alphabet /", "AB/C"],
    ["impossible length", "AAAAA"],
    ["whitespace", "AA AA"],
    ["non-ascii", "AAé"],
    ["non-canonical trailing bits (1 byte)", "AB"],
    ["non-canonical trailing bits (2 bytes)", "AAB"],
  ])("rejects %s", (_label, input) => {
    expect(() => base64UrlDecode(input)).toThrow(CryptoError);
  });

  it("rejects non-strings", () => {
    expect(() => base64UrlDecode(42 as unknown as string)).toThrow(CryptoError);
  });

  it("accepts the empty string as zero bytes", () => {
    expect(base64UrlDecode("").length).toBe(0);
  });
});

describe("utf8", () => {
  it("round-trips and rejects invalid UTF-8", () => {
    expect(utf8Decode(utf8Encode("héllo ✓"))).toBe("héllo ✓");
    expect(() => utf8Decode(new Uint8Array([0xff, 0xfe]))).toThrow(CryptoError);
  });
});

describe("constantTimeEqual / wipe / concat", () => {
  it("compares bytes", () => {
    expect(constantTimeEqual(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2, 3]))).toBe(true);
    expect(constantTimeEqual(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2, 4]))).toBe(false);
    expect(constantTimeEqual(new Uint8Array([1, 2]), new Uint8Array([1, 2, 3]))).toBe(false);
    expect(constantTimeEqual(new Uint8Array([]), new Uint8Array([]))).toBe(true);
  });

  it("wipes buffers to zero", () => {
    const a = randomBytes(64);
    const b = randomBytes(8);
    wipe(a, b);
    expect(a.every((x) => x === 0) && b.every((x) => x === 0)).toBe(true);
  });

  it("concatenates", () => {
    expect(Array.from(concatBytes(new Uint8Array([1]), new Uint8Array([2, 3])))).toEqual([1, 2, 3]);
  });
});

describe("random", () => {
  it("returns the requested length, including > 65536 (chunked)", () => {
    expect(randomBytes(0).length).toBe(0);
    expect(randomBytes(32).length).toBe(32);
    const big = randomBytes(200_000);
    expect(big.length).toBe(200_000);
    expect(big.some((x) => x !== 0)).toBe(true);
  });

  it.each([-1, 1.5, Number.NaN, 2 ** 30])("rejects invalid length %p", (n) => {
    expect(() => randomBytes(n)).toThrow(CryptoError);
  });

  it("produces RFC 4122 v4 ids", () => {
    const ids = new Set(Array.from({ length: 1000 }, () => randomId()));
    expect(ids.size).toBe(1000);
    for (const id of ids) expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
});
