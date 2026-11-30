"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { settingsGroups, settingsSections } from "@/components/settings/settings-sections";

const groups = settingsGroups.map((label) => ({
  label,
  items: settingsSections.filter((section) => section.group === label),
}));

export function SettingsList() {
  const pathname = usePathname();
  const atRoot = pathname === "/settings";
  const activeId = atRoot ? settingsSections[0].id : pathname.split("/")[2];

  return (
    <nav aria-label="Settings" className={cn("flex flex-col gap-6 lg:gap-5", !atRoot && "hidden lg:flex")}>
      {groups.map((group) => (
        <div key={group.label} className="flex flex-col gap-2.5 lg:gap-1">
          <p className="px-1 text-xs font-medium text-muted-foreground lg:px-2.5">{group.label}</p>
          <ul className="divide-y overflow-hidden rounded-xl border bg-card shadow-card lg:flex lg:flex-col lg:gap-0.5 lg:divide-y-0 lg:overflow-visible lg:rounded-none lg:border-0 lg:bg-transparent lg:shadow-none">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = item.id === activeId;
              return (
                <li key={item.id}>
                  <Link
                    href={`/settings/${item.id}`}
                    aria-current={active ? "page" : undefined}
                    className="group flex min-h-16 items-center gap-3 px-4 py-3 outline-none transition-[background-color,color,box-shadow] duration-150 hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset lg:min-h-9 lg:gap-2.5 lg:rounded-lg lg:px-2.5 lg:py-0 lg:text-muted-foreground lg:hover:bg-accent/70 lg:hover:text-foreground lg:focus-visible:ring-offset-0 lg:aria-[current=page]:bg-card lg:aria-[current=page]:text-foreground lg:aria-[current=page]:shadow-card lg:aria-[current=page]:ring-1 lg:aria-[current=page]:ring-border"
                  >
                    <span
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-lg bg-current/10 lg:size-4 lg:rounded-none lg:bg-transparent",
                        item.tint,
                        !active && "lg:text-muted-foreground lg:group-hover:text-foreground",
                      )}
                    >
                      <Icon className="size-5 lg:size-4" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{item.label}</span>
                      <span className="mt-0.5 block truncate text-xs text-muted-foreground lg:hidden">{item.description}</span>
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground lg:hidden" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
