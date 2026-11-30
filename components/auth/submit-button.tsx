import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

type SubmitButtonProps = {
  pending: boolean;
  pendingLabel: string;
  className?: string;
  children: React.ReactNode;
};

export function SubmitButton({ pending, pendingLabel, className, children }: SubmitButtonProps) {
  return (
    <Button type="submit" disabled={pending} aria-disabled={pending} className={cn("h-11 w-full md:h-9", className)}>
      {pending ? (
        <>
          <Loader2 className="motion-safe:animate-spin" aria-hidden />
          <span>{pendingLabel}</span>
        </>
      ) : (
        children
      )}
    </Button>
  );
}
