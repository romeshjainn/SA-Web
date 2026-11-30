import { Skeleton } from "@/components/ui/skeleton";

export default function PasswordsLoading() {
  return (
    <div className="space-y-6 md:space-y-8" aria-busy="true" aria-label="Loading your passwords">
      <div className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div className="space-y-2">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-4 w-44" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-11 w-28 md:h-9" />
            <Skeleton className="h-11 w-11 sm:w-32 md:h-9" />
          </div>
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-11 flex-1 md:h-9" />
          <Skeleton className="h-11 w-32 md:h-9 md:w-36" />
        </div>
        <div className="flex gap-1.5 overflow-hidden">
          {["w-14", "w-36", "w-20", "w-24", "w-20", "w-24", "w-20", "w-24"].map((width, index) => (
            <Skeleton key={index} className={`h-10 shrink-0 rounded-full md:h-8 ${width}`} />
          ))}
        </div>
      </div>
      <div className="space-y-2.5">
        <Skeleton className="h-4 w-16" />
        <div className="flex gap-3 overflow-hidden md:grid md:grid-cols-3 lg:grid-cols-5">
          {[0, 1, 2, 3, 4].map((tile) => (
            <div key={tile} className="w-44 shrink-0 rounded-xl border bg-card p-3 shadow-card md:w-auto">
              <Skeleton className="size-9 rounded-lg" />
              <Skeleton className="mt-3 h-4 w-24" />
              <Skeleton className="mt-1.5 h-3 w-32" />
            </div>
          ))}
        </div>
      </div>
      <div className="space-y-2.5">
        <Skeleton className="h-4 w-24" />
        <div className="divide-y rounded-xl border bg-card shadow-card">
          {[0, 1, 2, 3, 4, 5].map((row) => (
            <div key={row} className="flex min-h-16 items-center gap-3 px-3 py-2.5 md:px-4">
              <Skeleton className="size-10 rounded-lg" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-3 w-44" />
              </div>
              <Skeleton className="hidden h-4 w-36 md:block" />
              <Skeleton className="hidden h-3 w-24 lg:block" />
              <Skeleton className="size-10 rounded-lg md:size-8" />
              <Skeleton className="size-10 rounded-lg md:size-8" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
