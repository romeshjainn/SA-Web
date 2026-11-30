"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import { allNavItems } from "@/lib/nav";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const actions = allNavItems.filter((item) => item.addLabel);

type QuickAddMenuProps = {
  children: React.ReactNode;
  align?: "start" | "center" | "end";
  side?: "top" | "bottom";
};

export function QuickAddMenu({ children, align = "end", side = "bottom" }: QuickAddMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{children}</DropdownMenuTrigger>
      <DropdownMenuContent align={align} side={side} sideOffset={8} className="w-60 p-1.5">
        <DropdownMenuLabel className="px-2 text-xs font-medium text-muted-foreground">Quick add</DropdownMenuLabel>
        {actions.map((item) => {
          const Icon = item.icon;
          return (
            <DropdownMenuItem key={item.href} asChild className="min-h-11 gap-3 px-2 md:min-h-9">
              <Link href={`${item.href}?new=1`}>
                <span className={cn("flex size-7 items-center justify-center rounded-md bg-current/10", item.tint)}>
                  <Icon className="size-4" aria-hidden />
                </span>
                <span className="text-sm">{item.addLabel}</span>
              </Link>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
