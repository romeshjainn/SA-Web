/**
 * Security response headers (docs/SECURITY_PRINCIPLES.md "Web hardening baseline").
 *
 * Pure functions: no Next.js imports, no globals, so they are unit-testable and usable from
 * `src/proxy.ts`. The nonce is generated per request by the proxy (`generateNonce`).
 */

export interface SecurityHeaderOptions {
  /** Per-request CSP nonce (base64). Must be unique and unpredictable for every request. */
  nonce: string;
  /** Development adds 'unsafe-eval' (React dev tooling) and drops HTTPS-only directives. */
  isDev: boolean;
}

export type HeaderMap = Record<string, string>;

const NONCE_BYTES = 16;
const NONCE_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;

/** 16 bytes from the platform CSPRNG, base64-encoded. Works in Node and edge runtimes. */
export function generateNonce(): string {
  const bytes = new Uint8Array(NONCE_BYTES);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

export function buildContentSecurityPolicy({ nonce, isDev }: SecurityHeaderOptions): string {
  if (!NONCE_PATTERN.test(nonce)) {
    throw new Error("Invalid CSP nonce");
  }
  const directives: string[] = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' 'wasm-unsafe-eval'${isDev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' 'nonce-${nonce}'`,
    // Tradeoff: React renders `style={...}` props as inline style attributes, which CSP treats
    // as inline styles. 'unsafe-inline' is scoped to attributes only (style-src-attr); <style>
    // elements still need the nonce. Style attributes cannot execute script, so the residual
    // risk is CSS-based UI redressing, which requires an HTML injection that CSP/escaping
    // already constrain.
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    "connect-src 'self'",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "media-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ];
  if (!isDev) directives.push("upgrade-insecure-requests");
  return directives.join("; ");
}

const PERMISSIONS_POLICY = [
  "camera=(self)",
  "microphone=()",
  "geolocation=()",
  "payment=()",
  "usb=()",
  "serial=()",
  "bluetooth=()",
  "hid=()",
  "midi=()",
  "magnetometer=()",
  "gyroscope=()",
  "accelerometer=()",
  "display-capture=()",
  "browsing-topics=()",
].join(", ");

/** Headers applied to every response (pages and API), excluding CSP. */
export function buildBaseSecurityHeaders({ isDev }: Pick<SecurityHeaderOptions, "isDev">): HeaderMap {
  const headers: HeaderMap = {
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Resource-Policy": "same-origin",
    "Permissions-Policy": PERMISSIONS_POLICY,
  };
  if (!isDev) headers["Strict-Transport-Security"] = "max-age=63072000; includeSubDomains";
  return headers;
}

/** Full header set for HTML/RSC responses. */
export function buildSecurityHeaders(options: SecurityHeaderOptions): HeaderMap {
  return {
    ...buildBaseSecurityHeaders(options),
    "Content-Security-Policy": buildContentSecurityPolicy(options),
  };
}

/**
 * CSP for `/api/*` responses (JSON, and the HTML 404 for unknown API routes): nothing may load,
 * nothing may frame it. API responses never need scripts, styles or subresources.
 */
export const API_CONTENT_SECURITY_POLICY = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'";

/** Header set for `/api/*` responses: base headers, a deny-all CSP and no caching of data. */
export function buildApiSecurityHeaders({ isDev }: Pick<SecurityHeaderOptions, "isDev">): HeaderMap {
  return {
    ...buildBaseSecurityHeaders({ isDev }),
    "Content-Security-Policy": API_CONTENT_SECURITY_POLICY,
    "Cache-Control": "no-store",
  };
}
