const PLACEHOLDER_ORIGIN = "https://vault.invalid";
const MAX_LENGTH = 2048;
const UNSAFE_CHARACTERS = /[\u0000-\u001f\u007f\\]/;

const NON_DESTINATION_PREFIXES = ["/login", "/signup", "/forgot-password", "/auth", "/api"];

function matchesPrefix(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function sanitizeNext(raw: unknown, fallback = "/"): string {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > MAX_LENGTH) return fallback;
  if (!raw.startsWith("/") || raw.startsWith("//")) return fallback;
  if (UNSAFE_CHARACTERS.test(raw)) return fallback;

  let url: URL;
  try {
    url = new URL(raw, PLACEHOLDER_ORIGIN);
  } catch {
    return fallback;
  }
  if (url.origin !== PLACEHOLDER_ORIGIN) return fallback;
  if (url.pathname.startsWith("//")) return fallback;
  if (NON_DESTINATION_PREFIXES.some((prefix) => matchesPrefix(url.pathname.toLowerCase(), prefix))) return fallback;

  return `${url.pathname}${url.search}`;
}

export function loginPathFor(nextPath: string) {
  const next = sanitizeNext(nextPath, "/");
  return next === "/" ? "/login" : `/login?next=${encodeURIComponent(next)}`;
}
