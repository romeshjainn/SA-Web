import { Gauge } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Vehicle } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { formatKm, getRenewals, getVehicleType, renewalToneStyles, vehicleName, vehicleTones } from "@/lib/vehicles";
import { NumberPlate } from "@/components/vehicles/number-plate";
import { VehicleIllustration } from "@/components/vehicles/vehicle-illustration";

type VehicleCardProps = { vehicle: Vehicle } & React.ComponentProps<"article">;

export function VehicleCard({ vehicle, className, ...props }: VehicleCardProps) {
  const type = getVehicleType(vehicle.type);
  const TypeIcon = type.icon;
  const renewals = getRenewals(vehicle).filter((renewal) => renewal.key === "insurance" || renewal.key === "puc");

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-xl border bg-card shadow-card transition-[border-color,box-shadow] duration-200 ease-out-quart",
        className,
      )}
      {...props}
    >
      <div className={cn("flex h-20 items-stretch justify-between gap-3 bg-current/6 pl-4", vehicleTones[vehicle.tone])}>
        <div className="flex flex-col justify-between py-3">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-md bg-card/70 px-2 py-1 text-xs font-medium whitespace-nowrap text-foreground/80">
            <TypeIcon className="size-3.5 text-current" aria-hidden />
            {type.label}
            <span className="text-muted-foreground">· {vehicle.fuel}</span>
          </span>
          {vehicle.year && <span className="font-mono text-xs text-muted-foreground tabular-nums">{vehicle.year}</span>}
        </div>
        <VehicleIllustration type={vehicle.type} className="w-28 shrink-0 self-end sm:w-32 xl:w-36" />
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold tracking-tight">
            {vehicleName(vehicle)}
          </h3>
          <p className="truncate text-sm text-muted-foreground">
            {[vehicle.nickname && `${vehicle.make} ${vehicle.model}`, vehicle.colour].filter(Boolean).join(" · ") || type.label}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <NumberPlate number={vehicle.registrationNumber} kind={vehicle.fuel === "Electric" ? "electric" : "standard"} />
          {vehicle.service.odometerKm !== undefined && (
            <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground tabular-nums">
              <Gauge className="size-3.5" aria-hidden />
              {formatKm(vehicle.service.odometerKm)}
            </span>
          )}
        </div>

        <ul className="mt-auto flex flex-wrap gap-x-4 gap-y-1 border-t pt-3 text-xs">
          {renewals.map((renewal) => {
            const tone = renewalToneStyles[renewal.tone];
            return (
              <li key={renewal.key} className="flex min-w-0 items-center gap-1.5">
                <span className="text-muted-foreground">{renewal.label}</span>
                <span className={cn("size-1.5 shrink-0 rounded-full", tone.dot)} aria-hidden />
                <span className={cn("truncate", renewal.tone === "valid" ? "text-foreground/80" : cn("font-medium", tone.text))}>
                  {renewal.tone === "valid" && renewal.date ? formatDate(renewal.date) : renewal.status}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </article>
  );
}
