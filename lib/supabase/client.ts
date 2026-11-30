import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/lib/supabase/database.types";
import { authCookieOptions, getPublicEnv } from "@/lib/supabase/env";

export function createClient() {
  const env = getPublicEnv();
  return createBrowserClient<Database>(env.supabaseUrl, env.supabaseAnonKey, { cookieOptions: authCookieOptions(env) });
}
