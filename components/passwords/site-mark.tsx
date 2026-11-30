import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import type { Credential } from "@/lib/types";
import { credentialCategories } from "@/lib/credentials";

function monogram(name: string) {
  const words = name.replace(/[^A-Za-z0-9 ]/g, " ").trim().split(/\s+/);
  return (words.length > 1 && words[1].length > 1 ? words[0][0] + words[1][0] : words[0].slice(0, 1)).toUpperCase();
}

const siteMark = cva(
  "inline-flex shrink-0 items-center justify-center font-semibold tracking-tight ring-1 ring-current/10 ring-inset select-none",
  {
    variants: {
      size: {
        sm: "size-9 rounded-lg text-sm",
        md: "size-10 rounded-lg text-sm",
        lg: "size-12 rounded-xl text-base",
      },
    },
    defaultVariants: { size: "md" },
  }
);

type SiteMarkProps = { credential: Pick<Credential, "name" | "category"> } & VariantProps<typeof siteMark> &
  React.ComponentProps<"span">;

export function SiteMark({ credential, size, className, ...props }: SiteMarkProps) {
  return (
    <span
      aria-hidden
      className={cn(siteMark({ size }), credentialCategories[credential.category].tint, className)}
      {...props}
    >
      {monogram(credential.name || "?")}
    </span>
  );
}
