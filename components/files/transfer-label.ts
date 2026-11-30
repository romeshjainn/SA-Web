import type { TransferProgress } from "@/lib/files/types";
import { transferFraction } from "@/lib/files/use-attachment";

export function transferPercent(progress: TransferProgress | null): number {
  return Math.round(transferFraction(progress) * 100);
}

export function transferLabel(progress: TransferProgress | null): string {
  switch (progress?.phase) {
    case "validating":
      return "Checking file…";
    case "encrypting":
      return "Encrypting…";
    case "uploading":
      return `Uploading ${transferPercent(progress)}%`;
    case "saving":
      return "Saving…";
    case "downloading":
      return `Downloading ${transferPercent(progress)}%`;
    case "verifying":
      return "Verifying…";
    case "decrypting":
      return "Decrypting…";
    default:
      return "Preparing…";
  }
}
