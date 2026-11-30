import { Skeleton } from "@/components/ui/skeleton";

export default function DebitCardsLoading() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading your cards">
      <div className="flex items-end justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-6 w-28" />
          <Skeleton className="h-4 w-48" />
        </div>
        <Skeleton className="h-11 w-28 md:h-9" />
      </div>
      <Skeleton className="h-3 w-20" />
      <div className="-mx-4 flex gap-4 overflow-hidden px-4 pt-1.5 pb-3 md:mx-0 md:px-1">
        {[0, 1, 2, 3].map((card) => (
          <div key={card} className="w-72 shrink-0 space-y-2.5 sm:w-80">
            <Skeleton className="aspect-[1.586/1] w-full rounded-2xl" />
            <div className="flex justify-between px-1">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-3 w-16" />
            </div>
          </div>
        ))}
      </div>
      <div className="rounded-xl border bg-card">
        <div className="flex flex-col gap-4 p-4 md:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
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
        <div className="grid gap-x-6 border-t px-4 sm:grid-cols-2 md:px-5">
          {[0, 1].map((column) => (
            <div key={column} className="space-y-1.5 py-3">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-5 w-40" />
            </div>
          ))}
        </div>
        <div className="flex items-center gap-3 border-t p-4 md:px-5">
          <Skeleton className="size-7 rounded-md" />
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-4 w-40" />
          </div>
        </div>
      </div>
      <div className="divide-y rounded-xl border bg-card px-4">
        {[0, 1, 2].map((row) => (
          <div key={row} className="flex min-h-12 items-center gap-2.5">
            <Skeleton className="size-4" />
            <Skeleton className="h-4 w-28" />
          </div>
        ))}
      </div>
    </div>
  );
}
