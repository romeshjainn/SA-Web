export default function SharedLoading() {
  return (
    <div className="space-y-5 md:space-y-6" aria-busy="true" aria-label="Loading shared links">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="h-4 w-80 max-w-full rounded-full bg-muted motion-safe:animate-pulse" />
        <div className="h-11 w-44 rounded-lg bg-muted motion-safe:animate-pulse md:h-9" />
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
        <div className="h-11 w-full rounded-lg bg-muted motion-safe:animate-pulse sm:w-48 md:h-9" />
        <div className="h-11 w-full rounded-lg bg-muted motion-safe:animate-pulse sm:w-72 md:h-9" />
      </div>
      <div className="divide-y overflow-hidden rounded-xl border bg-card shadow-card">
        {[0, 1, 2, 3, 4, 5].map((row) => (
          <div key={row} className="flex items-center gap-3 px-4 py-3">
            <div className="size-9 shrink-0 rounded-lg bg-muted motion-safe:animate-pulse" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-40 max-w-full rounded-full bg-muted motion-safe:animate-pulse" />
              <div className="h-2.5 w-28 rounded-full bg-muted motion-safe:animate-pulse" />
              <div className="h-5 w-24 rounded-md bg-muted motion-safe:animate-pulse sm:hidden" />
            </div>
            <div className="hidden h-5 w-28 rounded-md bg-muted motion-safe:animate-pulse sm:block" />
            <div className="size-10 rounded-md bg-muted motion-safe:animate-pulse md:size-8" />
          </div>
        ))}
      </div>
    </div>
  );
}
