"use client";

import { CircleAlert, CircleCheck, FileBadge, Gauge, Leaf, ListPlus, ShieldCheck, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Vehicle } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { getLicence } from "@/lib/selectors";
import { useVault } from "@/lib/vault-store";
import { formatKm, getRenewals, getSpecFields, licenceCovers, renewalToneStyles, type Renewal } from "@/lib/vehicles";
import { DetailAccordion, DetailAccordionSection } from "@/components/common/detail-accordion";
import { DetailRows } from "@/components/vehicles/detail-rows";
import { NeedsAttention } from "@/components/vehicles/needs-attention";
import { VehicleDocuments } from "@/components/vehicles/vehicle-documents";
import { RelatedItemsSection } from "@/components/relations/related-items-section";

type VehicleOverviewProps = { vehicle: Vehicle } & React.ComponentProps<"div">;

function RenewalMeta({ renewal }: { renewal?: Renewal }) {
  if (!renewal) return null;
  return <span className={cn(renewal.tone !== "valid" && renewalToneStyles[renewal.tone].text)}>{renewal.status}</span>;
}

export function VehicleOverview({ vehicle, className, ...props }: VehicleOverviewProps) {
  const vault = useVault();
  const licence = getLicence(vault);
  const { registration, ownership, insurance, puc, service } = vehicle;
  const renewals = getRenewals(vehicle);
  const find = (key: Renewal["key"]) => renewals.find((renewal) => renewal.key === key);
  const vehicleClass = registration.vehicleClass;
  const covered = licence ? licenceCovers(licence.values.classes, vehicleClass) : false;

  return (
    <div className={cn("space-y-6", className)} {...props}>
      <NeedsAttention renewals={renewals} />

      <VehicleDocuments vehicle={vehicle} />

      <RelatedItemsSection item={{ collection: "vehicles", id: vehicle.id }} title="Linked items" />

      <section aria-labelledby="vehicle-details-heading" className="space-y-2.5">
        <h3 id="vehicle-details-heading" className="text-base font-semibold">
          Details
        </h3>
        <DetailAccordion>
          <DetailAccordionSection value="registration" title="Registration" icon={FileBadge} meta={<RenewalMeta renewal={find("registration")} />}>
            <DetailRows
              rows={[
                { label: "Registration number", value: vehicle.registrationNumber, copy: true },
                { label: "Registering RTO", value: registration.rto },
                { label: "Vehicle class", value: vehicleClass, mono: true },
                { label: "Registered on", value: registration.registeredOn && formatDate(registration.registeredOn), mono: true },
                { label: "Valid till", value: registration.validTill && formatDate(registration.validTill), mono: true },
                { label: "Chassis number", value: registration.chassisNumber, sensitive: true },
                { label: "Engine number", value: registration.engineNumber, sensitive: true },
                { label: "Registered owner", value: ownership.owner },
                { label: "Ownership", value: ownership.serial },
                { label: "Purchased on", value: ownership.purchasedOn && formatDate(ownership.purchasedOn), mono: true },
                { label: "Dealer", value: ownership.dealer },
                { label: "Hypothecation", value: ownership.financer },
              ]}
            />
            {vehicleClass && (
              <p className="mt-2 flex items-center gap-2 border-t pt-3 text-sm text-muted-foreground">
                {covered ? (
                  <CircleCheck className="size-4 shrink-0 text-success" aria-hidden />
                ) : (
                  <CircleAlert className="size-4 shrink-0 text-warning" aria-hidden />
                )}
                {!licence
                  ? "No driving licence saved in Documents"
                  : covered
                    ? `Your driving licence covers ${vehicleClass}`
                    : `Your driving licence doesn't cover ${vehicleClass}`}
              </p>
            )}
          </DetailAccordionSection>

          <DetailAccordionSection value="insurance" title="Insurance" icon={ShieldCheck} meta={<RenewalMeta renewal={find("insurance")} />}>
            <DetailRows
              rows={[
                { label: "Insurer", value: insurance.provider },
                { label: "Policy number", value: insurance.policyNumber, copy: true },
                { label: "Plan", value: insurance.plan },
                { label: "Valid till", value: insurance.validTill && formatDate(insurance.validTill), mono: true },
                { label: "No-claim bonus", value: insurance.ncb, mono: true },
                { label: "IDV", value: insurance.idv, mono: true },
                { label: "Premium", value: insurance.premium, mono: true },
              ]}
            />
          </DetailAccordionSection>

          <DetailAccordionSection value="puc" title="Pollution certificate (PUC)" icon={Leaf} meta={<RenewalMeta renewal={find("puc")} />}>
            {vehicle.fuel === "Electric" ? (
              <p className="text-sm text-muted-foreground">Electric vehicles are exempt from PUC checks.</p>
            ) : (
              <DetailRows
                rows={[
                  { label: "Certificate number", value: puc?.certificateNumber, copy: true },
                  { label: "Valid till", value: puc?.validTill && formatDate(puc.validTill), mono: true },
                  { label: "Testing centre", value: puc?.centre },
                ]}
              />
            )}
          </DetailAccordionSection>

          <DetailAccordionSection value="service" title="Service" icon={Wrench} meta={<RenewalMeta renewal={find("service")} />}>
            <DetailRows
              rows={[
                { label: "Odometer", value: service.odometerKm !== undefined ? formatKm(service.odometerKm) : undefined, mono: true },
                { label: "Last service", value: service.lastServiceOn && formatDate(service.lastServiceOn), mono: true },
                { label: "Next service", value: service.nextServiceOn && formatDate(service.nextServiceOn), mono: true },
                { label: "Workshop", value: service.workshop },
              ]}
            />
          </DetailAccordionSection>

          <DetailAccordionSection value="specs" title="Specs" icon={Gauge}>
            <DetailRows
              rows={[
                { label: "Variant", value: vehicle.variant },
                { label: "Year", value: vehicle.year ? String(vehicle.year) : undefined, mono: true },
                { label: "Fuel", value: vehicle.fuel },
                { label: "Colour", value: vehicle.colour },
                ...getSpecFields(vehicle.type, vehicle.fuel).map((spec) => ({ label: spec.label, value: vehicle.specs[spec.key] })),
              ]}
            />
          </DetailAccordionSection>

          {vehicle.customFields.length > 0 && (
            <DetailAccordionSection value="custom" title="Custom fields" icon={ListPlus} meta={vehicle.customFields.length}>
              <DetailRows rows={vehicle.customFields.map((field) => ({ label: field.label, value: field.value, copy: true }))} />
            </DetailAccordionSection>
          )}
        </DetailAccordion>
      </section>
    </div>
  );
}
