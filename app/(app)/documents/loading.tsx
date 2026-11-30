export default function DocumentsLoading() {
  return (
    <div className="space-y-5 md:space-y-6" aria-busy="true" aria-label="Loading documents">
      <div className="h-4 w-64 max-w-full rounded-full bg-muted motion-safe:animate-pulse" />
      <div className="space-y-3">
        <div className="flex gap-2">
          <div className="h-11 min-w-0 flex-1 rounded-lg bg-muted motion-safe:animate-pulse md:h-9" />
          <div className="hidden h-9 w-18 rounded-lg bg-muted motion-safe:animate-pulse md:block" />
          <div className="size-11 shrink-0 rounded-lg bg-muted motion-safe:animate-pulse sm:w-24 md:h-9" />
          <div className="size-11 shrink-0 rounded-lg bg-muted motion-safe:animate-pulse sm:w-36 md:h-9" />
        </div>
        <div className="flex gap-1.5 overflow-hidden">
          {[0, 1, 2, 3, 4, 5].map((chip) => (
            <div key={chip} className="h-10 w-20 shrink-0 rounded-full bg-muted motion-safe:animate-pulse md:h-8" />
          ))}
        </div>
        <div className="h-10 w-40 rounded-lg bg-muted motion-safe:animate-pulse md:h-8" />
      </div>
      <div className="divide-y overflow-hidden rounded-xl border bg-card shadow-card">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((row) => (
          <div key={row} className="flex min-h-16 items-center gap-3 px-4 py-3">
            <div className="size-9 shrink-0 rounded-lg bg-muted motion-safe:animate-pulse" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-36 max-w-full rounded-full bg-muted motion-safe:animate-pulse" />
              <div className="h-2.5 w-24 rounded-full bg-muted motion-safe:animate-pulse" />
            </div>
            <div className="hidden h-3 w-40 rounded-full bg-muted motion-safe:animate-pulse md:block" />
            <div className="hidden h-5 w-24 rounded-full bg-muted motion-safe:animate-pulse lg:block" />
            <div className="hidden h-3 w-8 rounded-full bg-muted motion-safe:animate-pulse sm:block" />
          </div>
        ))}
      </div>
    </div>
  );
}
