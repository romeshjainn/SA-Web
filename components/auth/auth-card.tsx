import { cn } from "@/lib/utils";

type AuthCardProps = {
  title: string;
  description?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
};

export function AuthCard({ title, description, footer, className, children }: AuthCardProps) {
  return (
    <div className={cn("w-full", className)}>
      <section className="rounded-xl border bg-card p-5 shadow-card md:p-6" aria-labelledby="auth-card-title">
        <header className="mb-6 space-y-1.5">
          <h1 id="auth-card-title" className="text-xl font-semibold tracking-tight">
            {title}
          </h1>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </header>
        {children}
      </section>
      {footer && <div className="mt-5 text-center text-sm text-muted-foreground">{footer}</div>}
    </div>
  );
}
