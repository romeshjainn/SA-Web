import { ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export function BrandMark({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-card", className)}
      {...props}
    >
      <ShieldCheck className="size-4" aria-hidden />
    </span>
  );
}
