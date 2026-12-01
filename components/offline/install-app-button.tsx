"use client";

import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { promptInstall, useInstallState } from "@/lib/pwa/install";
import { Button } from "@/components/ui/button";

type InstallAppButtonProps = Pick<React.ComponentProps<typeof Button>, "variant" | "className">;

export function InstallAppButton({ variant = "outline", className }: InstallAppButtonProps) {
  const state = useInstallState();
  const [prompting, setPrompting] = useState(false);

  if (state !== "available" && !prompting) return null;

  async function install() {
    setPrompting(true);
    const outcome = await promptInstall();
    setPrompting(false);
    if (outcome === "accepted") toast.success("Installing Vault", { description: "It will appear on your home screen in a moment." });
    else if (outcome === "unavailable") toast.error("Couldn't start the install", { description: "Use your browser's menu to install Vault." });
  }

  return (
    <Button type="button" variant={variant} className={cn("h-11 gap-2 md:h-10", className)} disabled={prompting} onClick={() => void install()}>
      {prompting ? <Loader2 className="motion-safe:animate-spin" aria-hidden /> : <Download aria-hidden />}
      Install app
    </Button>
  );
}
