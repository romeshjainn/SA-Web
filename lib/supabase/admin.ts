import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { getPublicEnv } from "@/lib/supabase/env";
import { getServerEnv } from "@/lib/supabase/server-env";

export function createAdminClient() {
  const { supabaseUrl } = getPublicEnv();
  const { serviceRoleKey } = getServerEnv();

  return createClient<Database>(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
