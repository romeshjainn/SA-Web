import { describe, expect, it } from "vitest";
import {
  generatePassword,
  PASSWORD_CHARSETS,
  PASSWORD_LENGTH_LIMITS,
  passwordEntropyBits,
} from "@/lib/crypto/password-generator";

const ALL = Object.values(PASSWORD_CHARSETS).join("");

describe("generatePassword", () => {
  it("defaults to 20 chars using every character set", () => {
    for (let i = 0; i < 200; i++) {
      const pw = generatePassword();
      expect(pw).toHaveLength(PASSWORD_LENGTH_LIMITS.default);
      for (const c of pw) expect(ALL).toContain(c);
      for (const set of Object.values(PASSWORD_CHARSETS)) expect([...pw].some((c) => set.includes(c))).toBe(true);
    }
  });

  it("respects length and enabled sets", () => {
    const digits = generatePassword({ length: 12, upper: false, lower: false, symbols: false });
    expect(digits).toMatch(/^[0-9]{12}$/);
    const letters = generatePassword({ length: 64, digits: false, symbols: false });
    expect(letters).toMatch(/^[A-Za-z]{64}$/);
    expect(letters).toMatch(/[A-Z]/);
    expect(letters).toMatch(/[a-z]/);
    expect(generatePassword({ length: 4 })).toHaveLength(4);
    expect(generatePassword({ length: 128 })).toHaveLength(128);
  });

  it("rejects invalid options", () => {
    expect(() => generatePassword({ length: 3 })).toThrow(RangeError);
    expect(() => generatePassword({ length: 129 })).toThrow(RangeError);
    expect(() => generatePassword({ length: 10.5 })).toThrow(RangeError);
    expect(() => generatePassword({ upper: false, lower: false, digits: false, symbols: false })).toThrow(RangeError);
  });

  it("produces distinct passwords", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 1000; i++) seen.add(generatePassword());
    expect(seen.size).toBe(1000);
  });

  it("is statistically unbiased across a non-power-of-two alphabet", () => {
    const alphabet = PASSWORD_CHARSETS.digits;
    const counts = new Map<string, number>();
    const samples = 200_000;
    let total = 0;
    while (total < samples) {
      for (const c of generatePassword({ length: 100, upper: false, lower: false, symbols: false })) {
        counts.set(c, (counts.get(c) ?? 0) + 1);
        total++;
      }
    }
    const expected = total / alphabet.length;
    let chi = 0;
    for (const c of alphabet) chi += ((counts.get(c) ?? 0) - expected) ** 2 / expected;
    expect(chi).toBeLessThan(35);
  });

  it("reports entropy", () => {
    expect(passwordEntropyBits({ length: 10, upper: false, lower: false, symbols: false })).toBe(33);
    expect(passwordEntropyBits()).toBeGreaterThan(120);
  });
});
