import type { BankId } from "@/lib/types";
import { cardTiers } from "@/lib/cards";
import { detectCardNetwork, normalizeCardExpiry, validateCardExpiry, validateCardNumber } from "@/lib/validation/card";

export type CardScan = {
  number?: string;
  expiry?: string;
  holder?: string;
  bank?: BankId;
  tier?: string;
};

const LOOKALIKES: Record<string, string> = { O: "0", o: "0", Q: "0", D: "0", I: "1", l: "1", "|": "1", i: "1", Z: "2", S: "5", s: "5", B: "8" };

const BANK_PATTERNS: [BankId, RegExp][] = [
  ["hdfc", /\bHDFC\b/i],
  ["sbi", /\bSBI\b|\bstate bank of india\b/i],
  ["icici", /\bICICI\b/i],
  ["axis", /\bAXIS\b/i],
  ["kotak", /\bKOTAK\b/i],
];

const NOT_A_NAME =
  /\b(BANK|CARD|CREDIT|DEBIT|VISA|MASTERCARD|MAESTRO|RUPAY|AMEX|AMERICAN|EXPRESS|VALID|THRU|FROM|MONTH|YEAR|EXPIRY|EXPIRES|UNTIL|GOOD|MEMBER|SINCE|PLATINUM|GOLD|CLASSIC|SIGNATURE|SELECT|BUSINESS|INFINITE|WORLD|TITANIUM|REWARDS|ELECTRONIC|INDIA|INTERNATIONAL|CUSTOMER|CARE|AUTHORI[SZ]ED|SECURITY|CODE|CVV|CVC|LIMITED|LTD|CONTACTLESS|STATE|HDFC|ICICI|AXIS|KOTAK|SBI|MAHINDRA)\b/;

function toDigits(token: string) {
  const digits = token.replace(/\D/g, "").length;
  if (digits * 2 < token.length) return null;
  const mapped = [...token].map((char) => LOOKALIKES[char] ?? char).join("");
  return /^\d+$/.test(mapped) ? mapped : null;
}

function isCardNumber(digits: string) {
  return detectCardNetwork(digits) !== null && validateCardNumber(digits) === null;
}

function firstCardNumber(groups: string[]) {
  for (let start = 0; start < groups.length; start++) {
    let digits = "";
    for (let end = start; end < groups.length && digits.length < 19; end++) {
      digits += groups[end];
      if (digits.length >= 15 && isCardNumber(digits)) return digits;
    }
  }
  return undefined;
}

function findNumber(lines: string[]) {
  const stacked: string[] = [];
  for (const line of lines) {
    const runs: string[][] = [[]];
    for (const token of line.split(/[\s.,\-–—]+/).filter(Boolean)) {
      const digits = toDigits(token);
      if (digits) runs[runs.length - 1].push(digits);
      else runs.push([]);
    }
    for (const run of runs) {
      const found = firstCardNumber(run);
      if (found) return found;
    }
    const filled = runs.filter((run) => run.length > 0);
    if (filled.length === 1 && filled[0].every((group) => group.length === 4)) stacked.push(...filled[0]);
  }
  for (let start = 0; start + 4 <= stacked.length; start++) {
    const digits = stacked.slice(start, start + 4).join("");
    if (isCardNumber(digits)) return digits;
  }
  return undefined;
}

function sortableExpiry(expiry: string) {
  return expiry.slice(3) + expiry.slice(0, 2);
}

function findExpiry(text: string, today?: string) {
  const found: string[] = [];
  for (const match of text.matchAll(/(?<![\d/])(0[1-9]|1[0-2])\s?[/|\\]\s?(20\d{2}|\d{2})(?![\d/])/g)) {
    const expiry = normalizeCardExpiry(`${match[1]}/${match[2]}`);
    if (expiry && validateCardExpiry(expiry, today ? { today } : {}) === null) found.push(expiry);
  }
  return found.sort((a, b) => sortableExpiry(b).localeCompare(sortableExpiry(a)))[0];
}

function findHolder(lines: string[]) {
  return lines
    .map((line) => line.replace(/^[^A-Z]+|[^A-Z]+$/g, "").replace(/\s+/g, " "))
    .find((line) => /^[A-Z]+(?:[ .']+[A-Z]+){1,3}$/.test(line) && line.length >= 7 && line.length <= 26 && /[A-Z]{3}/.test(line) && !NOT_A_NAME.test(line));
}

export function parseCardText(text: string, today?: string): CardScan {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  return {
    number: findNumber(lines),
    expiry: findExpiry(text, today),
    holder: findHolder(lines),
    bank: BANK_PATTERNS.find(([, pattern]) => pattern.test(text))?.[0],
    tier: cardTiers.find((tier) => new RegExp(`\\b${tier}\\b`, "i").test(text)),
  };
}

const AGREEING_READS = 2;

export function agreedScan(reads: CardScan[]): CardScan {
  function agreed<Key extends keyof CardScan>(key: Key): CardScan[Key] {
    const counts = new Map<CardScan[Key], number>();
    for (const read of reads) if (read[key]) counts.set(read[key], (counts.get(read[key]) ?? 0) + 1);
    const [best] = [...counts].sort((a, b) => b[1] - a[1]);
    return best && best[1] >= AGREEING_READS ? best[0] : undefined;
  }
  return { number: agreed("number"), expiry: agreed("expiry"), holder: agreed("holder"), bank: agreed("bank"), tier: agreed("tier") };
}
