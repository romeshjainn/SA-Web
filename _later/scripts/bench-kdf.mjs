// Browser-based Argon2id benchmark (docs/security/KDF_BENCHMARKS.md). Runs hash-wasm's argon2id
// inside headless Chromium via Playwright, unthrottled and with CDP CPU throttling to emulate
// slower devices. Results are "measured on <this machine>" or "simulated (throttle Nx)".
// Usage: node scripts/bench-kdf.mjs [--runs 3]
import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";
import os from "node:os";

const runs = Number(process.argv[process.argv.indexOf("--runs") + 1]) || 3;
const lib = readFileSync("node_modules/hash-wasm/dist/argon2.umd.min.js", "utf8");
const configs = [
  { m: 19 * 1024, t: 2 },
  { m: 46 * 1024, t: 1 },
  { m: 46 * 1024, t: 2 },
  { m: 64 * 1024, t: 2 },
  { m: 64 * 1024, t: 3 },
  { m: 128 * 1024, t: 3 },
];
const throttles = [1, 4, 6];

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent("<!doctype html><title>kdf</title>");
await page.addScriptTag({ content: lib });
const cdp = await page.context().newCDPSession(page);
console.log(`# host: ${os.cpus()[0]?.model} x${os.cpus().length}, ${Math.round(os.totalmem() / 2 ** 30)} GiB, ${os.platform()} ${os.release()}`);
console.log(`# chromium ${browser.version()}, runs=${runs}, median ms`);
console.log("| m (MiB) | t | p | 1x (measured) | 4x (simulated) | 6x (simulated) |");
console.log("|---|---|---|---|---|---|");
for (const c of configs) {
  const row = [];
  for (const rate of throttles) {
    await cdp.send("Emulation.setCPUThrottlingRate", { rate });
    const times = await page.evaluate(async ({ m, t, runs }) => {
      const out = [];
      const salt = crypto.getRandomValues(new Uint8Array(16));
      for (let i = 0; i < runs; i++) {
        const s = performance.now();
        await hashwasm.argon2id({ password: "synthetic-bench-password", salt, parallelism: 1, iterations: t, memorySize: m, hashLength: 32, outputType: "binary" });
        out.push(performance.now() - s);
      }
      return out.sort((a, b) => a - b);
    }, { ...c, runs });
    row.push(Math.round(times[Math.floor(times.length / 2)]));
  }
  console.log(`| ${c.m / 1024} | ${c.t} | 1 | ${row.join(" | ")} |`);
}
await browser.close();
