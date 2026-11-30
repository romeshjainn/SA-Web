import "server-only";
import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

const PREFIX = "scrypt";
const KEY_LENGTH = 32;
const SALT_BYTES = 16;

export const SHARE_SCRYPT_PARAMS = { N: 2 ** 15, r: 8, p: 1 } as const;

const LIMITS = { minLogN: 14, maxLogN: 17, maxR: 16, maxP: 4 };

function derive(password: string, salt: Buffer, N: number, r: number, p: number, keyLength: number): Promise<Buffer> {
  const options: ScryptOptions = { N, r, p, maxmem: 256 * N * r + 1024 * 1024 };
  return new Promise((resolve, reject) => {
    scrypt(password.normalize("NFKC"), salt, keyLength, options, (error, key) => (error ? reject(error) : resolve(key)));
  });
}

function b64(bytes: Buffer) {
  return bytes.toString("base64url");
}

export async function hashSharePassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const { N, r, p } = SHARE_SCRYPT_PARAMS;
  const key = await derive(password, salt, N, r, p, KEY_LENGTH);
  return `${PREFIX}$${Math.log2(N)}$${r}$${p}$${b64(salt)}$${b64(key)}`;
}

type ParsedHash = { N: number; r: number; p: number; salt: Buffer; key: Buffer };

function parseHash(stored: string): ParsedHash | null {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== PREFIX) return null;
  const [, logNRaw, rRaw, pRaw, saltRaw, keyRaw] = parts;
  if (![logNRaw, rRaw, pRaw].every((value) => /^\d{1,2}$/.test(value))) return null;
  const logN = Number(logNRaw);
  const r = Number(rRaw);
  const p = Number(pRaw);
  if (logN < LIMITS.minLogN || logN > LIMITS.maxLogN || r < 1 || r > LIMITS.maxR || p < 1 || p > LIMITS.maxP) return null;
  if (!/^[A-Za-z0-9_-]+$/.test(saltRaw) || !/^[A-Za-z0-9_-]+$/.test(keyRaw)) return null;
  const salt = Buffer.from(saltRaw, "base64url");
  const key = Buffer.from(keyRaw, "base64url");
  if (salt.length < SALT_BYTES || key.length !== KEY_LENGTH) return null;
  return { N: 2 ** logN, r, p, salt, key };
}

export async function verifySharePassword(password: string, stored: string): Promise<boolean> {
  const parsed = parseHash(stored);
  if (!parsed) return false;
  const candidate = await derive(password, parsed.salt, parsed.N, parsed.r, parsed.p, parsed.key.length);
  return timingSafeEqual(candidate, parsed.key);
}
