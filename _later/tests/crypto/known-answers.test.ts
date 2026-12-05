/**
 * Known-answer tests: AES-256-GCM (McGrew–Viega GCM spec test cases 13–16, as used in NIST CAVP),
 * HKDF-SHA-256 (RFC 5869 A.1), Argon2id (reference implementation test.c vector; RFC 9106 §5.3
 * via Node's built-in argon2 because hash-wasm does not accept associated data).
 */
import * as nodeCrypto from "node:crypto";
import { open, seal } from "@/core/crypto/aead";
import { runArgon2id } from "@/core/crypto/argon2";
import { base64UrlEncode, utf8Encode } from "@/core/crypto/encoding";
import { deriveBytes, HKDF_INFO, hkdfSalt, importRootKey } from "@/core/crypto/hkdf";
import { deriveMasterRootKey, effectiveSalt, normaliseEmail } from "@/core/crypto/kdf";
import { enableWeakKdfForTests, newTestKdfParams } from "@/core/crypto/testing";
import { hex, toHex } from "./helpers";

const subtle = globalThis.crypto.subtle;

async function aesKey(raw: Uint8Array<ArrayBuffer>, usages: KeyUsage[]): Promise<CryptoKey> {
  return subtle.importKey("raw", raw, { name: "AES-GCM" }, false, usages);
}

const K15 = "feffe9928665731c6d6a8f9467308308feffe9928665731c6d6a8f9467308308";
const IV15 = "cafebabefacedbaddecaf888";
const P15 =
  "d9313225f88406e5a55909c5aff5269a86a7a9531534f7da2e4c303d8a318a72" +
  "1c3c0c95956809532fcf0e2449a6b525b16aedf5aa0de657ba637b391aafd255";
const C15 =
  "522dc1f099567d07f47f37a32a84427d643a8cdcbfe5c0c97598a2bd2555d1aa" +
  "8cb08e48590dbb3da7b08b1056828838c5f61e6393ba7a0abcc9f662898015ad";

const GCM_CASES = [
  { name: "TC13", k: "00".repeat(32), iv: "00".repeat(12), p: "", a: "", c: "", t: "530f8afbc74536b9a963b4f1c4cb738b" },
  {
    name: "TC14",
    k: "00".repeat(32),
    iv: "00".repeat(12),
    p: "00".repeat(16),
    a: "",
    c: "cea7403d4d606b6e074ec5d3baf39d18",
    t: "d0d1c8a799996bf0265b98b5d48ab919",
  },
  { name: "TC15", k: K15, iv: IV15, p: P15, a: "", c: C15, t: "b094dac5d93471bdec1a502270e3cc6c" },
  {
    name: "TC16",
    k: K15,
    iv: IV15,
    p: P15.slice(0, 120),
    a: "feedfacedeadbeeffeedfacedeadbeefabaddad2",
    c: C15.slice(0, 120),
    t: "76fc6ece0f4e1768cddf8853bb2d551b",
  },
];

describe("AES-256-GCM known answers", () => {
  it.each(GCM_CASES)("platform Web Crypto matches $name", async ({ k, iv, p, a, c, t }) => {
    const key = await aesKey(hex(k), ["encrypt", "decrypt"]);
    const params = { name: "AES-GCM", iv: hex(iv), additionalData: hex(a), tagLength: 128 };
    const out = new Uint8Array(await subtle.encrypt(params, key, hex(p)));
    expect(toHex(out)).toBe(c + t);
    const back = new Uint8Array(await subtle.decrypt(params, key, out));
    expect(toHex(back)).toBe(p);
  });

  const tc16 = GCM_CASES[3]!;

  it("open() decrypts the TC16 envelope", async () => {
    const key = await aesKey(hex(tc16.k), ["decrypt"]);
    const env = { v: 1, alg: "A256GCM", iv: base64UrlEncode(hex(tc16.iv)), ct: base64UrlEncode(hex(tc16.c + tc16.t)) };
    expect(toHex(await open(key, env, hex(tc16.a)))).toBe(tc16.p);
  });

  it("seal() produces the TC16 ciphertext when the CSPRNG is pinned to the TC16 IV", async () => {
    const key = await aesKey(hex(tc16.k), ["encrypt"]);
    const spy = jest.spyOn(globalThis.crypto, "getRandomValues").mockImplementation(<T extends ArrayBufferView | null>(arr: T): T => {
      (arr as unknown as Uint8Array).set(hex(tc16.iv));
      return arr;
    });
    try {
      const env = await seal(key, hex(tc16.p), hex(tc16.a));
      expect(env).toEqual({
        v: 1,
        alg: "A256GCM",
        iv: base64UrlEncode(hex(tc16.iv)),
        ct: base64UrlEncode(hex(tc16.c + tc16.t)),
      });
    } finally {
      spy.mockRestore();
    }
  });
});

describe("HKDF-SHA-256 known answers", () => {
  it("platform Web Crypto matches RFC 5869 A.1", async () => {
    const ikm = await subtle.importKey("raw", hex("0b".repeat(22)), "HKDF", false, ["deriveBits"]);
    const bits = await subtle.deriveBits(
      { name: "HKDF", hash: "SHA-256", salt: hex("000102030405060708090a0b0c"), info: hex("f0f1f2f3f4f5f6f7f8f9") },
      ikm,
      42 * 8,
    );
    expect(toHex(new Uint8Array(bits))).toBe(
      "3cb25f25faacd57a90434f64d0362f2a2d2d0a90cf1a5a4c5db02d56ecc4c5bf34007208d5b887185865",
    );
  });

  it("the fixed salt is SHA-256('pv/v1/hkdf-salt')", async () => {
    const expected = nodeCrypto.createHash("sha256").update("pv/v1/hkdf-salt").digest("hex");
    expect(toHex(await hkdfSalt())).toBe(expected);
  });

  it.each(Object.values(HKDF_INFO))("deriveBytes matches Node hkdfSync for info %s", async (info) => {
    const ikm = globalThis.crypto.getRandomValues(new Uint8Array(32));
    const ikmCopy = ikm.slice();
    const salt = nodeCrypto.createHash("sha256").update("pv/v1/hkdf-salt").digest();
    const expected = new Uint8Array(nodeCrypto.hkdfSync("sha256", ikmCopy, salt, info, 32));
    const root = await importRootKey(ikm);
    expect(ikm.every((b) => b === 0)).toBe(true); // raw IKM consumed and wiped
    expect(toHex(await deriveBytes(root, info, 32))).toBe(toHex(expected));
  });
});

type NodeArgon2 = (
  alg: "argon2id",
  p: {
    message: Uint8Array;
    nonce: Uint8Array;
    parallelism: number;
    tagLength: number;
    memory: number;
    passes: number;
    secret?: Uint8Array;
    associatedData?: Uint8Array;
  },
) => Buffer;
const nodeArgon2 = (nodeCrypto as unknown as { argon2Sync?: NodeArgon2 }).argon2Sync;
const withNodeArgon2 = nodeArgon2 ? it : it.skip;

describe("Argon2id known answers", () => {
  it("hash-wasm matches the reference test vector (v=19, t=2, m=65536, p=1, 'password'/'somesalt')", async () => {
    const out = await runArgon2id(utf8Encode("password"), utf8Encode("somesalt"), { m: 65536, t: 2, p: 1 });
    expect(toHex(out)).toBe("09316115d5cf24ed5a15a31a3ba326e5cf32edc24702987c02b6566f61913cf7");
  });

  withNodeArgon2("RFC 9106 §5.3 vector holds on the platform reference (secret + ad)", () => {
    const tag = nodeArgon2!("argon2id", {
      message: hex("01".repeat(32)),
      nonce: hex("02".repeat(16)),
      secret: hex("03".repeat(8)),
      associatedData: hex("04".repeat(12)),
      parallelism: 4,
      tagLength: 32,
      memory: 32,
      passes: 3,
    });
    expect(tag.toString("hex")).toBe("0d640df58d78766c08c037a34a8b53c9d01ef0452d75b65eb52520e96b01e659");
  });

  withNodeArgon2("hash-wasm agrees with Node's Argon2id on random inputs (p = 1..4)", async () => {
    for (const p of [1, 2, 4]) {
      const pw = globalThis.crypto.getRandomValues(new Uint8Array(24));
      const salt = globalThis.crypto.getRandomValues(new Uint8Array(32));
      const ours = await runArgon2id(pw, salt, { m: 256, t: 2, p });
      const ref = nodeArgon2!("argon2id", { message: pw, nonce: salt, parallelism: p, tagLength: 32, memory: 256, passes: 2 });
      expect(toHex(ours)).toBe(ref.toString("hex"));
    }
  });

  withNodeArgon2("deriveMasterRootKey = Argon2id(pw, SHA-256('pv/v1/salt|' + email + '|' + salt))", async () => {
    enableWeakKdfForTests();
    const kdf = newTestKdfParams();
    const email = "  Bob.Synthetic@Example.TEST ";
    const pw = utf8Encode("synthetic-pw");
    const saltBytes = Buffer.from(kdf.salt, "base64url");
    const eff = nodeCrypto
      .createHash("sha256")
      .update(Buffer.concat([Buffer.from("pv/v1/salt|bob.synthetic@example.test|", "utf8"), saltBytes]))
      .digest();
    expect(toHex(await effectiveSalt(kdf, email))).toBe(eff.toString("hex"));
    expect(normaliseEmail(email)).toBe("bob.synthetic@example.test");
    const ref = nodeArgon2!("argon2id", { message: pw, nonce: eff, parallelism: kdf.p, tagLength: 32, memory: kdf.m, passes: kdf.t });
    expect(toHex(await deriveMasterRootKey(pw, kdf, email))).toBe(ref.toString("hex"));
  });
});
