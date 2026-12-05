import type { Metadata } from "next";
import { Skeleton } from "@/design-system/primitives";
import { ErrorState, LoadingState, OfflineBanner } from "@/design-system/states";
import { VehiclesEmpty, VehiclesScreen } from "@/features/vehicles/ui/VehiclesScreen";

export const metadata: Metadata = { title: "Vehicles" };

type Search = Promise<{ state?: string; id?: string; add?: string }>;

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-8 sm:px-6 md:pt-12">
      <h1 className="font-display text-3xl font-semibold tracking-tight text-text">Vehicles</h1>
      <div className="mt-8">{children}</div>
    </div>
  );
}

export default async function VehiclesPage({ searchParams }: { searchParams: Search }) {
  const { state, id, add } = await searchParams;

  if (state === "empty") {
    return (
      <Frame>
        <VehiclesEmpty />
      </Frame>
    );
  }
  if (state === "loading") {
    return (
      <Frame>
        <LoadingState label="Loading vehicles…">
          <div className="space-y-5">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="size-10 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        </LoadingState>
      </Frame>
    );
  }
  if (state === "error") {
    return (
      <Frame>
        <ErrorState title="Vehicles could not be opened" message="The local vault did not respond. Lock and unlock to try again." />
      </Frame>
    );
  }
  return (
    <>
      {state === "offline" ? (
        <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-6">
          <OfflineBanner pending={2} />
        </div>
      ) : null}
      <VehiclesScreen initialId={id} openAdd={add === "1"} />
    </>
  );
}
