const pulse = "rounded-full bg-muted motion-safe:animate-pulse";

export default function DashboardLoading() {
  return (
    <div className="space-y-6 md:space-y-8" aria-busy="true" aria-label="Loading home">
      <div className="h-48 rounded-2xl bg-muted motion-safe:animate-pulse" />

      <div className="grid gap-3 lg:grid-cols-5 lg:items-start lg:gap-4">
        {[
          { span: "lg:col-span-3", rows: 3 },
          { span: "lg:col-span-2", rows: 5 },
        ].map((section) => (
          <div key={section.span} className={`rounded-xl border bg-card shadow-card ${section.span}`}>
            <div className="space-y-2 px-4 pt-4 pb-2 md:px-5 md:pt-5">
              <div className={`h-4 w-32 ${pulse}`} />
              <div className={`h-2.5 w-44 ${pulse}`} />
            </div>
            <div className="px-2 pb-2 md:px-3 md:pb-3">
              {Array.from({ length: section.rows }, (_, row) => (
                <div key={row} className="flex min-h-14 items-center gap-3 px-2 py-2">
                  <div className="size-9 shrink-0 rounded-lg bg-muted motion-safe:animate-pulse" />
                  <div className="flex-1 space-y-2">
                    <div className={`h-3 w-36 max-w-full ${pulse}`} />
                    <div className={`h-2.5 w-24 ${pulse}`} />
                  </div>
                  <div className={`h-3 w-14 ${pulse}`} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-2.5">
        <div className={`h-4 w-24 ${pulse}`} />
        <div className="grid grid-cols-3 gap-2 lg:grid-cols-5">
          {Array.from({ length: 9 }, (_, tile) => (
            <div key={tile} className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-xl border bg-card px-3 py-2.5 shadow-card sm:min-h-14">
              <div className="size-8 shrink-0 rounded-lg bg-muted motion-safe:animate-pulse" />
              <div className={`h-3 w-14 ${pulse}`} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
