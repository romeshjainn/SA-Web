import type { Metadata } from "next";
import { CheckIcon, InfoIcon } from "@/design-system/icons";
import { Skeleton } from "@/design-system/primitives";
import { ErrorState } from "@/design-system/states";
import { AboutThis, SettingsHeader, SettingsSection, readViewState, type SearchParams } from "@/features/settings/ui/parts";
import { PasskeysPanel } from "@/features/settings/ui/PasskeysPanel";

export const metadata: Metadata = { title: "Passkeys" };

export default async function PasskeysPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const view = readViewState(params.state);
  const unsupported = params.support === "none";
  return (
    <>
      <SettingsHeader
        title="Passkeys"
        description="Unlock with your fingerprint, face or device PIN. Your device handles the check; we never see it. Your master password still works and is still how you recover."
      />

      <div className="mb-8 flex items-center gap-3 rounded-md bg-sunken px-4 py-2.5" role="status">
        <span
          className={
            "inline-flex size-7 shrink-0 items-center justify-center rounded-pill " +
            (unsupported ? "bg-sunken text-muted" : "bg-success-soft text-success")
          }
        >
          {unsupported ? <InfoIcon size={16} /> : <CheckIcon size={16} />}
        </span>
        <p className="text-sm text-pretty text-muted">
          {unsupported ? (
            <>
              <span className="text-text">This browser can&rsquo;t unlock with a passkey.</span> Try a recent Chrome, Edge or Safari. Signing in still works.
            </>
          ) : (
            <>
              <span className="text-text">This browser supports passkey unlock.</span>
            </>
          )}
        </p>
      </div>

      <SettingsSection id="keys" title="Your passkeys">
        {view === "loading" ? (
          <div aria-busy="true" className="flex flex-col gap-4 rounded-lg border border-border bg-raised p-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex flex-col gap-2">
                <Skeleton className="w-1/3" />
                <Skeleton className="w-1/2" />
              </div>
            ))}
            <span className="sr-only">Loading passkeys…</span>
          </div>
        ) : view === "error" ? (
          <ErrorState title="Couldn't load passkeys" message="Check your connection and try again." level={3} />
        ) : (
          <PasskeysPanel initial={view === "empty" ? [] : undefined} />
        )}
      </SettingsSection>

      <AboutThis label="Good to know">
        <ul className="list-disc space-y-2 pl-5">
          <li>A passkey adds a faster way in. It doesn&rsquo;t replace your master password or recovery key.</li>
          <li>Removing a passkey here stops it working for this vault. Remove it from your device too.</li>
          <li>If you lose a device, remove its passkey and sign that device out under Security.</li>
          <li>Passkeys made on other devices may only sign you in, not unlock.</li>
        </ul>
      </AboutThis>
    </>
  );
}
