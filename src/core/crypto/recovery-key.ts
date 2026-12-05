/**
 * Recovery key display format: 32 random bytes + 4-bit checksum = 260 bits = 52 Crockford base32
 * symbols, shown as 13 groups of 4 separated by "-". Checksum = high nibble of
 * SHA-256(UTF-8("pv/v1/rk-check") || RK)[0]. Parsing is case-insensitive, ignores spaces/dashes and
 * maps O→0, I/L→1. The checksum only catches typos early (≈15/16 of single-symbol errors); a wrong
 * key is in any case rejected by the server verifier and by the GCM tag on wrapRK.
 */
import { concatBytes, utf8Encode, wipe } from "./encoding";
import { CryptoError } from "./errors";
import { subtle } from "./random";
import type { Bytes } from "./types";

export const RECOVERY_KEY_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
export const RECOVERY_KEY_BYTES = 32;
export const RECOVERY_KEY_SYMBOLS = 52;
const ALIASES: Readonly<Record<string, string>> = { O: "0", I: "1", L: "1" };

async function checksumNibble(rk: Bytes): Promise<number> {
  const input = concatBytes(utf8Encode("pv/v1/rk-check"), rk);
  try {
    const digest = new Uint8Array(await subtle().digest("SHA-256", input));
    return digest[0]! >> 4;
  } finally {
    wipe(input);
  }
}

export async function encodeRecoveryKey(rk: Bytes): Promise<string> {
  if (!(rk instanceof Uint8Array) || rk.length !== RECOVERY_KEY_BYTES) throw new CryptoError("invalid_input");
  const buf = new Uint8Array(RECOVERY_KEY_BYTES + 1);
  buf.set(rk);
  buf[RECOVERY_KEY_BYTES] = (await checksumNibble(rk)) << 4;
  let out = "";
  for (let s = 0; s < RECOVERY_KEY_SYMBOLS; s++) {
    let v = 0;
    for (let b = 0; b < 5; b++) {
      const bit = s * 5 + b;
      v = (v << 1) | ((buf[bit >> 3]! >> (7 - (bit & 7))) & 1);
    }
    out += RECOVERY_KEY_ALPHABET[v]!;
    if (s % 4 === 3 && s !== RECOVERY_KEY_SYMBOLS - 1) out += "-";
  }
  wipe(buf);
  return out;
}

/** Tolerant parse → 32 raw bytes (caller consumes/wipes). Throws "invalid_recovery_key". */
export async function parseRecoveryKey(input: string): Promise<Bytes> {
  if (typeof input !== "string" || input.length > 200) throw new CryptoError("invalid_recovery_key");
  const symbols = input.toUpperCase().replace(/[\s-]+/g, "");
  if (symbols.length !== RECOVERY_KEY_SYMBOLS) throw new CryptoError("invalid_recovery_key");
  const buf = new Uint8Array(RECOVERY_KEY_BYTES + 1);
  try {
    for (let s = 0; s < RECOVERY_KEY_SYMBOLS; s++) {
      const ch = symbols[s]!;
      const v = RECOVERY_KEY_ALPHABET.indexOf(ALIASES[ch] ?? ch);
      if (v < 0) throw new CryptoError("invalid_recovery_key");
      for (let b = 0; b < 5; b++) {
        const bit = s * 5 + b;
        if ((v >> (4 - b)) & 1) buf[bit >> 3]! |= 1 << (7 - (bit & 7));
      }
    }
    const rk = buf.slice(0, RECOVERY_KEY_BYTES);
    if ((buf[RECOVERY_KEY_BYTES]! & 0x0f) !== 0 || buf[RECOVERY_KEY_BYTES]! >> 4 !== (await checksumNibble(rk))) {
      wipe(rk);
      throw new CryptoError("invalid_recovery_key");
    }
    return rk;
  } finally {
    wipe(buf);
  }
}
