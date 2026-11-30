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
        <Skeleton className="h-3 w-24" />
        <div className="-mx-4 flex gap-4 overflow-hidden px-4 pt-1.5 pb-3 md:mx-0 md:px-1">
          {[0, 1, 2, 3].map((account) => (
            <div key={account} className="w-64 shrink-0 overflow-hidden rounded-xl border bg-card sm:w-72">
              <div className="flex items-center gap-3 p-4 pb-3">
                <Skeleton className="size-10 rounded-lg" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
              <Skeleton className="mx-4 mb-3 h-4 w-32" />
              <div className="space-y-1.5 border-t bg-subtle px-4 py-3">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-5 w-28" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border bg-card">
        <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between md:p-5">
          <div className="flex items-center gap-3">
            <Skeleton className="size-12 rounded-xl" />
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-44" />
            </div>
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-11 flex-1 sm:h-9 sm:w-32 sm:flex-none" />
            <Skeleton className="h-11 flex-1 sm:h-9 sm:w-20 sm:flex-none" />
            <Skeleton className="size-11 sm:size-9" />
          </div>
        </div>
        <div className="grid border-t lg:grid-cols-2">
          <div className="space-y-4 p-4 md:p-5">
            <Skeleton className="h-20 w-full rounded-lg" />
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
