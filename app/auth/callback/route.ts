import { NextResponse, type NextRequest } from "next/server";
import { LINK_INVALID_PATH } from "@/lib/auth/callback";
import { sanitizeNext } from "@/lib/auth/redirect";
import { callbackQuerySchema } from "@/lib/auth/schemas";
import { createClient } from "@/lib/supabase/server";

function redirectTo(request: NextRequest, path: string) {
  const response = NextResponse.redirect(new URL(path, request.nextUrl.origin));
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}

export async function GET(request: NextRequest) {
  const parsed = callbackQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) return redirectTo(request, LINK_INVALID_PATH);

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(parsed.data.code);
  if (error) return redirectTo(request, LINK_INVALID_PATH);

  const next = sanitizeNext(parsed.data.next, "/");
  return redirectTo(request, next);
}
