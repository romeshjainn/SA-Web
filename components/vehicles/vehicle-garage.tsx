"use client";

import { useState } from "react";
import { Car, CircleAlert, Plus } from "lucide-react";
import { toast } from "sonner";
import type { Vehicle } from "@/lib/types";
import { formatDate, plural } from "@/lib/format";
import { getLicence } from "@/lib/selectors";
import { useVault, useTrackAccess } from "@/lib/vault-store";
import { deleteVehicleDescription, getRenewals, needsAttention, vehicleName } from "@/lib/vehicles";
import { useRelations } from "@/components/relations/use-relations";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/common/confirm-delete-dialog";
import { EmptyState } from "@/components/common/empty-state";
import { MaskedValue } from "@/components/common/masked-value";
import { LicenceSheet } from "@/components/vehicles/licence-sheet";
import { VehicleActions } from "@/components/vehicles/vehicle-actions";
import { VehicleFormOverlay } from "@/components/vehicles/vehicle-form-overlay";
import { VehicleOverview } from "@/components/vehicles/vehicle-overview";
import { VehicleSlider } from "@/components/vehicles/vehicle-slider";

type VehicleGarageProps = { initialId?: string; startAdding?: boolean };

export function VehicleGarage({ initialId, startAdding = false }: VehicleGarageProps) {
  const vault = useVault();
  const { vehicles, actions } = vault;
  const licence = getLicence(vault);

  const [activeId, setActiveId] = useState(initialId);
  const [formOpen, setFormOpen] = useState(startAdding);
  const [editingId, setEditingId] = useState<string>();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Vehicle>();
  const [prevParams, setPrevParams] = useState({ initialId, startAdding });

  if (prevParams.initialId !== initialId || prevParams.startAdding !== startAdding) {
    setPrevParams({ initialId, startAdding });
    if (initialId) setActiveId(initialId);
    if (startAdding) {
      setEditingId(undefined);
      setFormOpen(true);
    }
  }

  const foundIndex = vehicles.findIndex((vehicle) => vehicle.id === activeId);
  const activeIndex = foundIndex === -1 ? 0 : foundIndex;
  const active = vehicles[activeIndex];
  useTrackAccess("vehicles", active?.id);
  const editing = vehicles.find((vehicle) => vehicle.id === editingId);
  const attention = vehicles.flatMap(getRenewals).filter(needsAttention).length;
  const missingLink = Boolean(initialId) && activeId === initialId && foundIndex === -1;
  const deleteRelations = useRelations(deleteTarget ? { collection: "vehicles", id: deleteTarget.id } : null);

  const missingNotice = missingLink && (
    <p role="status" className="flex items-center gap-2 rounded-lg bg-subtle px-3 py-2.5 text-sm text-muted-foreground">
      <CircleAlert className="size-4 shrink-0" aria-hidden />
      That vehicle isn&apos;t in your vault any more. It may have been deleted.
    </p>
  );

  function openAdd() {
    setEditingId(undefined);
    setFormOpen(true);
  }

  function handleSave(vehicle: Vehicle) {
    const isNew = !vehicles.some((item) => item.id === vehicle.id);
    actions.save("vehicles", vehicle);
    setActiveId(vehicle.id);
    setFormOpen(false);
    toast.success(isNew ? `${vehicleName(vehicle)} added` : `${vehicleName(vehicle)} saved`);
  }

  function confirmDelete() {
    if (!deleteTarget) return;
    const index = vehicles.findIndex((vehicle) => vehicle.id === deleteTarget.id);
    const neighbour = vehicles[index + 1] ?? vehicles[index - 1];
    setActiveId(neighbour?.id);
    const undo = actions.remove("vehicles", deleteTarget.id);
    setDeleteOpen(false);
    toast(`${vehicleName(deleteTarget)} deleted`, {
      action: {
        label: "Undo",
        onClick: () => {
          undo();
          setActiveId(deleteTarget.id);
        },
      },
    });
  }

  const overlays = (
    <>
      <VehicleFormOverlay
        open={formOpen}
        onOpenChange={setFormOpen}
        vehicle={editing}
        nextIndex={vehicles.length}
        onSave={handleSave}
      />
      <ConfirmDeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Delete ${deleteTarget ? vehicleName(deleteTarget) : "vehicle"}?`}
        description={deleteTarget ? deleteVehicleDescription(deleteTarget, deleteRelations.related.length) : ""}
        confirmLabel="Delete vehicle"
        onConfirm={confirmDelete}
      />
    </>
  );

  if (!active) {
    return (
      <>
        {missingNotice}
        <EmptyState
          icon={Car}
          title="Your garage is empty"
          description="Add your car or bike to keep its RC, insurance and PUC in one place, with reminders before they expire."
        >
          <Button className="h-11 px-4 md:h-9" onClick={openAdd}>
            <Plus aria-hidden />
            Add vehicle
          </Button>
        </EmptyState>
        {overlays}
      </>
    );
  }

  return (
    <div className="space-y-6 md:space-y-8">
      {missingNotice}
      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold tracking-tight md:text-xl">Your garage</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {plural(vehicles.length, "vehicle")}
              {attention > 0 ? ` · ${attention} ${attention === 1 ? "renewal needs" : "renewals need"} attention` : " · all papers in order"}
            </p>
          </div>
          <div className="flex gap-2">
            {licence && <LicenceSheet licence={licence} />}
            <Button className="h-11 px-3 md:h-9" onClick={openAdd}>
              <Plus aria-hidden />
              Add vehicle
            </Button>
          </div>
        </div>

        <VehicleSlider vehicles={vehicles} activeIndex={activeIndex} onActiveChange={(index) => setActiveId(vehicles[index]?.id)} onAdd={openAdd} />
      </div>

      <div key={active.id} className="space-y-6 border-t pt-6 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200 md:pt-8">
        <section aria-label={`${vehicleName(active)} summary`} className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0 space-y-2">
            <div className="min-w-0">
              <h2 className="truncate text-2xl font-semibold tracking-tight">{vehicleName(active)}</h2>
              <p className="mt-0.5 truncate text-sm text-muted-foreground">
                {[active.nickname && `${active.make} ${active.model}`, active.variant, active.colour].filter(Boolean).join(" · ") || "No details added yet"}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <MaskedValue label="Registration number" value={active.registrationNumber} sensitive={false} size="lg" className="-ml-0.5" />
              <span className="text-xs text-muted-foreground">
                Updated <span className="font-mono tabular-nums">{formatDate(active.updatedAt)}</span>
              </span>
            </div>
          </div>
          <VehicleActions
            vehicle={active}
            onEdit={() => {
              setEditingId(active.id);
              setFormOpen(true);
            }}
            onDelete={() => {
              setDeleteTarget(active);
              setDeleteOpen(true);
            }}
          />
        </section>

        <VehicleOverview vehicle={active} />
      </div>

      {overlays}
    </div>
  );
}
