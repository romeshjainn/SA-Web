import { Skeleton } from "@/components/ui/skeleton";

export default function DocumentsLoading() {
  return (
    <div className="space-y-5 md:space-y-6" aria-busy="true" aria-label="Loading documents">
      <div className="space-y-3">
        <div className="flex gap-2">
          <Skeleton className="h-11 min-w-0 flex-1 md:h-9" />
          <Skeleton className="h-11 w-24 shrink-0 md:h-9" />
        </div>
        <div className="flex gap-1.5 overflow-hidden">
          {[0, 1, 2, 3, 4, 5].map((chip) => (
            <Skeleton key={chip} className="h-11 w-20 shrink-0 rounded-full md:h-8" />
          ))}
        </div>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))] gap-x-4 gap-y-6">
        {[0, 1, 2, 3, 4, 5].map((card) => (
          <div key={card}>
            <Skeleton className="aspect-[1.586/1] w-full rounded-2xl" />
            <Skeleton className="mt-2 h-4 w-32" />
          </div>
        ))}
      </div>
    </div>
  );
}
