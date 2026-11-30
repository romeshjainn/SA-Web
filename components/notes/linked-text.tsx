import { cn } from "@/lib/utils";
import { linkify } from "@/lib/notes";

type LinkedTextProps = { text: string; className?: string };

export function LinkedText({ text, className }: LinkedTextProps) {
  return (
    <p className={cn("break-words whitespace-pre-line", className)}>
      {linkify(text).map((segment, index) =>
        segment.kind === "link" ? (
          <a
            key={index}
            href={segment.href}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-sm text-primary underline decoration-primary/30 underline-offset-2 outline-none hover:decoration-primary focus-visible:ring-2 focus-visible:ring-ring"
          >
            {segment.value}
          </a>
        ) : (
          segment.value
        )
      )}
    </p>
  );
}
