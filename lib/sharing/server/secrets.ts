import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export function timingSafeEqualString(a: string, b: string): boolean {
  const left = createHash("sha256").update(a, "utf8").digest();
  const right = createHash("sha256").update(b, "utf8").digest();
  return timingSafeEqual(left, right) && a.length === b.length;
}

export function bearerMatches(authorization: string | null, secret: string): boolean {
  if (!authorization || !secret) return false;
  const match = /^Bearer ([^\s]+)$/.exec(authorization.trim());
  return timingSafeEqualString(match?.[1] ?? "", secret) && Boolean(match);
}

const IPV4 = /^(?:\d{1,3}\.){3}\d{1,3}$/;
const IPV6 = /^[0-9a-f:.]+$/i;

function normalizeIp(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let value = raw.trim();
  const bracketed = /^\[([^\]]+)\](?::\d+)?$/.exec(value);
  if (bracketed) value = bracketed[1];
  else if (/^[\d.]+:\d+$/.test(value)) value = value.slice(0, value.lastIndexOf(":"));
  value = value.toLowerCase();
  if (value.startsWith("::ffff:") && IPV4.test(value.slice(7))) value = value.slice(7);
  if (IPV4.test(value) || (value.includes(":") && IPV6.test(value) && value.length <= 45)) return value;
  return null;
}

export function clientIpFrom(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0];
  return normalizeIp(forwarded) ?? normalizeIp(headers.get("x-real-ip")) ?? "unknown";
}

function ipv6Prefix64(ip: string): string | null {
  if (ip.includes(".")) return null;
  const halves = ip.split("::");
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(":") : [];
  const tail = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const missing = 8 - head.length - tail.length;
  if (missing < 0 || (halves.length === 1 && missing !== 0)) return null;
  const groups = [...head, ...Array<string>(missing).fill("0"), ...tail];
  if (!groups.every((group) => /^[0-9a-f]{1,4}$/.test(group))) return null;
  return `${groups.slice(0, 4).map((group) => group.replace(/^0+(?=.)/, "")).join(":")}::/64`;
}

export function rateLimitSubject(ip: string): string {
  return ip.includes(":") ? (ipv6Prefix64(ip) ?? ip) : ip;
}

export function hashClientIp(salt: string, ip: string): string {
  return createHmac("sha256", salt).update(rateLimitSubject(ip), "utf8").digest("hex");
}
