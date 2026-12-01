import "server-only";
import { databaseError, VaultSetupError } from "@/lib/auth/setup-error";
import { assertKdfParams } from "@/lib/crypto/kdf";
import type { KdfParams } from "@/lib/crypto/types";
import { createAdminClient } from "@/lib/supabase/admin";

export type VaultOwner = { loginEmail: string; userId: string | null; passwordSetAt: string | null };

export const LOGIN_KDF_KEY = "vault_login_kdf";

export async function getLoginKdf(userId: string): Promise<KdfParams | null> {
  const { data, error } = await createAdminClient().auth.admin.getUserById(userId);
  if (error || !data.user) throw new Error("Sign-in settings could not be read.", { cause: error });
  const kdf: unknown = data.user.app_metadata?.[LOGIN_KDF_KEY];
  if (kdf === undefined || kdf === null) return null;
  assertKdfParams(kdf);
  return kdf;
}

export async function getVaultOwner(): Promise<VaultOwner> {
  let admin: ReturnType<typeof createAdminClient>;
  try {
    admin = createAdminClient();
  } catch (cause) {
    throw new VaultSetupError("Vault server environment is invalid.", { cause });
  }
  const read = () => admin.from("vault_owner").select("login_email,user_id,password_set_at").maybeSingle();

  let { data, error, status } = await read();
  if (!error && !data) {
    const claim = await admin.from("vault_owner").upsert({ singleton: true }, { onConflict: "singleton", ignoreDuplicates: true });
    if (claim.error) throw databaseError("Vault owner could not be prepared.", claim.status, claim.error);
    ({ data, error, status } = await read());
  }
  if (error || !data) throw databaseError("Vault owner could not be read.", status, error);
  return { loginEmail: data.login_email, userId: data.user_id, passwordSetAt: data.password_set_at };
}
