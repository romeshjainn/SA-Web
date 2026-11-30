"use client";

import { Download, Ellipsis, Pencil, Trash2 } from "lucide-react";
import type { Vehicle } from "@/lib/types";
import { vehicleName } from "@/lib/vehicles";
import { useDownloadFiles } from "@/components/files/use-download-files";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type VehicleActionsProps = { vehicle: Vehicle; onEdit: () => void; onDelete: () => void };

export function VehicleActions({ vehicle, onEdit, onDelete }: VehicleActionsProps) {
  const count = vehicle.documents.length;
  const downloadFiles = useDownloadFiles();

  return (
    <div className="flex gap-2">
      <Button variant="outline" className="h-11 flex-1 px-4 md:h-9 md:flex-none md:px-3" onClick={onEdit}>
        <Pencil aria-hidden />
        Edit
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon" className="size-11 md:size-9" aria-label={`More actions for ${vehicleName(vehicle)}`}>
            <Ellipsis aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuItem
            className="min-h-11 md:min-h-9"
            disabled={count === 0}
            onSelect={() => void downloadFiles(vehicle.documents.map((document) => document.file))}
          >
            <Download aria-hidden />
            Download all
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" className="min-h-11 md:min-h-9" onSelect={onDelete}>
            <Trash2 aria-hidden />
            Delete vehicle
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
