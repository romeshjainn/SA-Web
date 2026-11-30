import { describe, expect, it } from "vitest";
import { findReuse, getPasswordHealth, getStrength, healthIssues, needsAttention, passwordAgeDays, PASSWORD_MAX_AGE_DAYS } from "@/lib/password-health";
import { generatePassword } from "@/lib/crypto/password-generator";
import { masterPasswordIssue } from "@/lib/vault/policy";
import { credential } from "../relations/fixtures";

const NOW = Date.parse("2026-11-29T12:00:00.000Z");
const daysAgo = (days: number) => new Date(NOW - days * 86_400_000).toISOString();

describe("getStrength", () => {
  it("rates generated passwords strong with no feedback", () => {
    for (let i = 0; i < 50; i++) {
      const result = getStrength(generatePassword());
      expect(result.score).toBeGreaterThanOrEqual(3);
      expect(result.weak).toBe(false);
      expect(result.feedback).toBeNull();
    }
  });

  it("flags common passwords as weak even when they mix character classes", () => {
    for (const pw of ["Password123!", "P@ssw0rd2024", "Qwerty!2345", "Welcome@123"]) {
      const result = getStrength(pw);
      expect(result.weak, pw).toBe(true);
      expect(result.feedback).toMatch(/common words/);
    }
  });

  it("penalises sequences and repeats", () => {
    expect(getStrength("Zx!abcd9Lm#Q").score).toBeLessThan(getStrength("Zx!a7cd9Lm#Q").score);
    expect(getStrength("aaaaaaaaaaaaaaaaaaaa").score).toBe(0);
    expect(getStrength("Kp9!1234mWv&").feedback).toMatch(/sequences/);
  });

  it("gives length advice for short passwords and nothing for empty ones", () => {
    expect(getStrength("Ab1!xy").feedback).toBe("Use at least 12 characters.");
    expect(getStrength("")).toMatchObject({ score: 0, feedback: null });
  });

  it("keeps the master password policy behaviour", () => {
    expect(masterPasswordIssue("Mixed-Case-42")).toBeNull();
    expect(masterPasswordIssue("alllowercase12")).not.toBeNull();
    expect(masterPasswordIssue("correct horse battery staple")).toBeNull();
  });
});

describe("getPasswordHealth", () => {
  it("reports weak, reused and old separately and names reuse partners", () => {
    const strong = generatePassword();
    const list = [
      credential("a", { password: strong, passwordChangedAt: daysAgo(10) }),
      credential("b", { password: strong, passwordChangedAt: daysAgo(10) }),
      credential("c", { password: "password1", passwordChangedAt: daysAgo(10) }),
      credential("d", { password: generatePassword(), passwordChangedAt: daysAgo(PASSWORD_MAX_AGE_DAYS + 1) }),
      credential("e", { password: generatePassword(), passwordChangedAt: daysAgo(PASSWORD_MAX_AGE_DAYS) }),
    ];
    const report = getPasswordHealth(list, NOW);
    expect(report.byId.get("a")).toMatchObject({ reused: true, weak: false, old: false, reusedWith: ["b"] });
    expect(report.byId.get("b")?.reusedWith).toEqual(["a"]);
    expect(report.byId.get("c")).toMatchObject({ weak: true, reused: false });
    expect(report.byId.get("d")).toMatchObject({ old: true, ageDays: PASSWORD_MAX_AGE_DAYS + 1 });
    expect(report.byId.get("e")?.old).toBe(false);
    expect(report).toMatchObject({ weak: 1, reused: 2, old: 1, atRisk: 3, attention: 4 });
  });

  it("ignores empty passwords and unparseable dates", () => {
    const report = getPasswordHealth(
      [credential("a", { password: "" }), credential("b", { password: "" }), credential("c", { password: generatePassword(), passwordChangedAt: "nope" })],
      NOW
    );
    expect(report.byId.get("a")).toMatchObject({ weak: false, reused: false, old: false });
    expect(report.byId.get("c")).toMatchObject({ old: false, ageDays: null });
    expect(report.attention).toBe(0);
  });

  it("is case sensitive when comparing passwords", () => {
    const report = getPasswordHealth([credential("a", { password: "Tr0ub4dour&3xyzQ" }), credential("b", { password: "tr0ub4dour&3xyzq" })], NOW);
    expect(report.reused).toBe(0);
  });
});

describe("helpers", () => {
  it("lists issues in a stable order", () => {
    expect(healthIssues({ weak: true, reused: true, old: true })).toEqual(["weak", "reused", "old"]);
    expect(healthIssues(undefined)).toEqual([]);
    expect(needsAttention({ weak: false, reused: false, old: true })).toBe(true);
  });

  it("finds reuse against other logins only", () => {
    const list = [credential("a", { password: "x" }), credential("b", { password: "x", name: "Bank" })];
    expect(findReuse("x", list, "a").map((c) => c.name)).toEqual(["Bank"]);
    expect(findReuse("", list)).toEqual([]);
  });

  it("computes age in whole days", () => {
    expect(passwordAgeDays(daysAgo(3), NOW)).toBe(3);
    expect(passwordAgeDays(undefined, NOW)).toBeNull();
    expect(passwordAgeDays(new Date(NOW + 86_400_000).toISOString(), NOW)).toBe(0);
  });
});
