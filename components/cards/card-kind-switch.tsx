"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CreditCard, WalletCards } from "lucide-react";
import { cn } from "@/lib/utils";

const kinds = [
  { href: "/credit-cards", label: "Credit", icon: CreditCard },
  { href: "/debit-cards", label: "Debit", icon: WalletCards },
];

export function CardKindSwitch() {
  const pathname = usePathname();
  return (
    <nav aria-label="Card type" className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1 sm:w-72">
      {kinds.map(({ href, label, icon: Icon }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "press flex min-h-11 items-center justify-center gap-2 rounded-lg text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-9",
              active ? "bg-card text-primary shadow-card" : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
