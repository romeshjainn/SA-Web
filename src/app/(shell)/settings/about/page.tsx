import type { Metadata } from "next";
import { APP_VERSION, LICENCES } from "@/design-data/settings";
import { AboutThis, FactList, SettingsHeader, SettingsSection } from "@/features/settings/ui/parts";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  return (
    <>
      <SettingsHeader title="About" />

      <SettingsSection id="version" title="Version">
        <FactList
          items={[
            { label: "Version", value: <span className="font-mono">{APP_VERSION.version}</span> },
            { label: "Build", value: <span className="font-mono">{APP_VERSION.build}</span> },
            { label: "Channel", value: APP_VERSION.channel },
          ]}
        />
      </SettingsSection>

      <SettingsSection id="privacy" title="Privacy">
        <p className="max-w-prose text-base text-pretty text-text">Encrypted on your device before it leaves it. No ads, no selling data.</p>
        <AboutThis label="What our servers keep">
          The encrypted copy and the minimum needed to sync it: item ids, types, dates and versions. Analytics never see
          what&rsquo;s in your vault.
        </AboutThis>
      </SettingsSection>

      <SettingsSection id="limits" title="Limitations">
        <p className="max-w-prose text-base text-pretty text-text">
          Lose both your master password and recovery key, and your data can&rsquo;t be recovered.
        </p>
        <AboutThis label="All limitations">
          <ul className="flex list-disc flex-col gap-2 pl-5">
          <li>If you forget your master password and lose your recovery key, your data can&rsquo;t be recovered. Not by you, not by us.</li>
          <li>Encryption can&rsquo;t protect a device that&rsquo;s already compromised, such as one with malware or a harmful browser extension.</li>
          <li>Anything you copy sits on your clipboard until it&rsquo;s cleared, and other apps may read it.</li>
          <li>Web apps can&rsquo;t autofill other websites.</li>
          <li>This software hasn&rsquo;t had an independent security audit yet.</li>
          </ul>
        </AboutThis>
      </SettingsSection>

      <SettingsSection id="licences" title="Open-source licences">
        <AboutThis label={`${LICENCES.length} packages`}>
          <ul className="divide-y divide-border border-y border-border text-sm">
          {LICENCES.map((l) => (
            <li key={l.name} className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-3">
              <span className="text-text">{l.name}</span>
              <span className="text-muted">{l.licence}</span>
            </li>
          ))}
          </ul>
        </AboutThis>
      </SettingsSection>
    </>
  );
}
