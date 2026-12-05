import * as loggingBarrel from "@/core/logging";
import {
  createLogger,
  getLogLevel,
  isSensitiveKey,
  logger,
  redact,
  redactErrorMessage,
  redactString,
} from "@/core/logging";
import { captureLogs, setLogSink, type CapturedLogs } from "@/core/logging/testing";

// Synthetic test data only.
const CANARY = "CANARY-SECRET-7f3a";
const TEST_CARD = "4111 1111 1111 1111"; // well-known Luhn-valid test PAN
const TEST_CARD_DIGITS = "4111111111111111";
const JWT = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJzeW50aGV0aWMifQ.c3ludGhldGljLXNpZ25hdHVyZQ";
const HEX = "a3f1c9e07b2d4e5f8a9b0c1d2e3f40516273849a";
const B64 = "Q0FOQVJZLWJsb2ItZGF0YS1mb3ItdGVzdGluZy1vbmx5Lg9x";

let cap: CapturedLogs;
beforeEach(() => {
  cap = captureLogs();
});
afterEach(() => {
  cap.restore();
});

function assertNoLeaks(text: string) {
  expect(text).not.toContain("CANARY");
  expect(text).not.toContain(TEST_CARD);
  expect(text).not.toContain(TEST_CARD_DIGITS);
  expect(text).not.toContain("4111-1111-1111-1111");
  expect(text).not.toContain(JWT);
  expect(text).not.toContain(HEX);
  expect(text).not.toContain(B64);
}

describe("logger redaction (canary)", () => {
  it("redacts sensitive keys and keeps safe fields", () => {
    logger.info("user.unlock", {
      userId: "u_123",
      count: 3,
      ok: true,
      password: "Hunter2Pass",
      masterPassphrase: "synthetic-pass",
      apiToken: "synthetic",
      cvv: "123",
      cardNumber: TEST_CARD,
      userPin: "1234",
      otp: "000111",
      iv: "abc",
      Authorization: "Bearer synthetic",
      recoveryCode: "synthetic",
    });
    const [rec] = cap.records;
    expect(rec).toBeDefined();
    expect(rec!.event).toBe("user.unlock");
    expect(rec!.level).toBe("info");
    expect(rec!.context).toMatchObject({ userId: "u_123", count: 3, ok: true });
    for (const k of ["password", "masterPassphrase", "apiToken", "cvv", "cardNumber", "userPin", "otp", "iv", "Authorization", "recoveryCode"]) {
      expect(rec!.context[k]).toBe("[REDACTED]");
    }
    assertNoLeaks(cap.text());
    expect(cap.text()).not.toContain("synthetic-pass");
    expect(cap.text()).not.toContain("Hunter2Pass");
    expect(cap.text()).not.toContain("Bearer");
  });

  it("redacts values by pattern under innocuous keys and in the event name", () => {
    logger.warn(`event ${CANARY}`, {
      note: `contains ${CANARY} inside`,
      memo: `paid with ${TEST_CARD} today`,
      dashed: "4111-1111-1111-1111",
      numeric: 4111111111111111,
      jwtish: `x ${JWT} y`,
      digest: HEX,
      blob: B64,
      reference: "1234 5678 9012 3456",
      orderRef: "ORD-2024-0001",
      path: "/credentials/edit",
    });
    const ctx = cap.records[0]!.context;
    assertNoLeaks(cap.text());
    expect(cap.records[0]!.event).toBe("[REDACTED]");
    expect(ctx.memo).toBe("paid with [REDACTED:pan] today");
    expect(ctx.numeric).toBe("[REDACTED:pan]");
    expect(ctx.reference).toBe("1234 5678 9012 3456"); // not Luhn-valid → kept
    expect(ctx.orderRef).toBe("ORD-2024-0001");
    expect(ctx.path).toBe("/credentials/edit");
  });

  it("deep-redacts nested objects, arrays, Maps and Sets", () => {
    logger.error("nested", {
      level1: { level2: [{ safe: "visible", secret: CANARY }, { list: [TEST_CARD, "ok"] }] },
      map: new Map<string, unknown>([["token", "x"], ["n", CANARY]]),
      set: new Set([CANARY, "fine"]),
      bytes: new Uint8Array([1, 2, 3]),
    });
    const text = cap.text();
    assertNoLeaks(text);
    expect(text).toContain("visible");
    expect(text).toContain("fine");
    expect(text).toContain("[Binary 3 bytes]");
  });

  it("handles cycles and depth limits without throwing", () => {
    const a: Record<string, unknown> = { name: "a", note: CANARY };
    a.self = a;
    let deep: Record<string, unknown> = { leaf: CANARY };
    for (let i = 0; i < 50; i++) deep = { next: deep };
    expect(() => logger.info("cycle", { a, deep })).not.toThrow();
    const text = cap.text();
    assertNoLeaks(text);
    expect(text).toContain("[Circular]");
    expect(text).toContain("[MaxDepth]");
  });

  it("keeps shared (non-cyclic) references", () => {
    const shared = { label: "shared" };
    logger.info("shared", { x: shared, y: shared });
    expect(cap.records[0]!.context).toEqual({ x: { label: "shared" }, y: { label: "shared" } });
  });

  it("reduces Errors to name + redacted message, no stack outside development", () => {
    const err = new Error(`failed for ${CANARY} with card ${TEST_CARD}`);
    const wrapped = new TypeError("outer", { cause: err });
    logger.error("op.failed", { err: wrapped, plain: new Error("Disk full") });
    const ctx = cap.records[0]!.context as Record<string, Record<string, unknown>>;
    assertNoLeaks(cap.text());
    expect(ctx.err!.name).toBe("TypeError");
    expect(ctx.err!.message).toBe("outer");
    expect(ctx.err!.stack).toBeUndefined();
    expect(ctx.plain).toEqual({ name: "Error", message: "Disk full" });
    expect(cap.text()).not.toMatch(/\bat .*\.test\.ts/);
  });

  it("never throws on hostile input (throwing getters, failing sinks)", () => {
    const hostile = {};
    Object.defineProperty(hostile, "boom", { enumerable: true, get: () => { throw new Error(CANARY); } });
    expect(() => logger.info("hostile", { hostile })).not.toThrow();
    assertNoLeaks(cap.text());

    const prev = setLogSink(() => { throw new Error("sink down"); });
    expect(() => logger.error("x")).not.toThrow();
    setLogSink(prev);
  });

  it("child loggers merge (redacted) bindings", () => {
    const child = createLogger({ route: "/api/x" }).child({ sessionId: "sess-plain-synthetic", requestId: "r1" });
    child.debug("hit", { extra: 1 });
    expect(cap.records[0]!.context).toEqual({ route: "/api/x", sessionId: "[REDACTED]", requestId: "r1", extra: 1 });
  });

  it("truncates very long strings", () => {
    logger.info("long", { s: "a ".repeat(5000) });
    expect(String(cap.records[0]!.context.s).length).toBeLessThan(2100);
  });
});

describe("log level threshold", () => {
  const original = process.env.PV_LOG_LEVEL;
  afterEach(() => {
    if (original === undefined) delete process.env.PV_LOG_LEVEL;
    else process.env.PV_LOG_LEVEL = original;
  });

  it("reads PV_LOG_LEVEL and defaults to info", () => {
    cap.restore();
    delete process.env.PV_LOG_LEVEL;
    expect(getLogLevel()).toBe("info");
    process.env.PV_LOG_LEVEL = "warn";
    expect(getLogLevel()).toBe("warn");
    process.env.PV_LOG_LEVEL = "bogus";
    expect(getLogLevel()).toBe("info");
  });

  it("filters records below the threshold", () => {
    cap.restore();
    cap = captureLogs({ level: "warn" });
    logger.debug("d");
    logger.info("i");
    logger.warn("w");
    logger.error("e");
    expect(cap.records.map((r) => r.event)).toEqual(["w", "e"]);
  });
});

describe("console sink", () => {
  it("writes JSON lines without secrets", () => {
    cap.restore();
    const spy = jest.spyOn(console, "log").mockImplementation(() => undefined);
    const prevLevel = process.env.PV_LOG_LEVEL;
    process.env.PV_LOG_LEVEL = "info";
    try {
      logger.info("console.test", { password: CANARY, ok: 1 });
      expect(spy).toHaveBeenCalledTimes(1);
      const line = String(spy.mock.calls[0]![0]);
      expect(JSON.parse(line)).toMatchObject({ level: "info", event: "console.test", context: { ok: 1 } });
      expect(line).not.toContain("CANARY");
    } finally {
      spy.mockRestore();
      if (prevLevel === undefined) delete process.env.PV_LOG_LEVEL;
      else process.env.PV_LOG_LEVEL = prevLevel;
    }
  });
});

describe("redaction primitives", () => {
  it("classifies key names", () => {
    for (const k of ["password", "PASSWORD_HASH", "privateKey", "x-session-id", "Cookie", "nonce", "salt", "ciphertext", "plaintext", "aadhaarNo", "iban", "accountNumber", "otp_code", "pin", "pan", "ivBytes"]) {
      expect(isSensitiveKey(k)).toBe(true);
    }
    for (const k of ["userId", "mapping", "activity", "count", "event", "spinner", "company"]) {
      expect(isSensitiveKey(k)).toBe(false);
    }
  });

  it("redact() is total", () => {
    expect(redact(null)).toBeNull();
    expect(redact(undefined)).toBeUndefined();
    expect(redact(() => 1)).toBe("[Function]");
    expect(redact(new Date("2026-01-02T00:00:00Z"))).toBe("2026-01-02T00:00:00.000Z");
    expect(redactString(`prefix ${CANARY}`)).toBe("[REDACTED]");
  });
});

// CR-08 / SEC-06: secrets WITHOUT the CANARY marker, so key- and pattern-based redaction is proven
// on its own (the CANARY short-circuit cannot make these pass).
const PLAIN_PW = "Hunter2Pass";
const KEY_128_B64 = "q83vEjRWeJq83vEjRWeJqw=="; // 16 bytes, padded base64
const KEY_256_B64URL = "3q2-7wABAgMEBQYHCAkKCwwNDg8QERITFBUWFxgZGho"; // 32 bytes, base64url
const DSN = "postgres://app:S3cr3tPw@db:5432/x";

describe("redaction without canary markers", () => {
  it("never emits plain synthetic secrets under innocuous keys or in free text", () => {
    logger.error("db.connect.failed", {
      url: DSN,
      link: "https://u:p4ssw0rd@example.test/path",
      note: `login failed password=${PLAIN_PW} retry`,
      cfg: `pwd: ${PLAIN_PW}`,
      json: `{"secret": "${PLAIN_PW}"}`,
      query: `/cb?token=${PLAIN_PW}&state=ok`,
      header: "Bearer abc123def456ghi789",
      shortBearer: "bearer x1",
      basic: "Basic dXNlcjpTM2NyM3RQdw==",
      k128: KEY_128_B64,
      k256: `key is ${KEY_256_B64URL}.`,
      dotted: "4111.1111.1111.1111",
      aadhaarGrouped: "2345 6789 0123",
      aadhaarPlain: "234567890123",
      refNumber: 234567890123,
    });
    const text = cap.text();
    for (const leak of [PLAIN_PW, "S3cr3tPw", "app:S3cr3tPw", "p4ssw0rd", "abc123def456ghi789", "x1\"", "dXNlcjpTM2NyM3RQdw", KEY_128_B64, "q83vEjRWeJq83vEjRWeJqw", KEY_256_B64URL, "4111.1111.1111.1111", "2345 6789 0123", "234567890123"]) {
      expect(text).not.toContain(leak);
    }
    const ctx = cap.records[0]!.context;
    expect(ctx.url).toBe("postgres://[REDACTED]@db:5432/x");
    expect(ctx.link).toBe("https://[REDACTED]@example.test/path");
    expect(ctx.note).toBe("login failed password=[REDACTED] retry");
    expect(ctx.query).toBe("/cb?token=[REDACTED]&state=ok");
    expect(ctx.header).toBe("Bearer [REDACTED]");
    expect(ctx.basic).toBe("Basic [REDACTED]");
    expect(ctx.dotted).toBe("[REDACTED:pan]");
    expect(ctx.refNumber).toBe("[REDACTED:id]");
    expect(redactString("id 2345 6789 0123 ok")).toBe("id [REDACTED:id] ok");
    expect(redactString("id 2345-6789-0123")).toBe("id [REDACTED:id]");
    expect(redactString("id 234567890123")).toBe("id [REDACTED:id]");
    expect(redactString(KEY_128_B64)).toBe("[REDACTED:blob]");
  });

  it("redacts the extended key names (whole word or segment)", () => {
    const keys = ["pwd", "pass", "passwd", "auth", "authHeader", "seed", "seedPhrase", "mnemonic", "body", "requestBody", "payload", "email", "userEmail", "phone", "phoneNumber", "mobile", "dob", "userDob", "masterPw", "dek", "kek", "jwt", "decryptedNote"];
    logger.info("keys", Object.fromEntries(keys.map((k) => [k, `${PLAIN_PW}-${k}`])));
    const ctx = cap.records[0]!.context;
    for (const k of keys) expect(ctx[k]).toBe("[REDACTED]");
    expect(cap.text()).not.toContain(PLAIN_PW);
  });

  it("does not over-redact ordinary keys and values", () => {
    for (const k of ["author", "bypass", "passive", "compass", "seeded", "antibody", "nobody", "adobe", "authority", "status", "contentType"]) {
      expect(isSensitiveKey(k)).toBe(false);
    }
    const keep = ["Basic plan", "/credentials/edit", "user.unlock", "ORD-2024-0001", "1234 5678 9012 3456", "2026-11-26T10:00:00.000Z", "v1.2.3", "snake_case_identifier_long_name", "123456789012"];
    for (const v of keep) expect(redactString(v)).toBe(v);
  });

  it("redacts quoted input echoed in driver error messages; prod drops driver messages", () => {
    const driverErr = Object.assign(new Error(`invalid input syntax for type integer: "${PLAIN_PW}"`), {
      name: "error",
      code: "22P02",
      detail: `Key (email)=(${PLAIN_PW}@example.test)`,
    });
    expect(redactErrorMessage(`bad value '${PLAIN_PW}'`)).toBe("bad value '[REDACTED]'");

    // test env: message kept but quoted value redacted; detail never read.
    logger.error("db.failed", { err: new Error("wrapped", { cause: driverErr }) });
    const testText = cap.text();
    expect(testText).not.toContain(PLAIN_PW);
    expect(testText).toContain('invalid input syntax for type integer: \\"[REDACTED]\\"');
    expect(testText).toContain('"code":"22P02"');

    const prevEnv = process.env.NODE_ENV;
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    try {
      logger.error("db.failed.prod", { err: driverErr, other: new Error(`unknown "${PLAIN_PW}" failure`) });
    } finally {
      (process.env as Record<string, string | undefined>).NODE_ENV = prevEnv;
    }
    const prod = cap.records[1]!.context as Record<string, Record<string, unknown>>;
    expect(prod.err).toEqual({ name: "error", code: "22P02" });
    expect(prod.other).toEqual({ name: "Error", message: 'unknown "[REDACTED]" failure' });
    expect(cap.text()).not.toContain(PLAIN_PW);
  });
});

describe("public barrel (CR-18)", () => {
  it("does not expose sink or level overrides or capture helpers", () => {
    const exported = Object.keys(loggingBarrel);
    for (const name of ["captureLogs", "setLogSink", "setLogLevelOverride"]) expect(exported).not.toContain(name);
  });
});
