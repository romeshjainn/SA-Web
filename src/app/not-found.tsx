import type { Metadata } from "next";
import { Button } from "@/design-system/primitives";
import { EmptyState } from "@/design-system/states";

export const metadata: Metadata = { title: "Not found" };

/** 404 for any unknown URL. Reveals nothing about whether a record exists. */
export default function NotFound() {
  return (
    <main id="main" tabIndex={-1} className="flex min-h-dvh items-center focus:outline-none">
      <div className="mx-auto w-full max-w-md px-4 py-16 sm:px-6">
        <h1 className="sr-only">Page not found</h1>
        <EmptyState
          title="There's nothing here"
          description="The address may be mistyped, or the page has moved."
          action={<Button href="/">Go to your vault</Button>}
        />
      </div>
    </main>
  );
}
