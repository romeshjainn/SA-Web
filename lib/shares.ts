import type { LucideIcon } from "lucide-react";
import { FileX, Files } from "lucide-react";
import type { Share, ShareLink, ShareStatus, VaultDocument } from "@/lib/types";
import { getDocumentType } from "@/lib/document-types";

const URGENT_MS = 86_400_000;

export function shareStatus(share: Share): ShareStatus {
  if (share.status === "active" && Date.parse(share.link.expiresAt) <= Date.now()) return "expired";
  return share.status;
}

export function shareEndedAt(share: Share) {
  return share.endedAt ?? share.link.expiresAt;
}

export function isUrgent(share: Share) {
  return shareStatus(share) === "active" && Date.parse(share.link.expiresAt) - Date.now() < URGENT_MS;
}

export function remainingFraction(link: ShareLink) {
  const total = Date.parse(link.expiresAt) - Date.parse(link.createdAt);
  if (total <= 0) return 0;
  return Math.min(1, Math.max(0, (Date.parse(link.expiresAt) - Date.now()) / total));
}

export function compareShares(a: Share, b: Share) {
  const aLive = shareStatus(a) === "active";
  const bLive = shareStatus(b) === "active";
  if (aLive !== bLive) return aLive ? -1 : 1;
  if (aLive) return Date.parse(a.link.expiresAt) - Date.parse(b.link.expiresAt);
  return Date.parse(shareEndedAt(b)) - Date.parse(shareEndedAt(a));
}

export type ShareHeading = { title: string; icon: LucideIcon; accent: string };

export function shareHeading(documents: VaultDocument[]): ShareHeading {
  const [first] = documents;
  if (!first) return { title: "Deleted document", icon: FileX, accent: "bg-muted text-muted-foreground" };
  if (documents.length > 1)
    return { title: `${first.title} + ${documents.length - 1} more`, icon: Files, accent: "bg-primary/10 text-primary" };
  const config = getDocumentType(first.type);
  return { title: first.title, icon: config.icon, accent: config.accent };
}

export function shareRecipient(link: ShareLink) {
  return link.recipient ?? "Anyone with the link";
}
