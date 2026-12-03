import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@/lib/supabase/database.types";
import { authCookieOptions, getPublicEnv } from "@/lib/supabase/env";
import { decideProxy, isClientTransition, needsSession } from "@/lib/auth/routes";
import { classifyUserCheck } from "@/lib/auth/session-check";

const AUTH_TIMEOUT_MS = 8_000;
const AUTH_COOKIE_RE = /^sb-.+-auth-token(?:\.\d+)?$/;
const NO_STORE = "private, no-cache, no-store, must-revalidate, max-age=0";

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve(null), ms);
    promise.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (!needsSession(pathname)) return NextResponse.next();

  const env = getPublicEnv();
  const hadAuthCookie = request.cookies.getAll().some(({ name }) => AUTH_COOKIE_RE.test(name));
  let response = NextResponse.next({ request });
  let authHeaders: Record<string, string> = {};

  const supabase = createServerClient<Database>(env.supabaseUrl, env.supabaseAnonKey, {
    cookieOptions: authCookieOptions(env),
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
        authHeaders = { ...authHeaders, ...headers };
        for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
      },
    },
  });

  if (hadAuthCookie && isClientTransition(request.method, pathname, request.headers)) {
    const verified = await withTimeout(supabase.auth.getClaims(), AUTH_TIMEOUT_MS).catch(() => null);
    if (verified && !verified.error && typeof verified.data?.claims?.sub === "string") return response;
  }

  const result = await withTimeout(supabase.auth.getUser(), AUTH_TIMEOUT_MS);
  const check = result ? classifyUserCheck(result.data.user, result.error) : "unavailable";
  let isAuthenticated = check === "valid";
  if (result && check === "unavailable") {
    const claims = await supabase.auth.getClaims();
    isAuthenticated = !claims.error && typeof claims.data?.claims?.sub === "string";
  }
  if (check === "revoked") await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
  const sessionEnded = check === "revoked" || (check === "missing" && hadAuthCookie);
  const decision = decideProxy({ pathname, search, isAuthenticated, sessionEnded });
  for (const [key, value] of Object.entries(authHeaders)) response.headers.set(key, value);

  const isServerAction = request.method === "POST" && request.headers.has("next-action");
  if (decision.type === "next" || (decision.type === "redirect" && isServerAction)) return response;

  const outgoing =
    decision.type === "redirect"
      ? NextResponse.redirect(new URL(decision.location, request.url))
      : NextResponse.json({ error: "unauthorized" }, { status: 401 });

  for (const cookie of response.cookies.getAll()) outgoing.cookies.set(cookie);
  for (const [key, value] of Object.entries(authHeaders)) outgoing.headers.set(key, value);
  outgoing.headers.set("Cache-Control", NO_STORE);
  return outgoing;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|ocr/|pdfjs/|ota/manifest.json|favicon.ico|sw.js|manifest.webmanifest|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|avif|woff2?|txt|webmanifest)$).*)",
  ],
};
