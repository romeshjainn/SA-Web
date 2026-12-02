"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { plural } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/common/confirm-delete-dialog";

type EraseDataButtonProps = {
  items: number;
  files: number;
  onErase: () => Promise<void> | void;
};

export function EraseDataButton({ items, files, onErase }: EraseDataButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="destructive" className="h-11 gap-1.5 md:h-8" disabled={items === 0} onClick={() => setOpen(true)}>
        <Trash2 aria-hidden />
        Erase vault
      </Button>
      <ConfirmDeleteDialog
        open={open}
        onOpenChange={setOpen}
        title="Erase all vault data?"
        description={`This deletes ${plural(items, "item")} and ${plural(files, "file")} from your vault on every device. Your profile, saved emails & numbers and your account are kept. Export a backup first if you might need them.`}
        confirmLabel="Erase everything"
        onConfirm={() => {
          void Promise.resolve()
            .then(onErase)
            .then(
              () => toast.success("Vault erased", { description: `${plural(items, "item")} removed on all your devices.` }),
              () => toast.error("Couldn't erase your vault", { description: "Nothing more was removed. Try again in a moment." }),
            );
        }}
      />
    </>
  );
}
