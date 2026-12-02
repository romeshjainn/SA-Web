import type { Credential } from "@/lib/types";
import { getPasswordHealth } from "@/lib/password-health";
import { plural } from "@/lib/format";

export type SecurityTip = { text: string; href: string };
export type SecurityScore = { score: number; label: string; tips: SecurityTip[] };

type SecurityInput = { credentials: Credential[]; hasRecoveryKey?: boolean; autoLockMinutes?: number; stayUnlocked?: boolean };

const PASSWORD_WEIGHT = 60;
const OLD_WEIGHT = 10;
const RECOVERY_WEIGHT = 15;
const AUTO_LOCK_WEIGHT = 10;
const STAY_UNLOCKED_WEIGHT = 5;

export function securityScore({ credentials, hasRecoveryKey, autoLockMinutes, stayUnlocked }: SecurityInput): SecurityScore {
  const { atRisk, old } = getPasswordHealth(credentials);
  const total = Math.max(1, credentials.length);
  const tips: SecurityTip[] = [];
  let score = 100 - (PASSWORD_WEIGHT * atRisk) / total - (OLD_WEIGHT * old) / total;

  if (atRisk > 0) tips.push({ text: `Change ${plural(atRisk, "weak or reused password")}`, href: "/passwords" });
  if (hasRecoveryKey === false) {
    score -= RECOVERY_WEIGHT;
    tips.push({ text: "Create a recovery key", href: "/settings/security" });
  }
  if (autoLockMinutes === 0) {
    score -= AUTO_LOCK_WEIGHT;
    tips.push({ text: "Turn on auto-lock", href: "/settings/security" });
  }
  if (stayUnlocked) score -= STAY_UNLOCKED_WEIGHT;
  if (old > 0) tips.push({ text: `Update ${plural(old, "old password")}`, href: "/passwords" });

  const rounded = Math.max(0, Math.round(score));
  return { score: rounded, label: rounded >= 90 ? "Great" : rounded >= 70 ? "Good" : rounded >= 50 ? "Fair" : "Needs work", tips };
}
