import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import type { BankId } from "@/lib/types";
import { banks } from "@/lib/banks";

const bankMark = cva("flex shrink-0 items-center justify-center font-semibold tracking-tight select-none", {
  variants: {
    size: {
      sm: "size-7 rounded-md text-xs",
      md: "size-10 rounded-lg text-base",
      lg: "size-12 rounded-xl text-lg",
    },
  },
  defaultVariants: { size: "md" },
});

type BankMarkProps = { bank: BankId } & VariantProps<typeof bankMark> & React.ComponentProps<"span">;

export function BankMark({ bank, size, className, ...props }: BankMarkProps) {
  return (
    <span aria-hidden className={cn(bankMark({ size }), banks[bank].accent, className)} {...props}>
      {banks[bank].monogram}
    </span>
  );
}
