type ContactGroupProps = { title: string; meta?: string; children: React.ReactNode };

export function ContactGroup({ title, meta, children }: ContactGroupProps) {
  return (
    <section className="space-y-2.5" aria-label={title}>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-semibold tracking-tight">{title}</h3>
        {meta && <p className="text-xs text-muted-foreground">{meta}</p>}
      </div>
      <ul className="divide-y overflow-hidden rounded-xl border bg-card shadow-card">{children}</ul>
    </section>
  );
}
