import { cn } from "@/lib/utils";
import type { TransferProgress } from "@/lib/files/types";
import { transferPercent } from "@/components/files/transfer-label";

type TransferBarProps = {
  progress: TransferProgress | null;
  label: string;
  className?: string;
};

export function TransferBar({ progress, label, className }: TransferBarProps) {
  const determinate = progress !== null && progress.total > 0 && (progress.phase === "uploading" || progress.phase === "downloading");
  return (
    <progress
      aria-label={label}
      max={100}
      value={determinate ? transferPercent(progress) : undefined}
      className={cn(
        "block h-1 w-full appearance-none overflow-hidden rounded-full bg-muted [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-primary [&::-webkit-progress-value]:transition-[width] [&::-webkit-progress-value]:duration-150",
        className,
      )}
    />
  );
}
