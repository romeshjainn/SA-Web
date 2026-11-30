export type PasswordGeneratorOptions = {
  length?: number;
  upper?: boolean;
  lower?: boolean;
  digits?: boolean;
  symbols?: boolean;
};

export const PASSWORD_CHARSETS = {
  upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  lower: "abcdefghijklmnopqrstuvwxyz",
  digits: "0123456789",
  symbols: "!@#$%^&*()-_=+[]{};:,.<>?/~",
} as const;

export const PASSWORD_LENGTH_LIMITS = { min: 4, max: 128, default: 20 } as const;

type CharsetName = keyof typeof PASSWORD_CHARSETS;

const UINT32_RANGE = 0x1_0000_0000;

function randomIndex(max: number, pool: Uint32Array, state: { i: number }): number {
  const limit = UINT32_RANGE - (UINT32_RANGE % max);
  for (;;) {
    if (state.i >= pool.length) {
      crypto.getRandomValues(pool);
      state.i = 0;
    }
    const value = pool[state.i++];
    if (value < limit) return value % max;
  }
}

export function passwordEntropyBits(options: PasswordGeneratorOptions = {}): number {
  const { length, sets } = resolveOptions(options);
  const size = sets.reduce((sum, name) => sum + PASSWORD_CHARSETS[name].length, 0);
  return Math.floor(length * Math.log2(size));
}

function resolveOptions(options: PasswordGeneratorOptions): { length: number; sets: CharsetName[] } {
  const length = options.length ?? PASSWORD_LENGTH_LIMITS.default;
  const enabled: Record<CharsetName, boolean> = {
    upper: options.upper ?? true,
    lower: options.lower ?? true,
    digits: options.digits ?? true,
    symbols: options.symbols ?? true,
  };
  const sets = (Object.keys(enabled) as CharsetName[]).filter((name) => enabled[name]);
  if (
    !Number.isInteger(length) ||
    length < PASSWORD_LENGTH_LIMITS.min ||
    length > PASSWORD_LENGTH_LIMITS.max
  ) {
    throw new RangeError(
      `Password length must be an integer between ${PASSWORD_LENGTH_LIMITS.min} and ${PASSWORD_LENGTH_LIMITS.max}.`,
    );
  }
  if (sets.length === 0) throw new RangeError("Enable at least one character set.");
  return { length, sets };
}

export function generatePassword(options: PasswordGeneratorOptions = {}): string {
  const { length, sets } = resolveOptions(options);
  const alphabet = sets.map((name) => PASSWORD_CHARSETS[name]).join("");
  const pool = new Uint32Array(Math.max(64, length * 2));
  const state = { i: pool.length };
  for (;;) {
    const chars: string[] = new Array(length);
    for (let n = 0; n < length; n++) chars[n] = alphabet[randomIndex(alphabet.length, pool, state)];
    const candidate = chars.join("");
    if (sets.every((name) => [...PASSWORD_CHARSETS[name]].some((c) => candidate.includes(c)))) {
      pool.fill(0);
      return candidate;
    }
  }
}
