import { Skeleton } from "@/components/ui/skeleton";

export function AuthFormSkeleton() {
  return (
    <div className="space-y-4" aria-hidden>
      <div className="space-y-1.5">
        <Skeleton className="h-3.5 w-20" />
        <Skeleton className="h-11 w-full md:h-9" />
      </div>
      <Skeleton className="h-11 w-full md:h-9" />
    </div>
  );
}
