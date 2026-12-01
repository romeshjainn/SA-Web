import { Skeleton } from "@/components/ui/skeleton";
import { MoneySectionsSkeleton } from "@/components/money/money-sections-skeleton";

export default function MoneyLoading() {
  return (
    <div className="space-y-4 md:space-y-6" aria-busy="true" aria-label="Loading your money">
      <div className="rounded-xl border bg-card p-4 shadow-card md:p-6">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="mt-3 h-9 w-52" />
        <div className="mt-4 flex gap-2">
          <Skeleton className="h-11 flex-1 sm:w-32 sm:flex-none md:h-9" />
          <Skeleton className="h-11 flex-1 sm:w-24 sm:flex-none md:h-9" />
        </div>
      </div>
      <div className="space-y-4 rounded-xl border bg-card p-4 shadow-card md:p-6">
        <div className="flex items-end justify-between">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-8 w-16" />
        </div>
        <Skeleton className="h-2 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[0, 1, 2, 3, 4].map((card) => (
          <div key={card} className="space-y-2 rounded-xl border bg-card p-3 shadow-card last:col-span-2 md:p-4 lg:last:col-span-1">
            <Skeleton className="h-7 w-24" />
            <Skeleton className="h-6 w-28" />
          </div>
        ))}
      </div>
      <MoneySectionsSkeleton />
    </div>
  );
}
