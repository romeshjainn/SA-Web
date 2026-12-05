import { z } from "zod";
import { AppError, HTTP_STATUS } from "@/core/errors";
import {
  UUID_RE,
  base64urlSchema,
  isUuid,
  isoDateSchema,
  moneyAmountSchema,
  nonEmptyTrimmed,
  parseJsonBody,
  parseSearchParams,
  staticIssueMessage,
  uuidSchema,
  zodIssuesToAppIssues,
} from "@/core/validation";

const CANARY = "CANARY-SECRET-7f3a";

function jsonRequest(body: string | Uint8Array<ArrayBuffer>, headers: Record<string, string> = {}): Request {
  return new Request("http://localhost/api/test", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body,
  });
}

async function catchAppError(p: Promise<unknown> | (() => unknown)): Promise<AppError> {
  try {
    if (typeof p === "function") p();
    else await p;
  } catch (e) {
    if (e instanceof AppError) return e;
    throw e;
  }
  throw new Error("expected an AppError");
}

const schema = z.object({
  name: nonEmptyTrimmed(10),
  email: z.email(),
  age: z.number().int().min(18),
  tags: z.array(z.string().max(3)),
  role: z.enum(["admin", "member"]),
  id: uuidSchema,
});

describe("parseJsonBody", () => {
  it("parses a valid body", async () => {
    const body = { name: "  Ada ", email: "ada@example.test", age: 30, tags: ["a"], role: "member", id: "123e4567-e89b-42d3-a456-426614174000" };
    const out = await parseJsonBody(jsonRequest(JSON.stringify(body)), schema);
    expect(out.name).toBe("Ada");
  });

  it("accepts +json content types with parameters", async () => {
    const out = await parseJsonBody(
      jsonRequest('{"a":1}', { "content-type": "application/merge-patch+json; charset=utf-8" }),
      z.object({ a: z.number() }),
    );
    expect(out).toEqual({ a: 1 });
  });

  it("rejects non-JSON content types", async () => {
    const e = await catchAppError(parseJsonBody(jsonRequest("{}", { "content-type": "text/plain" }), z.object({})));
    expect(e.code).toBe("unsupported_media_type");
    expect(e.status).toBe(415);
    expect(HTTP_STATUS.unsupported_media_type).toBe(415);
    const e2 = await catchAppError(parseJsonBody(new Request("http://x/", { method: "POST", body: "{}" }), z.object({})));
    expect(e2.code).toBe("unsupported_media_type");
  });

  it("rejects oversize bodies by declared length", async () => {
    const e = await catchAppError(
      parseJsonBody(jsonRequest('{"a":1}', { "content-length": "999999" }), z.object({}), { maxBytes: 100 }),
    );
    expect(e.code).toBe("payload_too_large");
    expect(e.status).toBe(413);
  });

  it("rejects oversize bodies by actual streamed size", async () => {
    const big = JSON.stringify({ a: "x".repeat(500) });
    const e = await catchAppError(parseJsonBody(jsonRequest(big), z.object({}), { maxBytes: 100 }));
    expect(e.code).toBe("payload_too_large");
  });

  it("rejects invalid JSON without echoing input", async () => {
    const e = await catchAppError(parseJsonBody(jsonRequest(`{"secret": "${CANARY}"`), z.object({})));
    expect(e.code).toBe("validation");
    expect(e.message).toBe("Request body must be valid JSON.");
    expect(JSON.stringify(e)).not.toContain("CANARY");
  });

  it("rejects empty bodies and invalid UTF-8", async () => {
    expect((await catchAppError(parseJsonBody(jsonRequest(""), z.object({})))).code).toBe("validation");
    expect((await catchAppError(parseJsonBody(jsonRequest(new Uint8Array([0x7b, 0xff, 0x7d])), z.object({})))).code).toBe("validation");
  });

  it("reports schema issues with paths and safe messages but never input values", async () => {
    const body = {
      name: CANARY + "-too-long-for-max",
      email: `${CANARY}@nope`,
      age: 4111111111111111,
      tags: ["ok", CANARY],
      role: CANARY,
      id: CANARY,
      extra: CANARY,
    };
    const e = await catchAppError(parseJsonBody(jsonRequest(JSON.stringify(body)), schema.strict()));
    expect(e.code).toBe("validation");
    const serialised = JSON.stringify(e);
    expect(serialised).not.toContain("CANARY");
    expect(serialised).not.toContain("4111111111111111");
    const paths = e.issues!.map((i) => i.path).sort();
    expect(paths).toEqual(expect.arrayContaining(["name", "email", "tags.1", "role", "id", "(root)"]));
    expect(e.issues!.find((i) => i.path === "name")!.message).toBe("Must be at most 10 characters.");
    expect(e.issues!.find((i) => i.path === "email")!.message).toBe("Invalid email.");
    expect(e.issues!.find((i) => i.path === "(root)")!.message).toBe("Unrecognized field.");
  });

  it("does not echo input-controlled record keys in paths", async () => {
    const s = z.record(z.string(), z.number());
    const e = await catchAppError(parseJsonBody(jsonRequest(JSON.stringify({ [CANARY]: "x", "a b": "y" })), s));
    expect(JSON.stringify(e)).not.toContain("CANARY");
    expect(e.issues!.map((i) => i.path)).toEqual(["*", "*"]);
  });
});

describe("parseSearchParams", () => {
  const q = z.object({ page: z.coerce.number().int().min(1), tag: z.array(z.string()).optional(), q: z.string().optional() });

  it("parses single and repeated keys from URL, string, Request", () => {
    expect(parseSearchParams(new URL("http://x/?page=2&tag=a&tag=b"), q)).toEqual({ page: 2, tag: ["a", "b"] });
    expect(parseSearchParams("page=1&q=hi", q)).toEqual({ page: 1, q: "hi" });
    expect(parseSearchParams(new Request("http://x/?page=3"), q)).toEqual({ page: 3 });
  });

  it("throws validation without values", async () => {
    const e = await catchAppError(() => parseSearchParams(`page=${CANARY}`, q));
    expect(e.code).toBe("validation");
    expect(e.issues![0]!.path).toBe("page");
    expect(JSON.stringify(e)).not.toContain("CANARY");
  });
});

describe("common schemas", () => {
  it("uuid", () => {
    expect(uuidSchema.safeParse("123e4567-e89b-42d3-a456-426614174000").success).toBe(true);
    expect(uuidSchema.safeParse("not-a-uuid").success).toBe(false);
    // Single definition (CR-16): any version/variant, case-insensitive, canonical form only.
    for (const ok of ["12345678-1234-0234-8234-123456789012", "123E4567-E89B-42D3-A456-426614174000", "00000000-0000-0000-0000-000000000000"]) {
      expect(uuidSchema.safeParse(ok).success).toBe(true);
      expect(isUuid(ok)).toBe(true);
      expect(UUID_RE.test(ok)).toBe(true);
    }
    for (const bad of ["{123e4567-e89b-42d3-a456-426614174000}", "123e4567e89b42d3a456426614174000", "123e4567-e89b-42d3-a456-42661417400g", 42]) {
      expect(uuidSchema.safeParse(bad).success).toBe(false);
      expect(isUuid(bad)).toBe(false);
    }
  });
  it("isoDate", () => {
    expect(isoDateSchema.safeParse("2026-02-28").success).toBe(true);
    expect(isoDateSchema.safeParse("2026-02-30").success).toBe(false);
    expect(isoDateSchema.safeParse("2026-02-28T00:00:00Z").success).toBe(false);
  });
  it("nonEmptyTrimmed", () => {
    expect(nonEmptyTrimmed(5).parse("  abc  ")).toBe("abc");
    expect(nonEmptyTrimmed(5).safeParse("   ").success).toBe(false);
    expect(nonEmptyTrimmed(5).safeParse("abcdef").success).toBe(false);
  });
  it("base64url", () => {
    expect(base64urlSchema.safeParse("SGVsbG8td29ybGRf").success).toBe(true);
    expect(base64urlSchema.safeParse("a+b/c=").success).toBe(false);
    // Unpadded only (CR-16): the doc comment matches zod's behaviour.
    expect(base64urlSchema.safeParse("YQ").success).toBe(true);
    expect(base64urlSchema.safeParse("YQ==").success).toBe(false);
  });
  it("money amount", () => {
    for (const ok of ["0", "12", "12.5", "-1999.99", "0.0001", "123456789012345.12"]) {
      expect(moneyAmountSchema.safeParse(ok).success).toBe(true);
    }
    for (const bad of ["", "01", "1.", ".5", "1.23456", "1e5", "1,000", "NaN", "1234567890123456"]) {
      expect(moneyAmountSchema.safeParse(bad).success).toBe(false);
    }
  });
});

describe("zodIssuesToAppIssues", () => {
  it("uses (root) for empty paths and never returns undeclared custom messages", () => {
    const s = z.string().refine(() => false, { message: `bad ${CANARY}` });
    const r = s.safeParse("x");
    expect(r.success).toBe(false);
    const issues = zodIssuesToAppIssues(r.error!.issues);
    expect(issues).toEqual([{ path: "(root)", message: "Invalid value." }]);
  });

  it("SEC-14: a custom message built from the input value never reaches the client", () => {
    const s = z.object({ nick: z.string().refine((v) => v.length > 50, { error: (iss) => `"${String(iss.input)}" is too short` }) });
    const r = s.safeParse({ nick: "Hunter2Pass" });
    expect(r.success).toBe(false);
    const issues = zodIssuesToAppIssues(r.error!.issues);
    expect(issues).toEqual([{ path: "nick", message: "Invalid value." }]);
    expect(JSON.stringify(issues)).not.toContain("Hunter2Pass");
  });

  it("SEC-14: declared static messages are kept; value-like declarations are rejected", () => {
    const msg = staticIssueMessage("End date must be after the start date.");
    const s = z.object({ a: z.number(), b: z.number() }).refine((v) => v.b > v.a, { message: msg, path: ["b"] });
    const r = s.safeParse({ a: 2, b: 1 });
    expect(zodIssuesToAppIssues(r.error!.issues)).toEqual([{ path: "b", message: msg }]);
    for (const bad of ["Value 1234 is invalid.", 'Got "x".', "user@example.test is taken", "key=value", "", "x".repeat(200)]) {
      expect(() => staticIssueMessage(bad)).toThrow();
    }
  });
});
