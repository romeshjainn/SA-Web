"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";
import { sectionAddItem } from "@/lib/nav";
import { Button } from "@/components/ui/button";
import { QuickAddMenu } from "@/components/layout/quick-add-menu";

const className = "hidden h-9 gap-1.5 px-3 md:inline-flex";

export function TopBarAdd() {
  const item = sectionAddItem(usePathname());

  if (item)
    return (
      <Button asChild className={className}>
        <Link href={item.href} scroll={false} aria-label={item.label}>
          <Plus aria-hidden />
          Add
        </Link>
      </Button>
    );

  return (
    <QuickAddMenu>
      <Button className={className}>
        <Plus aria-hidden />
        Add
      </Button>
    </QuickAddMenu>
  );
}
