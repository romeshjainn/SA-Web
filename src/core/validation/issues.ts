import type { z } from "zod";
import type { AppIssue } from "@/core/errors";
import { redactString } from "@/core/logging/redact";

const MAX_ISSUES = 50;
const SAFE_SEGMENT = /^[A-Za-z0-9_-]{1,64}$/;

function safePath(path: readonly PropertyKey[]): string {
  if (path.length === 0) return "(root)";
  return path
    .map((seg) => {
      if (typeof seg === "number") return String(seg);
      if (typeof seg !== "string") return "*";
      // Record keys are input-controlled: only well-formed identifiers survive.
      return SAFE_SEGMENT.test(seg) && redactString(seg) === seg ? seg : "*";
    })
    .join(".");
}

/**
 * Allow-list of developer-written `custom` (refine/superRefine) messages that may reach clients.
 * A custom message is shown only if it was declared with `staticIssueMessage()`; anything else (for
 * example a message built from the input value) is replaced with "Invalid value.".
 */
const SAFE_CUSTOM_MESSAGES = new Set<string>();
/** Letters, spaces and basic punctuation only: no digits, quotes, "@", ":" or "=" that values need. */
const SAFE_MESSAGE_SHAPE = /^[A-Za-z][A-Za-z ,.()'-]{0,119}$/;

/**
 * Declares a static, value-free custom validation message and returns it, e.g.
 * `schema.refine(check, { message: staticIssueMessage("Dates must be in order.") })`.
 * Pass string literals only. Throws for text that could carry a value (digits, quotes, ":" …).
 */
export function staticIssueMessage(text: string): string {
  if (!SAFE_MESSAGE_SHAPE.test(text)) {
    throw new Error("staticIssueMessage: custom validation messages must be short static sentences without values");
  }
  SAFE_CUSTOM_MESSAGES.add(text);
  return text;
}

function bound(v: unknown): string {
  return typeof v === "number" || typeof v === "bigint" ? String(v) : "";
}

/**
 * Builds a safe message from the issue's code and schema metadata only. The input value is never
 * read. Developer-written `custom` messages are kept only when declared with `staticIssueMessage()`.
 */
function safeMessage(issue: z.core.$ZodIssue): string {
  switch (issue.code) {
    case "invalid_type":
      return issue.expected === "undefined" ? "Unexpected field." : `Expected ${issue.expected}.`;
    case "too_small": {
      const n = bound(issue.minimum);
      if (issue.origin === "string") return n === "1" ? "Required." : `Must be at least ${n} characters.`;
      if (issue.origin === "array" || issue.origin === "set") return `Must have at least ${n} items.`;
      return `Must be ${issue.inclusive === false ? "greater than" : "at least"} ${n}.`;
    }
    case "too_big": {
      const n = bound(issue.maximum);
      if (issue.origin === "string") return `Must be at most ${n} characters.`;
      if (issue.origin === "array" || issue.origin === "set") return `Must have at most ${n} items.`;
      return `Must be ${issue.inclusive === false ? "less than" : "at most"} ${n}.`;
    }
    case "invalid_format":
      return `Invalid ${issue.format === "regex" ? "format" : issue.format}.`;
    case "not_multiple_of":
      return `Must be a multiple of ${bound(issue.divisor)}.`;
    case "unrecognized_keys":
      return "Unrecognized field.";
    case "invalid_union":
    case "invalid_value":
      return "Invalid value.";
    case "invalid_key":
      return "Invalid key.";
    case "invalid_element":
      return "Invalid element.";
    case "custom":
      return SAFE_CUSTOM_MESSAGES.has(issue.message) ? issue.message : "Invalid value.";
    default:
      return "Invalid value.";
  }
}

/** Maps zod issues to AppError issues: paths + safe messages, never input values. */
export function zodIssuesToAppIssues(issues: readonly z.core.$ZodIssue[]): AppIssue[] {
  return issues.slice(0, MAX_ISSUES).map((issue) => ({ path: safePath(issue.path), message: safeMessage(issue) }));
}
