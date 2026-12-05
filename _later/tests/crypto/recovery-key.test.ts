import { CryptoError } from "@/core/crypto/errors";
import { randomBytes } from "@/core/crypto/random";
import { encodeRecoveryKey, parseRecoveryKey, RECOVERY_KEY_ALPHABET } from "@/core/crypto/recovery-key";
import { caught, toHex } from "./helpers";

const FORMAT = /^([0-9A-HJKMNP-TV-Z]{4}-){12}[0-9A-HJKMNP-TV-Z]{4}$/;

describe("recovery key encoding", () => {
  it("uses the Crockford alphabet", () => {
    expect(RECOVERY_KEY_ALPHABET).toBe("0123456789ABCDEFGHJKMNPQRSTVWXYZ");
  });

  it("encodes 32 bytes as 52 symbols in 13 groups of 4 and round-trips", async () => {
    for (let i = 0; i < 200; i++) {
      const rk = randomBytes(32);
      const display = await encodeRecoveryKey(rk);
      expect(display).toMatch(FORMAT);
      expect(display.replace(/-/g, "").length).toBe(52);
      expect(toHex(await parseRecoveryKey(display))).toBe(toHex(rk));
    }
  });

  it("encodes the all-zero key deterministically (first 51 symbols zero)", async () => {
    const display = await encodeRecoveryKey(new Uint8Array(32));
    expect(display.replace(/-/g, "").slice(0, 51)).toBe("0".repeat(51));
  });

  it("tolerates case, spaces, dashes and O/I/L look-alikes", async () => {
    const rk = randomBytes(32);
    const display = await encodeRecoveryKey(rk);
    const variants = [
      display.toLowerCase(),
      display.replace(/-/g, ""),
      display.replace(/-/g, " "),
      `  ${display.replace(/-/g, "  -  ")}\n`,
      display.replace(/0/g, "O").replace(/1/g, "I"),
      display.replace(/1/g, "l").toLowerCase(),
    ];
    for (const v of variants) expect(toHex(await parseRecoveryKey(v))).toBe(toHex(rk));
  });

  it.each([
    ["too short", "0000-0000"],
    ["empty", ""],
    ["invalid symbol U", "U".repeat(52)],
    ["invalid symbol *", "*".repeat(52)],
    ["53 symbols", "0".repeat(53)],
  ])("rejects %s", async (_label, input) => {
    const err = await caught(() => parseRecoveryKey(input));
    expect((err as CryptoError).code).toBe("invalid_recovery_key");
  });

  it("rejects non-zero padding bits in the final symbol", async () => {
    const display = (await encodeRecoveryKey(randomBytes(32))).replace(/-/g, "");
    const last = RECOVERY_KEY_ALPHABET.indexOf(display.at(-1)!);
    const tampered = display.slice(0, -1) + RECOVERY_KEY_ALPHABET[last ^ 0b00001]!;
    // Changing the last bit of the final symbol either flips a checksum bit or is detected.
    expect(await caught(() => parseRecoveryKey(tampered))).toBeInstanceOf(CryptoError);
  });

  it("detects most single-symbol typos via the 4-bit checksum (expected ≈ 15/16)", async () => {
    const display = (await encodeRecoveryKey(randomBytes(32))).replace(/-/g, "");
    let detected = 0;
    let total = 0;
    for (let i = 0; i < 52; i++) {
      for (const sym of RECOVERY_KEY_ALPHABET) {
        if (sym === display[i]) continue;
        total++;
        try {
          await parseRecoveryKey(display.slice(0, i) + sym + display.slice(i + 1));
        } catch {
          detected++;
        }
      }
    }
    expect(detected / total).toBeGreaterThan(0.85);
  });

  it("refuses keys that are not exactly 32 bytes", async () => {
    const err = await caught(() => encodeRecoveryKey(randomBytes(31)));
    expect((err as CryptoError).code).toBe("invalid_input");
  });
});
