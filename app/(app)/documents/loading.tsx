import { Skeleton } from "@/components/ui/skeleton";

export default function DocumentsLoading() {
  return (
    <div className="space-y-5 md:space-y-6" aria-busy="true" aria-label="Loading documents">
      <div className="space-y-3">
        <div className="flex gap-2">
          <Skeleton className="h-11 min-w-0 flex-1 md:h-9" />
          <Skeleton className="h-11 w-24 shrink-0 md:h-9" />
        </div>
        <div className="flex gap-1.5 overflow-hidden">
          {[0, 1, 2, 3, 4, 5].map((chip) => (
            <Skeleton key={chip} className="h-11 w-20 shrink-0 rounded-full md:h-8" />
          ))}
        </div>
      </div>
      <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-2 lg:gap-4">
        <div className="rounded-2xl border bg-card px-3 pb-4 md:px-4">
          <div className="flex min-h-16 items-center gap-3">
            <Skeleton className="size-9 shrink-0 rounded-lg" />
            <Skeleton className="h-4 w-28" />
          </div>
          <div className="grid grid-cols-1 max-md:divide-y md:grid-cols-3 md:gap-x-4 md:gap-y-4 lg:grid-cols-2">
            {[0, 1, 2, 3].map((card) => (
              <div key={card} className="flex items-center gap-3 py-2.5 md:block md:py-0">
                <Skeleton className="aspect-[1.586/1] w-16 shrink-0 rounded-lg md:w-full md:rounded-xl" />
                <div className="min-w-0 flex-1">
                  <Skeleton className="h-4 w-3/4 md:mt-2" />
                  <Skeleton className="mt-1.5 h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        </div>
        {[0, 1, 2].map((row) => (
          <div key={row} className="flex min-h-16 items-center gap-3 rounded-2xl border bg-card px-3 md:px-4">
            <Skeleton className="size-9 shrink-0 rounded-lg" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-3 w-40" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
