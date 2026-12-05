import { AppError, DEFAULT_MESSAGES, HTTP_STATUS, errorResponse, isAppError, toAppError } from "@/core/errors";

const CANARY = "CANARY-SECRET-7f3a";

describe("AppError", () => {
  it("carries code, safe default message, status and retryable", () => {
    const e = new AppError("not_found");
    expect(e).toBeInstanceOf(Error);
    expect(e.name).toBe("AppError");
    expect(e.message).toBe(DEFAULT_MESSAGES.not_found);
    expect(e.status).toBe(404);
    expect(e.retryable).toBe(false);
    expect(new AppError("network").retryable).toBe(true);
    expect(new AppError("internal", "x", { retryable: true }).retryable).toBe(true);
  });

  it("serialises without cause or stack", () => {
    const e = new AppError("validation", undefined, {
      issues: [{ path: "name", message: "Required." }],
      cause: new Error(CANARY),
    });
    const json = JSON.stringify(e);
    expect(JSON.parse(json)).toEqual({
      code: "validation",
      message: DEFAULT_MESSAGES.validation,
      issues: [{ path: "name", message: "Required." }],
      retryable: false,
    });
    expect(json).not.toContain("CANARY");
  });

  it("has a default message for every code", () => {
    for (const code of Object.keys(HTTP_STATUS) as (keyof typeof HTTP_STATUS)[]) {
      expect(DEFAULT_MESSAGES[code].length).toBeGreaterThan(0);
    }
  });
});

describe("toAppError / isAppError", () => {
  it("passes AppErrors through", () => {
    const e = new AppError("conflict");
    expect(toAppError(e)).toBe(e);
    expect(isAppError(e)).toBe(true);
    expect(isAppError(new Error("x"))).toBe(false);
  });

  it.each([new Error(CANARY), new TypeError(`bad ${CANARY}`), CANARY, { message: CANARY }, null, undefined, 42])(
    "maps unknown error %# to internal without leaking its message",
    (input) => {
      const e = toAppError(input);
      expect(e.code).toBe("internal");
      expect(e.message).toBe("Something went wrong.");
      expect(JSON.stringify(e)).not.toContain("CANARY");
    },
  );
});

describe("errorResponse", () => {
  it("returns a JSON response with status and no-store", async () => {
    const res = errorResponse(new AppError("validation", undefined, { issues: [{ path: "email", message: "Invalid email." }] }));
    expect(res.status).toBe(400);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("content-type")).toMatch(/^application\/json/);
    expect(await res.json()).toEqual({
      error: { code: "validation", message: DEFAULT_MESSAGES.validation, issues: [{ path: "email", message: "Invalid email." }] },
    });
  });

  it("hides unknown error details", async () => {
    const res = errorResponse(new Error(`db password ${CANARY}`));
    expect(res.status).toBe(500);
    const text = await res.text();
    expect(text).not.toContain("CANARY");
    expect(JSON.parse(text)).toEqual({ error: { code: "internal", message: "Something went wrong." } });
  });

  it("maps each code to HTTP_STATUS", () => {
    expect(errorResponse(new AppError("vault_locked")).status).toBe(423);
    expect(errorResponse(new AppError("payload_too_large")).status).toBe(413);
    expect(errorResponse(new AppError("rate_limited")).status).toBe(429);
  });
});
