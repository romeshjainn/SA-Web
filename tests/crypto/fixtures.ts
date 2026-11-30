import { randomToken } from "@/lib/crypto/random";
import type { KdfParams } from "@/lib/crypto/types";

export function minimumKdfParams(overrides: Partial<KdfParams> = {}): KdfParams {
  return {
    alg: "argon2id",
    v: 19,
    memoryKiB: 19 * 1024,
    iterations: 2,
    parallelism: 1,
    salt: randomToken(16),
    ...overrides,
  };
}
