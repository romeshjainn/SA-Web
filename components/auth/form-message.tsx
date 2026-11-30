import { CircleAlert, CircleCheck } from "lucide-react";
import { cn } from "@/lib/utils";

type FormMessageProps = {
  tone: "error" | "success";
  className?: string;
  children: React.ReactNode;
};

export function FormMessage({ tone, className, children }: FormMessageProps) {
  const Icon = tone === "error" ? CircleAlert : CircleCheck;
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-sm",
        tone === "error" ? "border-destructive/25 bg-destructive/5 text-destructive" : "border-success/25 bg-success/5 text-success",
        className,
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <p className="min-w-0 text-pretty">{children}</p>
    </div>
  );
}
