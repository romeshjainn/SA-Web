import { Skeleton } from "@/components/ui/skeleton";

export default function CreditCardsLoading() {
  return (
    <div className="space-y-6 md:space-y-8" aria-busy="true" aria-label="Loading your credit cards">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-4 w-52" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-11 w-36 md:h-9" />
          <Skeleton className="h-11 w-11 sm:w-28 md:h-9" />
        </div>
      </div>

      <div className="space-y-2">
        <div className="-mx-4 md:mx-0">
          <div className="flex gap-3 overflow-hidden px-[calc(50%-var(--strip-item)/2)] py-2 md:pr-[calc(100%-var(--strip-item)-0.25rem)] md:pl-1 [--strip-item:min(20rem,78vw)]">
            {[0, 1, 2].map((card) => (
              <div key={card} className="w-(--strip-item) shrink-0">
                <Skeleton className="aspect-[1.586/1] w-full rounded-2xl" />
                <div className="mt-2.5 flex justify-between px-1">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-16" />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="flex min-h-8 items-center justify-center md:justify-start">
          <Skeleton className="h-1.5 w-20 rounded-full" />
        </div>
      </div>

      <div className="space-y-4">
        <Skeleton className="h-11 w-full md:h-9 md:w-60" />
        <div className="grid gap-3 md:grid-cols-2 md:gap-4">
          <div className="space-y-4 rounded-xl border bg-card p-4 md:p-5">
            <div className="space-y-2">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-8 w-44" />
              <Skeleton className="h-3 w-48" />
            </div>
            <Skeleton className="h-1.5 w-full" />
            <Skeleton className="h-3 w-56 max-w-full" />
          </div>
          <div className="space-y-3 rounded-xl border bg-card p-4 md:p-5">
            <Skeleton className="h-4 w-36" />
            {[0, 1, 2].map((row) => (
              <div key={row} className="flex items-center justify-between gap-3">
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-24" />
                </div>
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
