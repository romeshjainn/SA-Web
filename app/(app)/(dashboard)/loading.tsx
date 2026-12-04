const pulse = "rounded-full bg-muted motion-safe:animate-pulse";

export default function DashboardLoading() {
  return (
    <div className="space-y-6 md:space-y-8" aria-busy="true" aria-label="Loading home">
      <div className="grid grid-cols-3 divide-x rounded-xl border bg-card shadow-card">
        {Array.from({ length: 3 }, (_, cell) => (
          <div key={cell} className="space-y-2.5 px-3.5 py-4 md:px-6 md:py-5">
            <div className={`h-3 w-16 max-w-full ${pulse}`} />
            <div className={`h-7 w-12 ${pulse}`} />
            <div className={`h-2.5 w-14 max-w-full ${pulse}`} />
          </div>
        ))}
      </div>

      <div className="grid gap-6 md:gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-2.5 lg:col-start-2 lg:row-start-1">
          <div className={`h-4 w-24 ${pulse}`} />
          <div className="grid grid-cols-4 gap-1 rounded-xl border bg-card p-1.5 shadow-card md:grid-cols-6 lg:hidden">
            {Array.from({ length: 8 }, (_, tile) => (
              <div key={tile} className="flex flex-col items-center gap-2 py-2">
                <div className="size-9 rounded-lg bg-muted motion-safe:animate-pulse" />
                <div className={`h-2.5 w-12 max-w-full ${pulse}`} />
              </div>
            ))}
          </div>
          <div className="hidden divide-y rounded-xl border bg-card shadow-card lg:block">
            {Array.from({ length: 6 }, (_, row) => (
              <div key={row} className="flex min-h-12 items-center gap-3 px-3 py-2">
                <div className="size-8 shrink-0 rounded-lg bg-muted motion-safe:animate-pulse" />
                <div className={`h-3 w-24 max-w-full ${pulse}`} />
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2.5 lg:col-start-1 lg:row-start-1">
          <div className={`h-4 w-32 ${pulse}`} />
          <div className="grid gap-2.5 md:grid-cols-2">
            {Array.from({ length: 2 }, (_, card) => (
              <div key={card} className="h-32 rounded-xl bg-muted motion-safe:animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
