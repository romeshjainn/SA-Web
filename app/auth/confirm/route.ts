import { NextResponse, type NextRequest } from "next/server";
import { LINK_INVALID_PATH, destinationAfterVerify } from "@/lib/auth/callback";
import { confirmQuerySchema } from "@/lib/auth/schemas";
import { createClient } from "@/lib/supabase/server";

function redirectTo(request: NextRequest, path: string) {
  const response = NextResponse.redirect(new URL(path, request.nextUrl.origin));
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}

export async function GET(request: NextRequest) {
  const parsed = confirmQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) return redirectTo(request, LINK_INVALID_PATH);

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ type: parsed.data.type, token_hash: parsed.data.token_hash });
  if (error) return redirectTo(request, LINK_INVALID_PATH);

  return redirectTo(request, destinationAfterVerify(parsed.data.type, parsed.data.next));
}
