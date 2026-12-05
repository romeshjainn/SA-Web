export interface SkipLinkProps {
  /** id of the main landmark. Default "main". */
  targetId?: string;
  children?: string;
}

/** First focusable element on every page; visible only when focused. */
export function SkipLink({ targetId = "main", children = "Skip to content" }: SkipLinkProps) {
  return (
    <a
      href={`#${targetId}`}
      className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:inline-flex focus:min-h-touch focus:items-center focus:rounded-md focus:bg-raised focus:px-4 focus:text-sm focus:text-text focus:shadow-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      {children}
    </a>
  );
}
