import Link from "next/link";
import { cn } from "@/lib/utils";

export function AuthLink({ className, ...props }: React.ComponentProps<typeof Link>) {
  return (
    <Link
      className={cn(
        "relative rounded-sm font-medium text-primary underline-offset-4 outline-none after:absolute after:-inset-x-1 after:-inset-y-3.5 hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 md:after:hidden",
        className,
      )}
      {...props}
    />
  );
}
