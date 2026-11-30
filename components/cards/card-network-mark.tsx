import { cn } from "@/lib/utils";
import type { CardNetwork } from "@/lib/types";
import { networkLabels } from "@/lib/cards";

type CardNetworkMarkProps = { network: CardNetwork } & React.ComponentProps<"span">;

export function CardNetworkMark({ network, className, ...props }: CardNetworkMarkProps) {
  return (
    <span role="img" aria-label={networkLabels[network]} className={cn("inline-flex items-center", className)} {...props}>
      {network === "visa" && <span className="text-xl font-black tracking-tight italic">VISA</span>}
      {network === "mastercard" && (
        <span className="flex items-center">
          <span className="size-6 rounded-full bg-face-foreground/85" />
          <span className="-ml-2.5 size-6 rounded-full bg-face-foreground/45" />
        </span>
      )}
      {network === "rupay" && (
        <span className="flex items-center gap-0.5 text-lg font-bold tracking-tight italic">
          RuPay
          <span className="flex flex-col gap-px">
            <span className="h-1.5 w-1 -skew-x-12 rounded-[1px] bg-face-foreground/85" />
            <span className="h-1.5 w-1 -skew-x-12 rounded-[1px] bg-face-foreground/45" />
          </span>
        </span>
      )}
      {network === "amex" && (
        <span className="rounded-sm border border-face-foreground/60 px-1.5 py-0.5 text-xs leading-none font-black tracking-wider">AMEX</span>
      )}
    </span>
  );
}
