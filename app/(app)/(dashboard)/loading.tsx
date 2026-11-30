const pulse = "rounded-full bg-muted motion-safe:animate-pulse";

export default function DashboardLoading() {
  return (
    <div className="space-y-6 md:space-y-8" aria-busy="true" aria-label="Loading dashboard">
      <div className="space-y-2">
        <div className={`h-5 w-48 ${pulse}`} />
        <div className={`h-3.5 w-64 max-w-full ${pulse}`} />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((tile) => (
          <div key={tile} className="space-y-3 rounded-xl border bg-card p-3 shadow-card md:p-4">
            <div className="flex items-center gap-2">
              <div className="size-6 rounded-md bg-muted motion-safe:animate-pulse" />
              <div className={`h-3 w-20 ${pulse}`} />
            </div>
            <div className="h-7 w-12 rounded-md bg-muted motion-safe:animate-pulse" />
            <div className={`h-2.5 w-24 ${pulse}`} />
          </div>
        ))}
      </div>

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
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 9 }, (_, tile) => (
            <div key={tile} className="flex min-h-14 items-center gap-2.5 rounded-xl border bg-card px-3 py-2.5 shadow-card">
              <div className="size-8 shrink-0 rounded-lg bg-muted motion-safe:animate-pulse" />
              <div className={`h-3 flex-1 ${pulse}`} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
