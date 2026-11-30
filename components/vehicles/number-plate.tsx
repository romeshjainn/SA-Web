import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const plate = cva(
  "inline-flex items-stretch overflow-hidden rounded-md border font-mono font-semibold tracking-wider tabular-nums whitespace-nowrap",
  {
    variants: {
      kind: {
        standard: "border-foreground/15 bg-card text-foreground",
        electric: "border-success/35 bg-success/10 text-success",
      },
      size: {
        default: "text-xs",
        lg: "text-sm md:text-base",
      },
    },
    defaultVariants: { kind: "standard", size: "default" },
  },
);

type NumberPlateProps = { number: string } & VariantProps<typeof plate> & React.ComponentProps<"span">;

export function NumberPlate({ number, kind, size, className, ...props }: NumberPlateProps) {
  return (
    <span className={cn(plate({ kind, size }), className)} {...props}>
      <span
        aria-hidden
        className="flex items-center bg-cat-identity/12 px-1 text-xs font-medium tracking-normal text-cat-identity"
      >
        IND
      </span>
      <span className={cn("px-2 py-1", size === "lg" && "px-2.5 py-1.5")}>{number}</span>
    </span>
  );
}
