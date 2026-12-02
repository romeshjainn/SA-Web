import { describe, expect, it } from "vitest";
import type { Credential } from "@/lib/types";
import { securityScore } from "@/lib/security-score";

const login = (id: string, password: string) => ({ id, name: id, password, createdAt: "2026-12-01", updatedAt: "2026-12-01", passwordChangedAt: new Date().toISOString() }) as Credential;

describe("security score", () => {
  it("is perfect with no problems", () => {
    expect(securityScore({ credentials: [], hasRecoveryKey: true, autoLockMinutes: 5 })).toEqual({ score: 100, label: "Great", tips: [] });
  });

  it("drops for weak passwords and missing safeguards, and says what to fix", () => {
    const result = securityScore({ credentials: [login("a", "abc"), login("b", "Zx!a7cd9Lm#Q")], hasRecoveryKey: false, autoLockMinutes: 0, stayUnlocked: true });
    expect(result.score).toBe(40);
    expect(result.tips.map((tip) => tip.text)).toEqual(["Change 1 weak or reused password", "Create a recovery key", "Turn on auto-lock"]);
  });
});
