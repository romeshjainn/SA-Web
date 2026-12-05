import "server-only";
import { z } from "zod";
import { staticIssueMessage } from "@/core/validation";
import { fromB64url } from "./bytes";

/**
 * Request body schemas for /api/auth/* (strict: unknown keys are rejected). Byte fields are
 * unpadded base64url; `b64urlBytes(n)` decodes and checks the exact length.
 * KDF floor (ADR-0004): m ≥ 47104 KiB (46 MiB), t ≥ 2, 1 ≤ p ≤ 4, 16-byte salt.
 */
export const KDF_FLOOR = { m: 47104, t: 2, pMin: 1, pMax: 4 } as const;
/** Default params, also used for the deterministic fake pre-login KDF of unknown emails. */
export const KDF_DEFAULT = { m: 65536, t: 3, p: 1 } as const;

const WRONG_LENGTH = staticIssueMessage("Wrong length.");

function b64urlBytes(min: number, max = min) {
  return z
    .string()
    .max(Math.ceil((max * 4) / 3))
    .refine(
      (v) => {
        const b = fromB64url(v);
        return b !== undefined && b.length >= min && b.length <= max;
      },
      { message: WRONG_LENGTH },
    );
}

export const emailSchema = z.string().trim().max(254).toLowerCase().pipe(z.email());

export const kdfSchema = z.strictObject({
  alg: z.literal("argon2id"),
  v: z.literal(19),
  m: z.int().min(KDF_FLOOR.m).max(4 * 1024 * 1024),
  t: z.int().min(KDF_FLOOR.t).max(64),
  p: z.int().min(KDF_FLOOR.pMin).max(KDF_FLOOR.pMax),
  salt: b64urlBytes(16),
});
export type Kdf = z.output<typeof kdfSchema>;

/** AES-256-GCM envelope wrapping a 32-byte key: 12-byte IV, ciphertext + 16-byte tag. */
export const envelopeSchema = z.strictObject({
  v: z.literal(1),
  alg: z.literal("A256GCM"),
  iv: b64urlBytes(12),
  ct: b64urlBytes(17, 1024),
});
export type Envelope = z.output<typeof envelopeSchema>;

export const key32Schema = b64urlBytes(32);
export const userIdSchema = z.uuidv4().transform((v) => v.toLowerCase());

export const preloginBody = z.strictObject({ email: emailSchema });
export const signupBody = z.strictObject({
  userId: userIdSchema,
  email: emailSchema,
  kdf: kdfSchema,
  authKey: key32Schema,
  recoveryAuthKey: key32Schema,
  wrapMP: envelopeSchema,
  wrapRK: envelopeSchema,
});
export const loginBody = z.strictObject({ email: emailSchema, authKey: key32Schema });
export const reauthBody = z.strictObject({ authKey: key32Schema });
export const passwordBody = z.strictObject({ newKdf: kdfSchema, newAuthKey: key32Schema, newWrapMP: envelopeSchema });
export const recoverStartBody = z.strictObject({ email: emailSchema, recoveryAuthKey: key32Schema });
export const recoverFinishBody = z.strictObject({
  recoveryToken: key32Schema,
  newKdf: kdfSchema,
  newAuthKey: key32Schema,
  newWrapMP: envelopeSchema,
  newRecoveryAuthKey: key32Schema,
  newWrapRK: envelopeSchema,
});
/** Canonical key order for KDF output (stored jsonb key order is not significant). */
export function canonicalKdf(k: Kdf): Kdf {
  return { alg: k.alg, v: k.v, m: k.m, t: k.t, p: k.p, salt: k.salt };
}

export function canonicalEnvelope(e: Envelope): Envelope {
  return { v: e.v, alg: e.alg, iv: e.iv, ct: e.ct };
}
