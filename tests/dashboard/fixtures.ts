import type { VaultState } from "@/lib/vault-store";
import type { LinkableState } from "@/lib/relations";
import { linkableState } from "../relations/fixtures";

export function vaultState(partial: Partial<LinkableState> = {}, extra: Partial<VaultState> = {}): VaultState {
  return {
    ...linkableState(partial),
    shares: [],
    holdings: [],
    reminders: [],
    profile: {
      name: "Asha Rao",
      emailId: "",
      phoneId: "",
      dateOfBirth: "",
      city: "",
      country: "",
      vaultId: "",
      memberSince: "",
    },
    preferences: { maskByDefault: false },
    ...extra,
  } as unknown as VaultState;
}
