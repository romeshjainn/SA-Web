import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { extractRulesBlock, generateRulesBlock, readSw, replaceRulesBlock, SW_FILE } from "./sw-source";

describe("sw.js rules block", () => {
  it("matches lib/pwa/sw-rules.ts (run with UPDATE_SW_RULES=1 to regenerate)", () => {
    const expected = generateRulesBlock();
    const sw = readSw();
    if (process.env.UPDATE_SW_RULES === "1") {
      writeFileSync(SW_FILE, replaceRulesBlock(sw, expected));
      return;
    }
    expect(extractRulesBlock(sw)).toBe(expected);
  });
});
