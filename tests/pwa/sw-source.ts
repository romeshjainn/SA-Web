import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import ts from "typescript";

export const RULES_SOURCE = fileURLToPath(new URL("../../lib/pwa/sw-rules.ts", import.meta.url));
export const SW_FILE = fileURLToPath(new URL("../../public/sw.js", import.meta.url));

export const BLOCK_START = "// <sw-rules> generated from lib/pwa/sw-rules.ts — kept identical by tests/pwa/sw-sync.test.ts\n";
export const BLOCK_END = "// </sw-rules>\n";

export function generateRulesBlock(): string {
  const source = readFileSync(RULES_SOURCE, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, removeComments: true },
  });
  return outputText
    .replace(/\r\n/g, "\n")
    .split("\n")
    .filter((line) => line.trim() !== "export {};")
    .map((line) => line.replace(/^export /, ""))
    .join("\n")
    .trim();
}

export function readSw(): string {
  return readFileSync(SW_FILE, "utf8").replace(/\r\n/g, "\n");
}

export function extractRulesBlock(sw: string): string {
  const start = sw.indexOf(BLOCK_START);
  const end = sw.indexOf(BLOCK_END);
  if (start === -1 || end === -1 || end < start) throw new Error("sw.js is missing the <sw-rules> markers");
  return sw.slice(start + BLOCK_START.length, end).trim();
}

export function replaceRulesBlock(sw: string, block: string): string {
  const start = sw.indexOf(BLOCK_START);
  const end = sw.indexOf(BLOCK_END);
  if (start === -1 || end === -1 || end < start) throw new Error("sw.js is missing the <sw-rules> markers");
  return sw.slice(0, start + BLOCK_START.length) + block + "\n" + sw.slice(end);
}
