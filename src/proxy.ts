import { NextResponse, type NextRequest } from "next/server";
import {
  buildApiSecurityHeaders,
  buildSecurityHeaders,
  generateNonce,
} from "@/core/security/headers";

/** `/api` and everything below it; the API branch never renders scripts. */
function isApiPath(pathname: string): boolean {
  return pathname === "/api" || pathname.startsWith("/api/");
}

/**
 * Next.js 16 Proxy (formerly middleware). Every page response gets a fresh CSP nonce; Next.js
 * reads it from the request `Content-Security-Policy` header and applies it to its own scripts.
 * `/api/*` responses (including unknown API routes and their 404s) get a deny-all CSP, the other
 * security headers and `Cache-Control: no-store`.
 */
export function proxy(request: NextRequest) {
  const isDev = process.env.NODE_ENV === "development";

  if (isApiPath(request.nextUrl.pathname)) {
    const response = NextResponse.next();
    for (const [name, value] of Object.entries(buildApiSecurityHeaders({ isDev }))) {
      response.headers.set(name, value);
    }
    return response;
  }

  const nonce = generateNonce();
  const headers = buildSecurityHeaders({ nonce, isDev });
  const csp = headers["Content-Security-Policy"] ?? "";

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  for (const [name, value] of Object.entries(headers)) {
    response.headers.set(name, value);
  }
  return response;
}

export const config = {
  matcher: [
    // Everything except exactly: hashed build assets under `/_next/static/`, the image optimizer
    // endpoint `/_next/image`, and `/favicon.ico`. The exclusions are anchored so lookalike paths
    // (`/_next/staticX`, `/_next/image-evil`, `/favicon.icoX`, `/favicon.ico/x`) still get the
    // full header set (SEC-05).
    "/((?!_next/static/|_next/image$|favicon\\.ico$).*)",
  ],
};
