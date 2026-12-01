import { Skeleton } from "@/components/ui/skeleton";

export default function BankAccountsLoading() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading your bank accounts">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-4 w-52" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-11 w-36 md:h-9" />
          <Skeleton className="h-11 w-11 sm:w-32 md:h-9" />
        </div>
      </div>

      <div className="space-y-2">
        <div className="-mx-4 md:mx-0">
          <div className="flex gap-3 overflow-hidden px-[calc(50%-var(--bank-card)/2)] py-2 md:pr-[calc(100%-var(--bank-card)-0.25rem)] md:pl-1 [--bank-card:min(20rem,78vw)]">
            <Skeleton className="h-48 w-(--bank-card) shrink-0 rounded-2xl" />
            <Skeleton className="h-48 w-(--bank-card) shrink-0 scale-95 rounded-2xl opacity-80" />
          </div>
        </div>
        <div className="flex min-h-8 items-center justify-center md:justify-start">
          <Skeleton className="h-1.5 w-20 rounded-full" />
        </div>
      </div>

      <div className="rounded-xl border bg-card">
        <div className="space-y-4 p-4 md:p-5">
          <div className="flex items-center gap-3">
            <Skeleton className="size-12 rounded-xl" />
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-44" />
            </div>
          </div>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-9 w-40" />
              <Skeleton className="h-3 w-32" />
            </div>
            <div className="grid grid-cols-3 gap-2 sm:flex">
              {[0, 1, 2].map((action) => (
                <Skeleton key={action} className="h-11 sm:h-9 sm:w-20" />
              ))}
            </div>
          </div>
        </div>
        <div className="grid border-t lg:grid-cols-2">
          <div className="space-y-4 px-4 py-2 md:px-5 md:py-3">
            {[0, 1, 2].map((row) => (
              <div key={row} className="space-y-1.5 py-1">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-4 w-40" />
              </div>
            ))}
          </div>
          <div className="space-y-3 border-t p-4 md:p-5 lg:border-t-0">
            <Skeleton className="h-4 w-24" />
            {[0, 1].map((row) => (
              <div key={row} className="flex items-center gap-3">
                <Skeleton className="h-6 w-9 rounded-sm" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-40" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="divide-y rounded-xl border bg-card px-4">
        {[0, 1, 2].map((row) => (
          <div key={row} className="flex min-h-12 items-center gap-2.5 py-3">
            <Skeleton className="size-4" />
            <Skeleton className="h-4 w-28" />
          </div>
        ))}
      </div>
    </div>
  );
}
