import { Skeleton } from "@/components/ui/skeleton";

export default function CreditCardsLoading() {
  return (
    <div className="space-y-6 md:space-y-8" aria-busy="true" aria-label="Loading your credit cards">
      <div className="flex items-end justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-4 w-52" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-11 w-36 md:h-9" />
          <Skeleton className="h-11 w-11 sm:w-28 md:h-9" />
        </div>
      </div>

      <div className="flex flex-col gap-6 xl:grid xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start xl:gap-8">
        <div className="grid gap-3 md:grid-cols-2 xl:order-last xl:grid-cols-1">
          <div className="space-y-4 rounded-xl border bg-card p-4 md:p-5">
            <div className="space-y-2">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-8 w-44" />
              <Skeleton className="h-3 w-48" />
            </div>
            <Skeleton className="h-1.5 w-full" />
            <Skeleton className="h-3 w-56" />
          </div>
          <div className="space-y-3 rounded-xl border bg-card p-4 md:p-5">
            <Skeleton className="h-4 w-36" />
            {[0, 1, 2].map((row) => (
              <div key={row} className="flex items-center gap-3">
                <Skeleton className="size-11 rounded-lg" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-24" />
                </div>
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <Skeleton className="h-3 w-20" />
          <div className="-mx-4 flex gap-4 overflow-hidden px-4 pt-1.5 pb-3 md:mx-0 md:px-1">
            {[0, 1, 2].map((card) => (
              <div key={card} className="w-72 shrink-0 space-y-2.5 sm:w-80">
                <Skeleton className="aspect-[1.586/1] w-full rounded-2xl" />
                <div className="flex justify-between px-1">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-3 w-14" />
                </div>
              </div>
            ))}
          </div>
          <div className="rounded-xl border bg-card">
            <div className="flex flex-col gap-3 p-4 md:p-5 lg:flex-row lg:items-center">
              <div className="flex flex-1 items-center gap-3">
                <Skeleton className="size-10 rounded-lg" />
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-48" />
                </div>
              </div>
              <div className="flex gap-2">
                <Skeleton className="h-11 flex-1 sm:w-32 sm:flex-none md:h-9" />
                <Skeleton className="h-11 flex-1 sm:w-20 sm:flex-none md:h-9" />
                <Skeleton className="size-11 md:size-9" />
              </div>
            </div>
            <div className="grid border-t lg:grid-cols-2">
              <div className="space-y-4 p-4 md:p-5">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-8 w-44" />
                <Skeleton className="h-1.5 w-full" />
              </div>
              <div className="space-y-4 border-t p-4 md:p-5 lg:border-t-0">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            </div>
          </div>
          <div className="divide-y rounded-xl border bg-card px-4">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="flex min-h-12 items-center gap-2.5 py-3">
                <Skeleton className="size-4" />
                <Skeleton className="h-4 w-28" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
