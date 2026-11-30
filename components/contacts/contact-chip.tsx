import type { ContactKind } from "@/lib/types";
import { cn } from "@/lib/utils";
import { contactKinds } from "@/components/contacts/contact-kinds";

type ContactChipProps = { kind: ContactKind; className?: string };

export function ContactChip({ kind, className }: ContactChipProps) {
  const Icon = contactKinds[kind].icon;
  return (
    <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg bg-cat-contact/10 text-cat-contact", className)}>
      <Icon className="size-5" aria-hidden />
    </span>
  );
}
