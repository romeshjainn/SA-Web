import { getStrength } from "@/lib/password-health";

export const MASTER_PASSWORD_MIN_LENGTH = 12;
export const MASTER_PASSWORD_MAX_LENGTH = 1024;
const PASSPHRASE_LENGTH = 16;

export function masterPasswordIssue(password: string): string | null {
  if (password.length < MASTER_PASSWORD_MIN_LENGTH) return `Use at least ${MASTER_PASSWORD_MIN_LENGTH} characters.`;
  if (password.length > MASTER_PASSWORD_MAX_LENGTH) return `Use at most ${MASTER_PASSWORD_MAX_LENGTH} characters.`;
  if (password.trim().length === 0) return "Use letters, numbers or symbols, not just spaces.";
  if (password.length < PASSPHRASE_LENGTH && getStrength(password).score < 2) {
    return "Mix in uppercase letters, numbers or symbols, or use a longer passphrase.";
  }
  return null;
}
