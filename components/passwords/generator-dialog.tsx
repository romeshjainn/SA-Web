"use client";

import { useIsDesktop } from "@/lib/use-media-query";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { PasswordGenerator } from "@/components/passwords/password-generator";

type GeneratorDialogProps = { open: boolean; onOpenChange: (open: boolean) => void };

const TITLE = "Password generator";
const DESCRIPTION = "Make a strong, unique password, then copy it.";

export function GeneratorDialog({ open, onOpenChange }: GeneratorDialogProps) {
  const isDesktop = useIsDesktop();

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="gap-0 p-0 sm:max-w-md">
          <DialogHeader className="gap-1 border-b px-5 pt-5 pb-4">
            <DialogTitle className="text-base font-semibold tracking-tight">{TITLE}</DialogTitle>
            <DialogDescription>{DESCRIPTION}</DialogDescription>
          </DialogHeader>
          <PasswordGenerator className="p-5" />
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[92dvh]!">
        <DrawerHeader className="text-left">
          <DrawerTitle className="text-base font-semibold tracking-tight">{TITLE}</DrawerTitle>
          <DrawerDescription>{DESCRIPTION}</DrawerDescription>
        </DrawerHeader>
        <div className="overflow-y-auto px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <PasswordGenerator />
        </div>
      </DrawerContent>
    </Drawer>
  );
}
