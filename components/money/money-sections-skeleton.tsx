import { Skeleton } from "@/components/ui/skeleton";

export function MoneySectionsSkeleton() {
  return (
    <div className="grid gap-3 lg:grid-cols-2 lg:gap-4">
      {[0, 1, 2, 3].map((section) => (
        <div key={section} className="rounded-xl border bg-card shadow-card">
          <div className="flex min-h-14 items-center gap-3 px-4 md:px-5">
            <Skeleton className="size-8 rounded-lg" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="ml-auto h-4 w-20" />
          </div>
          <div className="flex min-h-14 items-center justify-between border-t px-4 md:px-5">
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-20" />
            </div>
            <Skeleton className="h-4 w-20" />
          </div>
        </div>
      ))}
    </div>
  );
}
