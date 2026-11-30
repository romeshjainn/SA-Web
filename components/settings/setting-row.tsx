import { cn } from "@/lib/utils";

type SettingRowProps = {
  label: string;
  description?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
};

export function SettingRow({ label, description, className, children }: SettingRowProps) {
  return (
    <div className={cn("flex min-h-16 flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3.5 md:px-5", className)}>
      <div className="min-w-0 flex-1 basis-40">
        <p className="text-sm font-medium">{label}</p>
        {description && <p className="mt-0.5 text-xs/5 text-muted-foreground">{description}</p>}
      </div>
      {children && <div className="flex shrink-0 items-center gap-2">{children}</div>}
    </div>
  );
}
