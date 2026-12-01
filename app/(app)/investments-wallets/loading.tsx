import { Skeleton } from "@/components/ui/skeleton";
import { MoneySectionsSkeleton } from "@/components/money/money-sections-skeleton";

export default function InvestmentsWalletsLoading() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading investments and wallets">
      <div className="flex items-end justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-7 w-36" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="size-11 md:size-9" />
          <Skeleton className="h-11 w-20 md:h-9" />
        </div>
      </div>
      <MoneySectionsSkeleton />
    </div>
  );
}
