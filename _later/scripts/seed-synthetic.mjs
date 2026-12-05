#!/usr/bin/env node
/**
 * Deterministic SYNTHETIC data generator (skeleton).
 *
 * Usage: node scripts/seed-synthetic.mjs [--seed 42] [--count 5] [--out file.json]
 *
 * Produces JSON only. Every secret carries a `CANARY-SECRET-` prefix so leak scans
 * (logs, URLs, storage, server payloads) can find it. Card numbers are the publicly documented
 * network TEST numbers; IFSC/PAN-like values use reserved "SYNT"/"ZZZ" prefixes and are marked
 * SYNTHETIC. No real credentials, financial data or identity documents, ever.
 *
 * Real vault insertion (encrypt client-side, then persist through the data layer) is added
 * after Phase 04, once the crypto and vault modules exist.
 */
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

function parseArgs(argv) {
  const args = { seed: 42, count: 5, out: null };
  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i];
    const value = argv[i + 1];
    if (flag === "--seed" && value) { args.seed = Number.parseInt(value, 10); i += 1; }
    else if (flag === "--count" && value) { args.count = Number.parseInt(value, 10); i += 1; }
    else if (flag === "--out" && value) { args.out = value; i += 1; }
    else if (flag === "--help") {
      process.stdout.write("Usage: seed-synthetic.mjs [--seed N] [--count N] [--out file]\n");
      process.exit(0);
    } else {
      process.stderr.write(`Unknown argument: ${flag}\n`);
      process.exit(2);
    }
  }
  if (!Number.isInteger(args.seed) || !Number.isInteger(args.count) || args.count < 1) {
    process.stderr.write("--seed and --count must be integers (count >= 1)\n");
    process.exit(2);
  }
  return args;
}

/** mulberry32: small, fast, seedable PRNG. Not cryptographic; used for fixtures only. */
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const HEX = "0123456789abcdef";
const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const DIGITS = "0123456789";

function makeGen(seed) {
  const rand = mulberry32(seed);
  const int = (max) => Math.floor(rand() * max);
  const pick = (list) => list[int(list.length)];
  const chars = (alphabet, n) => Array.from({ length: n }, () => alphabet[int(alphabet.length)]).join("");
  return { int, pick, chars };
}

/** Publicly documented network TEST card numbers (not real accounts). */
const TEST_CARDS = [
  { network: "visa", number: "4111111111111111" },
  { network: "mastercard", number: "5555555555554444" },
  { network: "amex", number: "378282246310005" },
  { network: "discover", number: "6011111111111117" },
];

export function luhnValid(number) {
  let sum = 0;
  let double = false;
  for (let i = number.length - 1; i >= 0; i -= 1) {
    let d = Number(number[i]);
    if (double) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
    double = !double;
  }
  return number.length > 0 && sum % 10 === 0;
}

const SITES = ["example.com", "example.org", "example.net", "test.invalid", "demo.example"];
const NAMES = ["Asha Test", "Ravi Sample", "Meera Fixture", "Kabir Synthetic", "Lina Demo"];

export function generate({ seed, count }) {
  const g = makeGen(seed);
  const credentials = Array.from({ length: count }, (_, i) => ({
    id: `cred-${i + 1}`,
    site: g.pick(SITES),
    username: `user${g.chars(DIGITS, 4)}@example.com`,
    password: `CANARY-SECRET-${g.chars(HEX, 4)}`,
    synthetic: true,
  }));
  const cards = TEST_CARDS.map((card, i) => ({
    id: `card-${i + 1}`,
    network: card.network,
    number: card.number,
    holder: g.pick(NAMES),
    expiry: `${String(1 + g.int(12)).padStart(2, "0")}/${30 + g.int(5)}`,
    cvv: `CANARY-SECRET-${g.chars(HEX, 4)}`,
    note: "SYNTHETIC documented test card number",
    synthetic: true,
  }));
  const bankAccounts = Array.from({ length: count }, (_, i) => ({
    id: `bank-${i + 1}`,
    ifsc: `SYNT0${g.chars(DIGITS, 6)}`,
    accountNumber: `CANARY-SECRET-${g.chars(DIGITS, 8)}`,
    note: "SYNTHETIC IFSC-like value",
    synthetic: true,
  }));
  const identityDocuments = Array.from({ length: count }, (_, i) => ({
    id: `pan-${i + 1}`,
    kind: "PAN-like",
    value: `ZZZ${g.chars(UPPER, 2)}${g.chars(DIGITS, 4)}${g.chars(UPPER, 1)}`,
    holder: g.pick(NAMES),
    note: "SYNTHETIC PAN-like value (reserved ZZZ prefix)",
    synthetic: true,
  }));

  for (const card of cards) {
    if (!luhnValid(card.number)) throw new Error(`Test card failed Luhn check: ${card.id}`);
  }
  return { seed, generator: "seed-synthetic@1", synthetic: true, credentials, cards, bankAccounts, identityDocuments };
}

const isMain = Boolean(process.argv[1]) && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isMain) {
  const args = parseArgs(process.argv.slice(2));
  const json = `${JSON.stringify(generate(args), null, 2)}\n`;
  if (args.out) {
    writeFileSync(args.out, json, "utf8");
    process.stderr.write(`Wrote synthetic dataset (seed ${args.seed}) to ${args.out}\n`);
  } else {
    process.stdout.write(json);
  }
}
