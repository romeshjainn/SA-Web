import type { BankId } from "@/lib/types";
import type { TextRead } from "@/lib/card-scan/text-lines";
import { cardTiers } from "@/lib/cards";
import { detectCardNetwork, normalizeCardExpiry, validateCardExpiry, validateCardNumber } from "@/lib/validation/card";

export type CardScan = {
  number?: string;
  expiry?: string;
  holder?: string;
  bank?: BankId;
  tier?: string;
};

type NumberRead = { digits: string; probs: Float32Array[]; breaks: number[] };

type NumberTrack = { frames: number; logs: Float32Array[]; exact: Map<string, number> };

const BANK_PATTERNS: [BankId, RegExp][] = [
  ["hdfc", /\bHDFC/i],
  ["sbi", /\bSBI\b|state\s*bank\s*of\s*india/i],
  ["icici", /\bICICI/i],
  ["axis", /\bAXIS/i],
  ["kotak", /\bKOTAK/i],
];

const NOT_A_NAME =
  /BANK|CARD|CREDIT|DEBIT|VISA|MAESTRO|RUPAY|AMEX|AMERICAN|EXPRESS|VALID|THRU|\bFROM\b|MONTH|YEAR|EXPIR|UNTIL|\bGOOD\b|MEMBER|SINCE|PLATINUM|\bGOLD\b|CLASSIC|SIGNATURE|SELECT|BUSINESS|INFINITE|WORLD|TITANIUM|REWARD|ELECTRONIC|\bINDIA\b|INTERNATIONAL|CUSTOMER|\bCARE\b|AUTHORI[SZ]ED|SECURITY|\bCODE\b|\bCVV\b|\bCVC\b|LIMITED|\bLTD\b|CONTACTLESS|\bSTATE\b|HDFC|ICICI|AXIS|KOTAK|\bSBI\b|MAHINDRA|IDFC|\bFIRST\b|\bYES\b|\bUSE\b|\bONLY\b/;

const NUMBER_LENGTHS = [16, 15];
const SAME_CARD_DISTANCE = 4;
const MIN_MARGIN = 1.5;

function isCardNumber(digits: string) {
  return detectCardNetwork(digits) !== null && validateCardNumber(digits) === null;
}

function wellGrouped({ digits, breaks }: NumberRead) {
  return breaks.every((at) => (digits.length === 15 ? at === 4 || at === 10 : at % 4 === 0));
}

function plausibleStart(digits: string) {
  return detectCardNetwork(digits) !== null && digits.length === (detectCardNetwork(digits) === "amex" ? 15 : 16);
}

function tilt(reads: TextRead[]) {
  const angles = reads.filter((read) => read.box.width > read.box.height * 2.5).map((read) => read.box.angle);
  return angles.sort((a, b) => a - b)[angles.length >> 1] ?? 0;
}

function levelled(reads: TextRead[]) {
  const angle = tilt(reads);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return reads.map((read) => ({ read, u: read.box.x * cos + read.box.y * sin, v: read.box.y * cos - read.box.x * sin }));
}

export function textRows(reads: TextRead[]): TextRead[][] {
  const rows: { v: number; height: number; items: ReturnType<typeof levelled> }[] = [];
  for (const item of levelled(reads).sort((a, b) => a.v - b.v)) {
    const row = rows.find(
      (candidate) => Math.abs(candidate.v - item.v) < Math.min(candidate.height, item.read.box.height) * 0.5,
    );
    if (row) row.items.push(item);
    else rows.push({ v: item.v, height: item.read.box.height, items: [item] });
  }
  return rows.map((row) => row.items.sort((a, b) => a.u - b.u).map((item) => item.read));
}

function mostlyDigits(read: TextRead) {
  const letters = read.text.replace(/[^A-Za-z]/g, "").length;
  return read.digits.length >= 3 && letters <= Math.max(1, read.digits.length * 0.2) && (read.digits.length > 6 || !read.text.includes("/"));
}

function joined(reads: TextRead[]): NumberRead {
  const breaks: number[] = [];
  let length = 0;
  for (const read of reads) {
    if (length > 0) breaks.push(length);
    for (const at of read.breaks) if (at < read.digits.length) breaks.push(length + at);
    length += read.digits.length;
  }
  return { digits: reads.map((read) => read.digits).join(""), probs: reads.flatMap((read) => read.digitProbs), breaks };
}

function numberReads(reads: TextRead[]): NumberRead[] {
  const found: NumberRead[] = [];
  const add = (read: NumberRead) => {
    if (NUMBER_LENGTHS.includes(read.digits.length) && plausibleStart(read.digits) && wellGrouped(read)) found.push(read);
  };
  for (const row of textRows(reads)) {
    for (let start = 0; start < row.length; start++) {
      for (let end = start; end < Math.min(row.length, start + 5); end++) {
        if (!mostlyDigits(row[end])) break;
        add(joined(row.slice(start, end + 1)));
      }
    }
  }
  const groups = levelled(reads.filter((read) => mostlyDigits(read) && read.digits.length <= 6)).sort((a, b) => a.v - b.v);
  for (let start = 0; start < groups.length; start++) {
    const first = groups[start];
    const leftOf = (item: (typeof groups)[number]) => item.u - item.read.box.width / 2;
    const stack = groups.slice(start).filter((item) => Math.abs(leftOf(item) - leftOf(first)) < first.read.box.height * 1.2);
    for (const size of [3, 4]) {
      const lengths = stack.slice(0, size).map((item) => item.read.digits.length).join();
      if (lengths === "4,6,5" || lengths === "4,4,4,4") add(joined(stack.slice(0, size).map((item) => item.read)));
    }
  }
  return found;
}

function sortableExpiry(expiry: string) {
  return expiry.slice(3) + expiry.slice(0, 2);
}

function findExpiry(lines: string[], today?: string) {
  const found: string[] = [];
  for (const line of lines) {
    for (const match of line.matchAll(/(?<![\d/])(0[1-9]|1[0-2])\s*[/|\\]\s*(20\d{2}|\d{2})(?![\d/])/g)) {
      const expiry = normalizeCardExpiry(`${match[1]}/${match[2]}`);
      if (expiry && validateCardExpiry(expiry, today ? { today } : {}) === null) found.push(expiry);
    }
  }
  return found.sort((a, b) => sortableExpiry(b).localeCompare(sortableExpiry(a)))[0];
}

function findHolder(reads: TextRead[]) {
  return reads
    .filter((read) => read.confidence > 0.92)
    .map((read) => read.text.trim().replace(/\s+/g, " "))
    .find((line) => /^[A-Z]+(?:[ .']+[A-Z]+){1,3}$/.test(line) && line.length >= 6 && line.length <= 26 && /[A-Z]{3}/.test(line) && !NOT_A_NAME.test(line));
}

export class CardTally {
  private tracks: NumberTrack[] = [];
  private votes = { expiry: new Map<string, number>(), holder: new Map<string, number>(), bank: new Map<string, number>(), tier: new Map<string, number>() };
  frames = 0;

  constructor(private today?: string) {}

  add(reads: TextRead[]) {
    this.frames += 1;
    const touched = new Set<NumberTrack>();
    for (const read of numberReads(reads)) {
      const track = this.trackFor(read);
      if (touched.has(track)) continue;
      touched.add(track);
      track.frames += 1;
      read.probs.forEach((probs, position) => {
        for (let digit = 0; digit < 10; digit++) track.logs[position][digit] += Math.log(probs[digit] + 0.005);
      });
      if (isCardNumber(read.digits)) track.exact.set(read.digits, (track.exact.get(read.digits) ?? 0) + 1);
    }
    const lines = textRows(reads).map((row) => row.map((read) => read.text).join(" "));
    const text = lines.join("\n");
    this.vote("expiry", findExpiry([...reads.map((read) => read.text), ...lines], this.today));
    this.vote("holder", findHolder(reads));
    this.vote("bank", BANK_PATTERNS.find(([, pattern]) => pattern.test(text))?.[0]);
    this.vote("tier", cardTiers.find((tier) => new RegExp(`\\b${tier}\\b`, "i").test(text)));
  }

  sawDigits() {
    return this.tracks.some((track) => track.frames > 0);
  }

  result(): CardScan {
    return {
      number: this.agreedNumber(),
      expiry: this.agreed("expiry"),
      holder: this.agreed("holder"),
      bank: this.agreed("bank") as BankId | undefined,
      tier: this.agreed("tier"),
    };
  }

  private trackFor(read: NumberRead) {
    const near = this.tracks.find((track) => {
      if (track.logs.length !== read.digits.length) return false;
      const digits = fused(track);
      let distance = 0;
      for (let index = 0; index < digits.length; index++) if (digits[index] !== read.digits[index]) distance++;
      return distance <= SAME_CARD_DISTANCE;
    });
    if (near) return near;
    const track: NumberTrack = { frames: 0, logs: read.probs.map(() => new Float32Array(10)), exact: new Map() };
    this.tracks.push(track);
    return track;
  }

  private agreedNumber() {
    for (const track of [...this.tracks].sort((a, b) => b.frames - a.frames)) {
      const digits = fused(track);
      if (!isCardNumber(digits)) continue;
      const exact = track.exact.get(digits) ?? 0;
      const rivals = [...track.exact].filter(([other]) => other !== digits).reduce((sum, [, count]) => sum + count, 0);
      if (exact >= 2 && rivals === 0 && weakest(track) > MIN_MARGIN) return digits;
      if (track.frames >= 4 && exact > rivals && weakest(track) > MIN_MARGIN * 2) return digits;
    }
    return undefined;
  }

  private vote(key: keyof CardTally["votes"], value: string | undefined) {
    if (value) this.votes[key].set(value, (this.votes[key].get(value) ?? 0) + 1);
  }

  private agreed(key: keyof CardTally["votes"]) {
    const [best, second] = [...this.votes[key]].sort((a, b) => b[1] - a[1]);
    return best && best[1] >= 2 && best[1] > (second?.[1] ?? 0) ? best[0] : undefined;
  }
}

function fused(track: NumberTrack) {
  return track.logs.map((logs) => logs.indexOf(Math.max(...logs))).join("");
}

function weakest(track: NumberTrack) {
  return Math.min(
    ...track.logs.map((logs) => {
      const [first, second] = [...logs].sort((a, b) => b - a);
      return first - second;
    }),
  );
}
