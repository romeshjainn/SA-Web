import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Button, Kbd, type BadgeTone } from "@/design-system/primitives";
import { DownloadIcon } from "@/design-system/icons";
import { CAPABILITIES, type CapabilityStatus } from "@/design-data/settings";
import { AboutThis, SettingsHeader, SettingsSection } from "@/features/settings/ui/parts";

export const metadata: Metadata = { title: "Autofill and browser" };

const STATUS: Record<CapabilityStatus, { label: string; tone: BadgeTone }> = {
  supported: { label: "Works", tone: "success" },
  partial: { label: "Some devices", tone: "warning" },
  unsupported: { label: "Not possible", tone: "neutral" },
  "not-built": { label: "Not built", tone: "neutral" },
};

export default function AutofillPage() {
  return (
    <>
      <SettingsHeader
        title="Autofill and browser"
        description="Browsers don't let web apps fill passwords into other sites, so there's no automatic autofill. Here's what does work."
      />

      <SettingsSection id="fast" title="Sign in somewhere, quickly">
        <ol className="flex flex-col gap-4">
          {[
            <>
              Press <Kbd>Ctrl</Kbd> <Kbd>K</Kbd> (or tap Search) and type the site&rsquo;s name.
            </>,
            <>Copy the username, paste it, then copy and paste the password.</>,
            <>
              The clipboard clears itself after 30 seconds.{" "}
              <Link href="/settings/security#locking" className="text-accent underline underline-offset-4">
                Change the time
              </Link>
            </>,
          ].map((text, i) => (
            <li key={i} className="flex gap-4">
              <span className="font-display text-2xl leading-none text-subtle tabular" aria-hidden="true">
                {i + 1}
              </span>
              <p className="pt-1 text-base text-pretty text-text">{text}</p>
            </li>
          ))}
        </ol>
      </SettingsSection>

      <SettingsSection id="matrix" title="What this browser can do">
        <ul className="divide-y divide-border border-y border-border">
          {CAPABILITIES.map((c) => {
            const s = STATUS[c.status];
            return (
              <li key={c.id} className="flex min-h-14 items-center justify-between gap-4 py-2">
                <p className="text-base text-text">{c.name}</p>
                <Badge tone={s.tone}>{s.label}</Badge>
              </li>
            );
          })}
        </ul>
      </SettingsSection>

      <SettingsSection
        id="install"
        title="Install the app"
        description="Own window, works offline once unlocked."
        action={
          <Button variant="secondary" leadingIcon={<DownloadIcon size={18} />}>
            Install
          </Button>
        }
      >
        <AboutThis label="On iPhone or iPad">Open this page in Safari, tap Share, then Add to Home Screen.</AboutThis>
      </SettingsSection>

      <SettingsSection id="browser-save" title="Your browser's password manager">
        <p className="max-w-prose text-base text-pretty text-text">On a shared computer, don&rsquo;t let the browser save your master password.</p>
        <AboutThis label="Why">
          Our sign-in form is marked up so your browser can offer to save your account password. If it saves your master
          password too, anyone who can use this browser profile can unlock your vault. On a shared computer, say no. Prefer a{" "}
          <Link href="/settings/passkeys" className="text-accent underline underline-offset-4">
            passkey
          </Link>
          .
        </AboutThis>
      </SettingsSection>
    </>
  );
}
