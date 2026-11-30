import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export type VaultOwner = { loginEmail: string; userId: string | null; passwordSetAt: string | null };

export async function getVaultOwner(): Promise<VaultOwner> {
  const admin = createAdminClient();
  const read = () => admin.from("vault_owner").select("login_email,user_id,password_set_at").maybeSingle();

  let { data, error } = await read();
  if (!error && !data) {
    const claim = await admin.from("vault_owner").upsert({ singleton: true }, { onConflict: "singleton", ignoreDuplicates: true });
    if (claim.error) throw new Error("Vault owner could not be prepared.", { cause: claim.error });
    ({ data, error } = await read());
  }
  if (error || !data) throw new Error("Vault owner could not be read.", { cause: error });
  return { loginEmail: data.login_email, userId: data.user_id, passwordSetAt: data.password_set_at };
}
