import { isBlank, type FieldMeta, type ValidateOptions, type ValidationError } from "@/lib/validation/types";

export const URL_MAX_LENGTH = 2048;

const SCHEME_WITH_SLASHES = /^([a-z][a-z0-9+.-]*):\/\//i;
const OPAQUE_SCHEME = /^(javascript|data|vbscript|file|blob|about|filesystem|mailto|tel|sms|ftp|ws|wss|chrome|intent):/i;
const UNSAFE_CHARS = /[\s\u0000-\u001f\u007f<>"`\\]/;
const HOST_LABEL = /^(?!-)[a-z0-9-]{1,63}(?<!-)$/;
const TLD = /^(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/;
const IPV4 = /^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/;

type UrlCheck = { url: string; error: null } | { url: null; error: string };

function checkUrl(raw: string): UrlCheck {
  const value = raw.trim();
  if (value.length > URL_MAX_LENGTH) return { url: null, error: `Links can't be longer than ${URL_MAX_LENGTH} characters` };
  if (UNSAFE_CHARS.test(value)) return { url: null, error: "Links can't contain spaces or special characters like < > \"" };

  const scheme = SCHEME_WITH_SLASHES.exec(value)?.[1]?.toLowerCase();
  if (scheme && scheme !== "http" && scheme !== "https") return { url: null, error: "Only http:// and https:// links are allowed" };
  if (!scheme && OPAQUE_SCHEME.test(value)) return { url: null, error: "Only http:// and https:// links are allowed" };
  if (!scheme && value.startsWith("//")) return { url: null, error: "Enter a link like example.com or https://example.com" };

  let parsed: URL;
  try {
    parsed = new URL(scheme ? value : `https://${value}`);
  } catch {
    return { url: null, error: "Enter a valid link, like example.com" };
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return { url: null, error: "Only http:// and https:// links are allowed" };
  if (parsed.username || parsed.password) return { url: null, error: "Remove the username or password from the link" };

  const host = parsed.hostname.toLowerCase();
  const validHost =
    host === "localhost" ||
    IPV4.test(host) ||
    (host.startsWith("[") && host.endsWith("]")) ||
    (host.split(".").length >= 2 && host.split(".").every((label) => HOST_LABEL.test(label)) && TLD.test(host.split(".").pop() ?? ""));
  if (!validHost) return { url: null, error: "Enter a valid link, like example.com" };

  const bare = parsed.pathname === "/" && !parsed.search && !parsed.hash && !/\/$/.test(value) ? parsed.href.slice(0, -1) : parsed.href;
  return { url: bare, error: null };
}

export function normalizeUrl(value: string) {
  if (isBlank(value)) return null;
  return checkUrl(value).url;
}

export function isSafeUrl(value: string) {
  return normalizeUrl(value) !== null;
}

export function validateUrl(value: string, { required = false }: ValidateOptions = {}): ValidationError {
  if (isBlank(value)) return required ? "Enter a link" : null;
  return checkUrl(value).error;
}

export const urlField: FieldMeta = {
  input: {
    type: "text",
    inputMode: "url",
    autoComplete: "url",
    autoCapitalize: "none",
    autoCorrect: "off",
    spellCheck: false,
    maxLength: URL_MAX_LENGTH,
    placeholder: "example.com",
  },
  hint: "http:// or https:// links only; https:// is added if you leave it out",
};
