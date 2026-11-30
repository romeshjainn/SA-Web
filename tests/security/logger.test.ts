import { describe, expect, it } from "vitest";
import { createLogger, redact, redactString, REDACTED, type LogLevel } from "@/lib/security/logger";

function capture() {
  const lines: { level: LogLevel; line: string }[] = [];
  const log = createLogger("test", (level, line) => lines.push({ level, line }));
  return { log, lines };
}

describe("redact", () => {
  it("redacts sensitive keys at any depth", () => {
    const out = redact({
      userId: "u1",
      password: "hunter2",
      nested: { masterPassword: "x", envelope: { iv: "a", ct: "b" }, wrapped_key: {}, count: 3 },
      headers: { authorization: "Bearer abc", cookie: "sb=1" },
    }) as Record<string, Record<string, unknown>>;
    expect(out.userId).toBe("u1");
    expect(out.password).toBe(REDACTED);
    expect(out.nested.masterPassword).toBe(REDACTED);
    expect(out.nested.envelope).toBe(REDACTED);
    expect(out.nested.wrapped_key).toBe(REDACTED);
    expect(out.nested.count).toBe(3);
    expect(out.headers.authorization).toBe(REDACTED);
    expect(out.headers.cookie).toBe(REDACTED);
  });

  it("scrubs secrets embedded in free text", () => {
    const jwt = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1In0.c2lnbmF0dXJl";
    const text = redactString(
      `token ${jwt} Bearer abc.def link https://x.test/s/AAAAAAAAAAAAAAAAAAAAAAAA#k=secretkey card 4111 1111 1111 1111 mail a@b.co`,
    );
    expect(text).not.toContain(jwt);
    expect(text).not.toContain("abc.def");
    expect(text).not.toContain("secretkey");
    expect(text).not.toContain("4111");
    expect(text).not.toContain("a@b.co");
    expect(text).not.toContain("AAAAAAAAAAAAAAAAAAAAAAAA");
  });

  it("never emits raw bytes and keeps errors generic", () => {
    expect(redact(new Uint8Array([1, 2, 3]))).toBe(REDACTED);
    const err = Object.assign(new Error("failed for 4111111111111111"), { digest: "123", code: "E1" });
    const out = redact(err) as Record<string, unknown>;
    expect(out.name).toBe("Error");
    expect(out.message).not.toContain("4111111111111111");
    expect(out.digest).toBe("123");
    expect(out).not.toHaveProperty("stack");
  });

  it("handles cycles via depth limit", () => {
    const a: Record<string, unknown> = { name: "a" };
    a.self = a;
    expect(() => JSON.stringify(redact(a))).not.toThrow();
  });
});

describe("createLogger", () => {
  it("writes structured JSON without secrets", () => {
    const { log, lines } = capture();
    log.error("share access failed", { shareId: "s1", token: "raw-token", error: new Error("boom") });
    expect(lines).toHaveLength(1);
    expect(lines[0].level).toBe("error");
    const entry = JSON.parse(lines[0].line);
    expect(entry.scope).toBe("test");
    expect(entry.msg).toBe("share access failed");
    expect(entry.ctx.shareId).toBe("s1");
    expect(entry.ctx.token).toBe(REDACTED);
    expect(lines[0].line).not.toContain("raw-token");
  });
});
