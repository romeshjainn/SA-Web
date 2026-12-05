import "server-only";
import { errorResponse, toAppError } from "@/core/errors";
import { logger } from "@/core/logging";
import { AuthHttpError } from "./errors";

/** Max JSON body for auth routes (envelopes and keys are small). */
export const AUTH_BODY_LIMIT = 8 * 1024;

const BASE_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
} as const;

/** JSON (or empty 204) response, never cached, with optional Set-Cookie values. */
export function jsonResponse(data: unknown, init: { status?: number; cookies?: string[] } = {}): Response {
  const status = init.status ?? 200;
  const headers = new Headers(BASE_HEADERS);
  for (const c of init.cookies ?? []) headers.append("set-cookie", c);
  if (status === 204) {
    headers.delete("content-type");
    return new Response(null, { status, headers });
  }
  return new Response(JSON.stringify(data), { status, headers });
}

const log = logger.child({ module: "auth.http" });

/**
 * Wraps a Route Handler body: any error becomes the generic `{ error: { code, message } }` JSON
 * (never the input, never driver text). Unexpected errors are logged (redacted) with the route
 * name only; request bodies, keys, emails and tokens are never logged.
 */
export async function runAuthRoute(route: string, fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (err) {
    const appErr = toAppError(err);
    if (appErr.code === "internal") log.error("auth.internal_error", { route, err: appErr.cause ?? appErr });
    else log.info("auth.rejected", { route, code: appErr.code });
    const res = errorResponse(appErr);
    if (err instanceof AuthHttpError) for (const [k, v] of Object.entries(err.headers)) res.headers.set(k, v);
    return res;
  }
}

/** Service result → Response. */
export function respond(result: { status?: number; body?: unknown; cookies?: string[] }): Response {
  return jsonResponse(result.body ?? null, result);
}
