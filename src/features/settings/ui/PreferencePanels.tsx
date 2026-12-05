"use client";
import { useState } from "react";
import { MonitorIcon, MoonIcon, SunIcon, type IconComponent } from "@/design-system/icons";
import { Field, RadioGroup, Select, Switch } from "@/design-system/primitives";
import { useTheme, type ThemePreference } from "@/design-system/theme";
import { cx } from "@/design-system/utils/cx";
import { NOTIFICATION_GROUPS } from "@/design-data/settings";

const THEME_OPTIONS: { value: ThemePreference; label: string; icon: IconComponent }[] = [
  { value: "system", label: "Match device", icon: MonitorIcon },
  { value: "light", label: "Light", icon: SunIcon },
  { value: "dark", label: "Dark", icon: MoonIcon },
];

/** Three large choice tiles; native radios underneath keep arrow-key behaviour. */
export function ThemePanel() {
  const { preference, setPreference } = useTheme();
  return (
    <fieldset>
      <legend className="sr-only">Theme</legend>
      <div className="grid grid-cols-3 gap-3">
        {THEME_OPTIONS.map(({ value, label, icon: Icon }) => {
          const checked = preference === value;
          return (
            <label
              key={value}
              className={cx(
                "flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border px-2 py-4 text-sm transition-colors duration-[var(--pv-dur-fast)] ease-pv",
                "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus",
                checked ? "border-accent bg-accent-soft text-text" : "border-border bg-raised text-muted hover:text-text",
              )}
            >
              <input
                type="radio"
                name="theme"
                value={value}
                checked={checked}
                onChange={() => setPreference(value)}
                className="sr-only"
              />
              <Icon size={24} className={checked ? "text-accent" : undefined} />
              {label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function DisplayPanel() {
  const [density, setDensity] = useState("comfortable");
  const [motion, setMotion] = useState(false);
  const [numbers, setNumbers] = useState(true);
  return (
    <div className="flex flex-col gap-6">
      <RadioGroup
        legend="Density"
        name="density"
        value={density}
        onValueChange={setDensity}
        options={[
          { value: "comfortable", label: "Comfortable" },
          { value: "compact", label: "Compact" },
        ]}
      />
      <div className="flex flex-col gap-2">
        <Switch label="Reduce motion" checked={motion} onCheckedChange={setMotion} />
        <Switch
          label="Hide amounts on Home"
          checked={!numbers}
          onCheckedChange={(v) => setNumbers(!v)}
        />
      </div>
    </div>
  );
}

export function RegionPanel() {
  const [locale, setLocale] = useState("en-IN");
  const sample = new Intl.NumberFormat(locale, { style: "currency", currency: "INR" }).format(1234567.5);
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <Field>
        <Field.Label>Default currency</Field.Label>
        <Select name="currency" defaultValue="INR">
          <option value="INR">Indian rupee (₹)</option>
          <option value="USD">US dollar ($)</option>
          <option value="EUR">Euro (€)</option>
          <option value="GBP">British pound (£)</option>
          <option value="AED">UAE dirham</option>
          <option value="SGD">Singapore dollar</option>
        </Select>
      </Field>
      <Field>
        <Field.Label>Number and date format</Field.Label>
        <Field.Hint>
          Example: <span className="tabular text-text">{sample}</span>
        </Field.Hint>
        <Select name="locale" value={locale} onChange={(e) => setLocale(e.target.value)}>
          <option value="en-IN">English (India): lakh and crore</option>
          <option value="en-GB">English (UK)</option>
          <option value="en-US">English (US)</option>
          <option value="hi-IN">Hindi (India)</option>
        </Select>
      </Field>
    </div>
  );
}

export function NotificationsPanel() {
  const [prefs, setPrefs] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(NOTIFICATION_GROUPS.flatMap((g) => g.prefs.map((p) => [p.id, p.defaultOn]))),
  );
  return (
    <div className="flex flex-col gap-8">
      {NOTIFICATION_GROUPS.map((group) => (
        <fieldset key={group.title} className="flex flex-col gap-2">
          <legend className="mb-1 text-sm text-subtle">{group.title}</legend>
          {group.prefs.map((p) => (
            <Switch
              key={p.id}
              label={p.label}
              checked={prefs[p.id] ?? false}
              onCheckedChange={(v) => setPrefs((all) => ({ ...all, [p.id]: v }))}
            />
          ))}
        </fieldset>
      ))}
    </div>
  );
}

export function DeliveryPanel() {
  const [push, setPush] = useState(false);
  return (
    <div className="flex flex-col gap-6">
      <Switch
        label="Notifications on this device"
        description="Never shows item names, numbers or passwords."
        checked={push}
        onCheckedChange={setPush}
      />
      <div className="grid gap-6 sm:grid-cols-2">
        <Field>
          <Field.Label>Remind me</Field.Label>
          <Select name="lead" defaultValue="30">
            <option value="7">7 days before</option>
            <option value="30">30 days before</option>
            <option value="60">60 days before</option>
            <option value="90">90 days before</option>
          </Select>
        </Field>
        <Field>
          <Field.Label>Quiet hours</Field.Label>
          <Select name="quiet" defaultValue="22-7">
            <option value="off">Off</option>
            <option value="22-7">10 pm to 7 am</option>
            <option value="21-8">9 pm to 8 am</option>
          </Select>
        </Field>
      </div>
    </div>
  );
}
