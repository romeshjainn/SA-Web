"use client";

import { Loader2 } from "lucide-react";
import { useIsDesktop } from "@/lib/use-media-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";

type SettingsOverlayAction = {
  formId: string;
  label: string;
  pendingLabel: string;
  pending?: boolean;
  disabled?: boolean;
  variant?: "default" | "destructive";
};

type SettingsOverlayProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  action?: SettingsOverlayAction;
  cancelLabel?: string;
  locked?: boolean;
  children: React.ReactNode;
};

function SubmitContent({ action }: { action: SettingsOverlayAction }) {
  return action.pending ? (
    <>
      <Loader2 className="motion-safe:animate-spin" aria-hidden />
      {action.pendingLabel}
    </>
  ) : (
    action.label
  );
}

export function SettingsOverlay({ open, onOpenChange, title, description, action, cancelLabel = "Cancel", locked = false, children }: SettingsOverlayProps) {
  const isDesktop = useIsDesktop();
  const busy = Boolean(action?.pending) || locked;
  const handleOpenChange = (next: boolean) => {
    if (!next && busy) return;
    onOpenChange(next);
  };

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent showCloseButton={!busy} className="flex max-h-[min(46rem,calc(100dvh-4rem))] flex-col gap-0 p-0 sm:max-w-lg">
          <DialogHeader className="gap-1 border-b px-5 pt-5 pb-4">
            <DialogTitle className="text-base font-semibold tracking-tight">{title}</DialogTitle>
            {description && <DialogDescription>{description}</DialogDescription>}
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-4 pb-5">{children}</div>
          {!locked && <DialogFooter className="m-0 rounded-b-xl border-t bg-subtle px-5 py-3">
            <Button variant="ghost" disabled={busy} onClick={() => onOpenChange(false)}>
              {action ? cancelLabel : "Close"}
            </Button>
            {action && (
              <Button type="submit" form={action.formId} variant={action.variant} disabled={busy || action.disabled} aria-disabled={busy || action.disabled}>
                <SubmitContent action={action} />
              </Button>
            )}
          </DialogFooter>}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={open} onOpenChange={handleOpenChange} repositionInputs={false} dismissible={!busy}>
      <DrawerContent className="max-h-[92dvh]!">
        <DrawerHeader className="text-left">
          <DrawerTitle className="text-base font-semibold tracking-tight">{title}</DrawerTitle>
          {description && <DrawerDescription>{description}</DrawerDescription>}
        </DrawerHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">{children}</div>
        {!locked && <DrawerFooter className="flex-row border-t pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Button variant="outline" className="h-11 flex-1" disabled={busy} onClick={() => onOpenChange(false)}>
            {action ? cancelLabel : "Close"}
          </Button>
          {action && (
            <Button
              type="submit"
              form={action.formId}
              variant={action.variant}
              disabled={busy || action.disabled}
              aria-disabled={busy || action.disabled}
              className="h-11 flex-1"
            >
              <SubmitContent action={action} />
            </Button>
          )}
        </DrawerFooter>}
      </DrawerContent>
    </Drawer>
  );
}
