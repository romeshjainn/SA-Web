import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findSettingsSection, settingsSections } from "@/components/settings/settings-sections";
import { SettingsDetail } from "@/components/settings/settings-detail";

export const metadata: Metadata = { title: "Settings" };

export function generateStaticParams() {
  return settingsSections.map((section) => ({ section: section.id }));
}

export default async function SettingsSectionPage({ params }: PageProps<"/settings/[section]">) {
  const { section: id } = await params;
  const section = findSettingsSection(id);
  if (!section) notFound();

  return <SettingsDetail section={section} />;
}
