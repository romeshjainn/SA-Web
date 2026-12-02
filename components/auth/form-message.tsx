import { CircleAlert, CircleCheck, Info } from "lucide-react";
import { cn } from "@/lib/utils";

type FormMessageProps = {
  tone: "error" | "success" | "info";
  className?: string;
  children: React.ReactNode;
};

const TONES = {
  error: { icon: CircleAlert, className: "border-destructive/25 bg-destructive/5 text-destructive" },
  success: { icon: CircleCheck, className: "border-success/25 bg-success/5 text-success" },
  info: { icon: Info, className: "bg-subtle text-foreground" },
};

export function FormMessage({ tone, className, children }: FormMessageProps) {
  const { icon: Icon, className: toneClass } = TONES[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-sm",
        toneClass,
        className,
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <p className="min-w-0 text-pretty">{children}</p>
    </div>
  );
}
