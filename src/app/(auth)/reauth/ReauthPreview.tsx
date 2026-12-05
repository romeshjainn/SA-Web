"use client";

import { useState } from "react";
import { Button } from "@/design-system/primitives";
import { ShieldIcon } from "@/design-system/icons";
import { AuthHeading } from "@/shared/ui/auth/AuthHeading";
import { ReauthDialog } from "@/shared/ui/auth/ReauthDialog";

export function ReauthPreview({ invalid }: { invalid: boolean }) {
  const [open, setOpen] = useState(true);
  const [confirmed, setConfirmed] = useState(false);
  return (
    <div>
      <AuthHeading title="Confirm it&rsquo;s you" icon={<ShieldIcon size={26} />}>
        Needed before exports and other sensitive changes.
      </AuthHeading>
      <Button leadingIcon={<ShieldIcon size={18} />} onClick={() => setOpen(true)} className="w-full">
        Export vault
      </Button>
      <p className="mt-4 min-h-5 text-sm text-muted" aria-live="polite">
        {confirmed ? "Confirmed. The export would start now." : ""}
      </p>
      <ReauthDialog
        open={open}
        onOpenChange={setOpen}
        action="export your vault"
        invalid={invalid}
        onConfirmed={() => setConfirmed(true)}
      />
    </div>
  );
}
