"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";
import type { Contact } from "@/lib/types";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const NONE = "none";

type ProfileContactRowProps = {
  label: string;
  icon: React.ReactNode;
  contacts: Contact[];
  value?: string;
  onValueChange: (id: string | undefined) => void;
  optional?: boolean;
};

export function ProfileContactRow({ label, icon, contacts, value, onValueChange, optional = false }: ProfileContactRowProps) {
  const labelId = useId();
  const mono = contacts[0]?.kind === "phone";

  return (
    <div className="flex min-h-16 flex-wrap items-center gap-x-3.5 gap-y-2 px-4 py-3 md:px-5">
      <span className="shrink-0 text-muted-foreground [&_svg]:size-4" aria-hidden>
        {icon}
      </span>
      <p id={labelId} className="min-w-0 flex-1 text-sm font-medium">
        {label}
        {optional && <span className="ml-1.5 text-xs font-normal text-muted-foreground">Optional</span>}
      </p>
      <Select value={value ?? NONE} onValueChange={(next) => onValueChange(next === NONE ? undefined : next)}>
        <SelectTrigger
          aria-labelledby={labelId}
          className={cn("h-11! w-full min-w-0 bg-card shadow-card sm:w-64 md:h-9! dark:bg-card", mono && "font-mono tabular-nums")}
        >
          <SelectValue placeholder="Choose" />
        </SelectTrigger>
        <SelectContent align="end">
          {optional && (
            <SelectItem value={NONE} className="min-h-9">
              None
            </SelectItem>
          )}
          {contacts.map((contact) => (
            <SelectItem key={contact.id} value={contact.id} className={cn("min-h-9", mono && "font-mono tabular-nums")}>
              {contact.value}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
