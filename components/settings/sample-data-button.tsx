"use client";

import { useState } from "react";
import { ListPlus } from "lucide-react";
import { toast } from "sonner";
import { plural } from "@/lib/format";
import { OWNER_NAME } from "@/lib/personal/owner";
import { addSampleData, buildSampleData } from "@/lib/sample-data";
import { useVault, useVaultSync } from "@/lib/vault-store";
import { Button } from "@/components/ui/button";

export function SampleDataButton() {
  const vault = useVault();
  const { phase, syncNow } = useVaultSync();
  const [busy, setBusy] = useState(false);

  async function handleAdd() {
    setBusy(true);
    try {
      const added = addSampleData(vault, buildSampleData(vault.profile.name.trim() || OWNER_NAME), vault.actions.save);
      if (added === 0) {
        toast.info("Sample data is already in your vault");
        return;
      }
      await vault.actions.flush();
      await syncNow();
      toast.success("Sample data added", { description: `${plural(added, "item")} ready to edit.` });
    } catch {
      toast.error("Couldn't finish adding sample data", { description: "Check your connection, then try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button variant="outline" className="h-11 gap-1.5 md:h-8" disabled={busy || phase !== "ready"} onClick={handleAdd}>
      <ListPlus aria-hidden />
      {busy ? "Adding…" : "Add samples"}
    </Button>
  );
}
