import type { Metadata } from "next";
import { VehicleGarage } from "@/components/vehicles/vehicle-garage";

export const metadata: Metadata = { title: "Vehicles" };

export default async function VehiclePage({ searchParams }: PageProps<"/vehicle">) {
  const { id, new: startNew } = await searchParams;
  return (
    <VehicleGarage
      initialId={typeof id === "string" ? id : undefined}
      startAdding={startNew === "1"}
    />
  );
}
