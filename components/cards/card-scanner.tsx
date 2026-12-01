"use client";

import { useState } from "react";
import { ScanLine } from "lucide-react";
import { toast } from "sonner";
import type { CardScan } from "@/lib/card-scan/parse";
import { Button } from "@/components/ui/button";
import { CardScannerPanel } from "@/components/cards/card-scanner-panel";

type CardScannerProps = {
  onScan: (scan: CardScan) => void;
};

export function CardScanner({ onScan }: CardScannerProps) {
  const [scanning, setScanning] = useState(false);
  const [attempt, setAttempt] = useState(0);

  if (!scanning) {
    return (
      <Button type="button" variant="outline" className="h-11 w-full" onClick={() => setScanning(true)}>
        <ScanLine className="size-4 text-muted-foreground" aria-hidden />
        Scan card
      </Button>
    );
  }

  return (
    <CardScannerPanel
      key={attempt}
      onScan={(scan) => {
        setScanning(false);
        onScan(scan);
        toast(scan.expiry ? "Card scanned" : "Card number scanned", {
          description: scan.expiry ? "Check the details before saving." : "Add the expiry, and check the number before saving.",
        });
      }}
      onCancel={() => setScanning(false)}
      onRetry={() => setAttempt((current) => current + 1)}
    />
  );
}
