import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

type DetailAccordionProps = { defaultValue?: string[]; className?: string; children: React.ReactNode };

export function DetailAccordion({ className, defaultValue = [], children }: DetailAccordionProps) {
  return (
    <Accordion type="multiple" defaultValue={defaultValue} className={cn("rounded-xl border bg-card px-4", className)}>
      {children}
    </Accordion>
  );
}

type DetailAccordionSectionProps = {
  value: string;
  title: string;
  icon?: LucideIcon;
  meta?: React.ReactNode;
  children: React.ReactNode;
};

export function DetailAccordionSection({ value, title, icon: Icon, meta, children }: DetailAccordionSectionProps) {
  return (
    <AccordionItem value={value}>
      <AccordionTrigger className="min-h-12 items-center py-3 hover:no-underline">
        <span className="flex min-w-0 flex-1 items-center gap-2.5 pr-2">
          {Icon && <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />}
          <span className="truncate">{title}</span>
          {meta && <span className="ml-auto shrink-0 text-xs font-normal text-muted-foreground">{meta}</span>}
        </span>
      </AccordionTrigger>
      <AccordionContent className="pb-3">{children}</AccordionContent>
    </AccordionItem>
  );
}
