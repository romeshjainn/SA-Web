"use client";

import { Repeat } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CreditCard } from "@/lib/types";
import { formatShortDate, lastFour } from "@/lib/format";
import { creditCardFace } from "@/lib/cards";
import { getPaymentStatus, paymentToneClass } from "@/lib/credit-cards";
import { PaymentCard } from "@/components/cards/payment-card";
import { SelectableStrip } from "@/components/common/selectable-strip";

type CreditCardCarouselProps = {
  cards: CreditCard[];
  selectedId: string;
  revealedId?: string;
  onSelect: (id: string) => void;
  onAdd: () => void;
};

function captionFor(card: CreditCard) {
  const status = getPaymentStatus(card);
  if (status.tone === "paid") return { status, text: "Paid" };
  if (status.tone === "overdue") return { status, text: "Overdue" };
  return { status, text: `Due ${formatShortDate(status.dueDate)}` };
}

export function CreditCardCarousel({ cards, selectedId, revealedId, onSelect, onAdd }: CreditCardCarouselProps) {
  return (
    <SelectableStrip
      items={cards}
      selectedId={selectedId}
      onSelect={onSelect}
      getId={(card) => card.id}
      getLabel={(card) => `${card.nickname}, ${creditCardFace(card).bankName} card ending ${lastFour(card.number)}`}
      label="Your credit cards"
      noun="Card"
      addLabel="Add card"
      onAdd={onAdd}
      itemClassName="w-72 rounded-2xl sm:w-80"
      addClassName="aspect-[1.586/1] self-start"
      renderItem={(card) => <PaymentCard card={creditCardFace(card)} kind="Credit" revealed={card.id === revealedId} />}
      renderCaption={(card, selected) => {
        const { status, text } = captionFor(card);
        return (
          <span className="mt-2.5 flex items-center justify-between gap-2 px-1 text-xs">
            <span className={cn("truncate font-medium", !selected && "text-muted-foreground")}>{card.nickname}</span>
            <span className={cn("flex shrink-0 items-center gap-1", paymentToneClass[status.tone])}>
              {status.tone === "autopay" && <Repeat className="size-3.5" aria-hidden />}
              {text}
            </span>
          </span>
        );
      }}
    />
  );
}
