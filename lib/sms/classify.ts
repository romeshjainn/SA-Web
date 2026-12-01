const SAFETY_WARNING = /\b(?:never|do not|don'?t|not)\b(?:\s+\w+){0,2}\s+(?:share|disclose|reveal)\b[^.!]*/gi;

const OTP = new RegExp(
  [
    "\\bO\\.?T\\.?P\\b",
    "one[\\s-]?time[\\s-]?(?:password|passcode|pin|code)",
    "(?:verification|security|secret|login|access|auth\\w*)\\s+code",
    "passcode",
    "\\b\\d{4,8}\\b\\s+is\\s+(?:the|your)\\b",
    "\\bcode\\s+(?:is|:)\\s*\\d{4,8}\\b",
  ].join("|"),
  "i"
);

const REVERSED = /\b(?:reversed|refunded|refund|credited back|reversal)\b/i;
const FAILED =
  /\b(?:declined|failed|unsuccessful|insufficient (?:funds|balance)|not (?:been )?(?:processed|completed|successful)|could not be (?:processed|completed))\b/i;
const FUTURE = new RegExp(
  [
    "\\b(?:will|shall|to) be (?:auto[\\s-]?)?(?:debited|deducted|charged|paid|presented)\\b",
    "\\bscheduled (?:for|on)\\b",
    "\\bis due\\b|\\bdue (?:on|date|by)\\b|\\boverdue\\b",
    "\\brequest(?:ed|ing)\\b[^.]*\\b(?:money|payment|rs|inr)\\b",
    "\\bmandate\\b[^.]*\\b(?:created|registered|revoked|approved|request)\\b",
  ].join("|"),
  "i"
);
const STATEMENT = /\bstatement\b|\b(?:total|min(?:imum)?)\.?\s*(?:amount|amt)?\.?\s*due\b/i;
const BENEFICIARY_ONLY = /credited to (?:the |your )?(?:beneficiary|payee)/i;
const PROMOTION =
  /pre[\s-]?approved|apply (?:now|here)|\bavail\b(?!\.?\s*(?:bal|lmt|limit))|limited period|\boffer\b|\d+% (?:off|cashback)|cashback (?:of )?up ?to|\bwin\b|eligible|lowest (?:rate|interest)|personal loan|upgrade your/i;

export const normalizeSms = (body: string) => body.replace(/\s+/g, " ").trim();

export function isOtp(text: string) {
  return OTP.test(text.replace(SAFETY_WARNING, " "));
}

export function isPromotion(text: string) {
  return PROMOTION.test(text);
}

export function isIgnored(text: string) {
  if (isOtp(text)) return true;
  if (FAILED.test(text) && !REVERSED.test(text)) return true;
  if (BENEFICIARY_ONLY.test(text) && !/\bdebited\b/i.test(text)) return true;
  return FUTURE.test(text) || STATEMENT.test(text);
}
