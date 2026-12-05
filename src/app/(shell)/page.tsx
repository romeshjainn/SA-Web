import { KeyIcon } from "@/design-system/icons";
import { Button } from "@/design-system/primitives";
import { EmptyState } from "@/design-system/states";
import { HomeSearch } from "@/shared/ui/shell";
import { HomeOverview } from "@/shared/ui/shell/home/HomeOverview";

/**
 * Home: a calm overview. Net worth first, then what's coming up; everything else sits behind
 * tabs or the "Customise home" sheet (progressive disclosure). `?state=empty` shows a new vault.
 */
export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { state } = await searchParams;
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-8 sm:px-6 md:pt-12 lg:px-10">
      <h1 className="font-display text-3xl font-semibold tracking-tight text-text">Overview</h1>
      <p className="mt-1 text-base text-muted">Thursday, 26 November</p>

      <div className="mt-6 md:hidden">
        <HomeSearch />
      </div>

      {state === "empty" ? (
        <EmptyState
          className="mt-12"
          icon={<KeyIcon size={20} />}
          title="Your vault is empty"
          description="Start with the login you use most. Everything you add is encrypted on this device first."
          action={<Button href="/passwords">Add your first password</Button>}
        />
      ) : (
        <HomeOverview />
      )}
    </div>
  );
}
