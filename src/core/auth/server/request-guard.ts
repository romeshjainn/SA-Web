import "server-only";
import { isIP } from "node:net";
import { getServerConfig } from "@/core/config/server";
import { AppError } from "@/core/errors";

/**
 * CSRF / origin guard for every state-changing auth route (AUTH_DESIGN §4). Requires:
 * 1. `x-pv-csrf: 1` (a custom header forces a CORS preflight for any cross-site request);
 * 2. `Origin` equal to the app origin (PV_APP_ORIGIN, else the request URL's origin), or, when
 *    no Origin header is sent, `Sec-Fetch-Site: same-origin`. A present Sec-Fetch-Site other than
 *    `same-origin` is always rejected.
 * JSON-only bodies are enforced separately by `parseJsonBody` (415 otherwise).
 */
export function assertSameOriginMutation(request: Request): void {
  if (request.headers.get("x-pv-csrf") !== "1") throw new AppError("forbidden");
  const expected = getServerConfig().appOrigin ?? new URL(request.url).origin;
  const origin = request.headers.get("origin");
  const site = request.headers.get("sec-fetch-site");
  if (site !== null && site !== "same-origin") throw new AppError("forbidden");
  if (origin !== null) {
    if (origin !== expected) throw new AppError("forbidden");
    return;
  }
  if (site !== "same-origin") throw new AppError("forbidden");
}

/**
 * Client IP for rate limiting only (never stored in clear, never shown). With PV_TRUST_PROXY=1
 * the first X-Forwarded-For hop is used (only safe behind a proxy that overwrites the header);
 * otherwise, or if it is not a valid IP, every client shares the "unknown" bucket.
 */
export function clientIp(request: Request): string {
  if (!getServerConfig().trustProxy) return "unknown";
  const first = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
  return isIP(first) ? first.toLowerCase() : "unknown";
}
