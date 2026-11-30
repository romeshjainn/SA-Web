import { SettingsList } from "@/components/settings/settings-list";

export default function SettingsLayout({ children }: LayoutProps<"/settings">) {
  return (
    <div className="mx-auto grid max-w-5xl lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-10">
      <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
        <SettingsList />
      </aside>
      <div className="min-w-0 max-w-2xl">{children}</div>
    </div>
  );
}
