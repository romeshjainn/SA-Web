import { sanitizeNext } from "@/lib/auth/redirect";

export const LINK_INVALID_PATH = "/login?error=link";

export function destinationAfterVerify(type: string, next: string | undefined) {
  if (type === "recovery") return "/reset-password";
  return sanitizeNext(next, "/");
}
