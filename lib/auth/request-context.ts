import { coarseDevice } from "@/lib/sharing/device";

export type HeaderReader = { get(name: string): string | null };

export type RequestContext = { device: string; approxLocation: string | null };

const CONTROL = /[\u0000-\u001f\u007f]/g;
const PLACE = /^[\p{L}\p{M}0-9 .'’()-]{1,48}$/u;
const COUNTRY = /^[A-Z]{2}$/;
const REGION = /^[A-Z0-9]{1,3}$/;
const UNKNOWN_COUNTRIES = new Set(["XX", "T1", "ZZ"]);

function decodePlace(raw: string | null): string | null {
  if (!raw) return null;
  let value = raw;
  try {
    value = decodeURIComponent(raw.replace(/\+/g, " "));
  } catch {
    return null;
  }
  value = value.replace(CONTROL, "").replace(/\s+/g, " ").trim();
  return PLACE.test(value) ? value : null;
}

function code(raw: string | null, pattern: RegExp): string | null {
  const value = raw?.trim().toUpperCase() ?? "";
  return pattern.test(value) ? value : null;
}

export function approxLocationFrom(headers: HeaderReader): string | null {
  const country = code(headers.get("x-vercel-ip-country") ?? headers.get("cf-ipcountry"), COUNTRY);
  if (!country || UNKNOWN_COUNTRIES.has(country)) return null;
  const city = decodePlace(headers.get("x-vercel-ip-city"));
  const region = code(headers.get("x-vercel-ip-country-region"), REGION);
  return [city, region, country].filter(Boolean).join(", ").slice(0, 80);
}

export function requestContextFrom(headers: HeaderReader): RequestContext {
  return { device: coarseDevice(headers.get("user-agent")).slice(0, 64), approxLocation: approxLocationFrom(headers) };
}
