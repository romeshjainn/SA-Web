"use client";

import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { useVault } from "@/lib/vault-store";
import { Button } from "@/components/ui/button";

export function PrivacyToggle() {
  const { preferences, actions } = useVault();
  const masked = preferences.maskByDefault;

  const toggle = () => {
    actions.setPreference("maskByDefault", !masked);
    toast(masked ? "Sensitive values shown" : "Sensitive values hidden");
  };

  return (
    <Button
      variant="ghost"
      aria-pressed={masked}
      aria-label="Mask sensitive values"
      title={masked ? "Privacy on" : "Privacy off"}
      onClick={toggle}
      className="h-10 min-w-10 gap-2 px-2.5 text-muted-foreground hover:text-foreground md:h-9"
    >
      {masked ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
      <span className="hidden lg:inline" aria-hidden>
        {masked ? "Privacy on" : "Privacy off"}
      </span>
    </Button>
  );
}
