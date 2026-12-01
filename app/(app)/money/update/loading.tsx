import { Skeleton } from "@/components/ui/skeleton";

export default function QuickUpdateLoading() {
  return (
    <div className="mx-auto max-w-2xl space-y-4" aria-busy="true" aria-label="Loading balances">
      <div className="space-y-2 pt-2">
        <Skeleton className="h-6 w-36" />
        <Skeleton className="h-4 w-64 max-w-full" />
      </div>
      {[0, 1, 2].map((section) => (
        <div key={section} className="rounded-xl border bg-card shadow-card">
          <div className="flex min-h-12 items-center border-b px-4 md:px-5">
            <Skeleton className="h-4 w-28" />
          </div>
          {[0, 1].map((row) => (
            <div key={row} className="flex min-h-16 items-center justify-between gap-3 px-4 md:px-5">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-11 w-36 sm:w-48 md:h-9" />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
