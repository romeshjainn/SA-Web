"use client";

import { useState } from "react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { BrandMark } from "@/components/layout/brand-mark";

type MobileNavSheetProps = {
  children: React.ReactNode;
};

export function MobileNavSheet({ children }: MobileNavSheetProps) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{children}</SheetTrigger>
      <SheetContent side="left" className="gap-0 bg-sidebar p-0">
        <SheetHeader className="h-16 shrink-0 flex-row items-center gap-2.5 px-5 py-0">
          <BrandMark />
          <div className="flex flex-col leading-tight">
            <SheetTitle className="text-sm font-semibold tracking-tight">Vault</SheetTitle>
            <SheetDescription className="text-xs">Personal</SheetDescription>
          </div>
        </SheetHeader>
        <SidebarNav
          onNavigate={close}
          className="flex-1 overflow-y-auto px-3 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]"
        />
      </SheetContent>
    </Sheet>
  );
}
