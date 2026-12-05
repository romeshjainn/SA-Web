/**
 * NEW-3 (security re-verification 2026-11-26): redaction must be linear-time. Attacker-controlled
 * strings (paths, headers, bodies) reach the logger, so a super-linear value pattern would block
 * the event loop. Also SEC-06 remainder: scheme-less `user:pass@host` userinfo and dropped keys.
 * Synthetic data only.
 */
import { createLogger, redactString } from "@/core/logging";
import { captureLogs, type CapturedLogs } from "@/core/logging/testing";

const SIZE = 4096;
const fill = (unit: string) => unit.repeat(Math.ceil(SIZE / unit.length)).slice(0, SIZE);

/** One 4 KiB adversarial input per value pattern (each targets a backtracking shape). */
const ADVERSARIAL: Record<string, string> = {
  "dotted word boundaries (secret pair / URL scheme)": fill("a."),
  "dashed word boundaries": fill("a-"),
  "keyword prefix runs": fill("xpassword_"),
  "unterminated quoted secret values": fill('password="'),
  "repeated pair separators": fill("token: "),
  "URL scheme without userinfo": fill("a+b://"),
  "scheme-less userinfo candidates": fill("a:"),
  "JWT prefixes": fill("eyJ-"),
  "JWT first segment only": `eyJ${fill("A").slice(3)}`,
  "digit/separator runs (card, Aadhaar)": fill("1 "),
  "hex run ending in a non-boundary": `${fill("a").slice(1)}g`,
  "base64 run with excess padding": `${fill("Ab1").slice(4)}===`,
  "Basic scheme repeats": fill("Basic "),
  "Bearer repeats": fill("Bearer "),
  "quoted-looking input": fill("'\""),
};

function time(fn: () => void): number {
  const start = performance.now();
  fn();
  return performance.now() - start;
}

describe("redaction is linear-time (NEW-3)", () => {
  let cap: CapturedLogs;
  beforeEach(() => {
    cap = captureLogs();
  });
  afterEach(() => {
    cap.restore();
  });

  it.each(Object.entries(ADVERSARIAL))("100 fields of 4 KiB '%s' log in < 200 ms total", (_name, input) => {
    const log = createLogger();
    const context: Record<string, string> = {};
    for (let i = 0; i < 100; i++) context[`field${i}`] = input;
    log.warn("redos.probe", context); // warm-up (JIT), not timed
    const ms = time(() => log.warn("redos.probe", context));
    expect(ms).toBeLessThan(200);
  });

  it("100 fields mixing every adversarial input log in < 200 ms total", () => {
    const inputs = Object.values(ADVERSARIAL);
    const context: Record<string, string> = {};
    for (let i = 0; i < 100; i++) context[`field${i}`] = inputs[i % inputs.length] ?? "";
    const log = createLogger();
    log.warn("redos.probe", context);
    const ms = time(() => log.warn("redos.probe", context));
    expect(ms).toBeLessThan(200);
  });

  it("scanning cost does not grow with input length beyond the cap (64 KiB ≈ 4 KiB)", () => {
    const small = fill("a.");
    const big = "a.".repeat(32 * 1024);
    redactString(big, 1 << 20); // warm-up
    const tSmall = time(() => {
      for (let i = 0; i < 20; i++) redactString(small, 1 << 20);
    });
    const tBig = time(() => {
      for (let i = 0; i < 20; i++) redactString(big, 1 << 20);
    });
    // Even with a huge maxLength option the scanned window is hard-capped.
    expect(tBig).toBeLessThan(Math.max(tSmall * 8, 50));
  });

  it("long strings are truncated before scanning but secrets near the cut are still redacted", () => {
    const out = redactString(`${"x".repeat(2040)} password=Hunter2Pass and more`, 2048);
    expect(out).not.toContain("Hunter2Pass");
    expect(out.endsWith("…[truncated]")).toBe(true);
    expect(out.length).toBeLessThanOrEqual(2048 + "…[truncated]".length);
  });
});

describe("SEC-06 remainder", () => {
  let cap: CapturedLogs;
  beforeEach(() => {
    cap = captureLogs();
  });
  afterEach(() => {
    cap.restore();
  });

  it.each([
    ["vault:Hunter2Pass@db.example.test", "db.example.test"],
    ["connect to admin:Hunter2Pass@10.0.0.5:5432 failed", "10.0.0.5:5432 failed"],
    ["postgres://vault:Hunter2Pass@db.example.test/x", "postgres://[REDACTED]@db.example.test/x"],
  ])("redacts userinfo without a scheme: %s", (input, kept) => {
    const out = redactString(input);
    expect(out).not.toContain("Hunter2Pass");
    expect(out).toContain(kept);
  });

  it("keeps ordinary e-mail-free text and times readable", () => {
    expect(redactString("meeting at 10:30 in room 4")).toBe("meeting at 10:30 in room 4");
  });

  it("does not redact content/text/value keys globally (documented caller rule instead)", () => {
    createLogger().info("evt", { contentType: "application/json", text: "hello", value: 3 });
    expect(cap.records[0]?.context).toEqual({ contentType: "application/json", text: "hello", value: 3 });
  });

  it.each(["plaintext", "decrypted", "record", "fields", "Record", "FIELDS"])(
    "drops a context key named %s entirely (at any depth)",
    (key) => {
      createLogger({ [key]: "bound Hunter2Pass" }).info("evt", {
        [key]: { note: "Hunter2Pass" },
        nested: { [key]: "Hunter2Pass", keep: 1 },
        recordId: "r-1",
      });
      const ctx = cap.records[0]?.context;
      expect(ctx).toEqual({ nested: { keep: 1 }, recordId: "r-1" });
      expect(cap.text()).not.toContain("Hunter2Pass");
    },
  );
});
