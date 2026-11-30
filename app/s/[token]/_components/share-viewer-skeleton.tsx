import { Skeleton } from "@/components/ui/skeleton";

export function ShareViewerSkeleton() {
  return (
    <div role="status" aria-label="Opening shared documents" className="space-y-4">
      <div className="space-y-2">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-4 w-40" />
      </div>
      <div className="rounded-xl border bg-card p-4 shadow-card md:p-5">
        <div className="flex items-center gap-3">
          <Skeleton className="size-10 rounded-lg" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
        <Skeleton className="mt-5 h-16 w-full rounded-xl" />
        <Skeleton className="mt-4 h-52 w-full rounded-xl sm:h-60" />
        <div className="mt-4 space-y-3">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      </div>
      <span className="sr-only">Opening shared documents…</span>
    </div>
  );
}
