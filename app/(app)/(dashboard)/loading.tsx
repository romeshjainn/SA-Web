const pulse = "rounded-full bg-muted motion-safe:animate-pulse";

export default function DashboardLoading() {
  return (
    <div className="space-y-6 md:space-y-8" aria-busy="true" aria-label="Loading home">
      <div className="grid grid-cols-3 divide-x rounded-2xl border bg-card shadow-card">
        {Array.from({ length: 3 }, (_, cell) => (
          <div key={cell} className="space-y-2.5 px-3 py-4 md:px-6 md:py-5">
            <div className={`h-3 w-16 max-w-full ${pulse}`} />
            <div className={`h-7 w-12 ${pulse}`} />
            <div className={`h-2.5 w-14 max-w-full ${pulse}`} />
          </div>
        ))}
      </div>

      <div className="space-y-2.5">
        <div className={`h-4 w-32 ${pulse}`} />
        <div className="grid gap-2.5 md:grid-cols-2">
          {Array.from({ length: 2 }, (_, card) => (
            <div key={card} className="h-32 rounded-xl bg-muted motion-safe:animate-pulse" />
          ))}
        </div>
      </div>

      <div className="space-y-2.5">
        <div className={`h-4 w-24 ${pulse}`} />
        <div className="grid grid-cols-2 gap-2.5">
          {Array.from({ length: 8 }, (_, tile) => (
            <div key={tile} className="flex min-h-16 items-center gap-3 rounded-xl border bg-card p-3 shadow-card">
              <div className="size-10 shrink-0 rounded-lg bg-muted motion-safe:animate-pulse" />
              <div className={`h-3 w-16 max-w-full ${pulse}`} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
