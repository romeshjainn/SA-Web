import { Skeleton } from "@/components/ui/skeleton";

export function VaultLoading() {
  return (
    <section role="status" className="rounded-xl border bg-card p-5 shadow-card md:p-6">
      <p className="mb-4 text-center text-sm text-muted-foreground">Opening your vault…</p>
      <div className="flex flex-col items-center" aria-hidden>
        <Skeleton className="size-12 rounded-xl" />
        <Skeleton className="mt-4 h-5 w-36" />
        <Skeleton className="mt-2 h-4 w-56 max-w-full" />
        <Skeleton className="mt-6 h-11 w-full md:h-9" />
        <Skeleton className="mt-3 h-11 w-full md:h-9" />
      </div>
    </section>
  );
}
