import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@/lib/supabase/database.types";
import { authCookieOptions, getPublicEnv } from "@/lib/supabase/env";
import { decideProxy, needsSession } from "@/lib/auth/routes";
import { classifyUserCheck } from "@/lib/auth/session-check";

const NO_STORE = "private, no-cache, no-store, must-revalidate, max-age=0";

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (!needsSession(pathname)) return NextResponse.next();

  const env = getPublicEnv();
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

  const { data, error } = await supabase.auth.getUser();
  const check = classifyUserCheck(data.user, error);
  let isAuthenticated = check === "valid";
  if (check === "unavailable") {
    const claims = await supabase.auth.getClaims();
    isAuthenticated = !claims.error && typeof claims.data?.claims?.sub === "string";
  }
  if (check === "revoked") await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
  const decision = decideProxy({ pathname, search, isAuthenticated, sessionEnded: check === "revoked" });

  if (decision.type === "next") return response;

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
    "/((?!_next/static|_next/image|favicon.ico|sw.js|manifest.webmanifest|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|avif|woff2?|txt|webmanifest)$).*)",
  ],
};
