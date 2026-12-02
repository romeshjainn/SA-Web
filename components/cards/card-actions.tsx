"use client";

import { Check, ClipboardCopy, MoreHorizontal, Pencil, Share2, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { cardDetailsText, type CardFace } from "@/lib/cards";
import { copyText, useCopy } from "@/lib/use-copy";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type CardActionsProps = {
  face: CardFace;
  name: string;
  onEdit: () => void;
  onDelete: () => void;
  className?: string;
};

const action = "h-11 flex-1 px-0 sm:flex-none sm:px-2.5 md:h-9";

export function CardActions({ face, name, onEdit, onDelete, className }: CardActionsProps) {
  const { copied, copy } = useCopy();
  const text = cardDetailsText(face, name);

  async function share() {
    if (navigator.share) {
      await navigator.share({ title: name, text }).catch(() => undefined);
      return;
    }
    await copyText(text, "Card summary");
  }

  return (
    <div className={cn("flex gap-2", className)}>
      <Button variant="outline" className={action} aria-label={`Copy ${name} summary`} onClick={() => copy(text, "Card summary")}>
        {copied ? <Check className="text-success" aria-hidden /> : <ClipboardCopy aria-hidden />}
        Copy summary
      </Button>
      <Button variant="outline" className={action} aria-label={`Edit ${name}`} onClick={onEdit}>
        <Pencil aria-hidden />
        Edit
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon" className="size-11 shrink-0 md:size-9" aria-label={`More actions for ${name}`}>
            <MoreHorizontal aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-44">
          <DropdownMenuItem className="min-h-11 md:min-h-8" onSelect={share}>
            <Share2 aria-hidden />
            Share summary
          </DropdownMenuItem>
          <DropdownMenuItem className="min-h-11 md:min-h-8" variant="destructive" onSelect={onDelete}>
            <Trash2 aria-hidden />
            Delete card
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
