"use client";

import { useId, useState } from "react";
import { Check, Copy, Minus, Plus, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { generatePassword as generateSecurePassword, PASSWORD_LENGTH_LIMITS } from "@/lib/crypto/password-generator";
import { useCopy } from "@/lib/use-copy";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { StrengthMeter } from "@/components/passwords/strength-meter";

type CharSet = "upper" | "lower" | "numbers" | "symbols";
type GeneratorOptions = { length: number; sets: Record<CharSet, boolean>; avoidAmbiguous: boolean };

const AMBIGUOUS = /[Il1O0o]/g;
const MAX_AMBIGUOUS_ATTEMPTS = 1_000;
const MIN_LENGTH = 8;
const MAX_LENGTH = 64;

const charSetOptions: { id: CharSet; label: string; sample: string }[] = [
  { id: "upper", label: "Uppercase", sample: "A–Z" },
  { id: "lower", label: "Lowercase", sample: "a–z" },
  { id: "numbers", label: "Numbers", sample: "0–9" },
  { id: "symbols", label: "Symbols", sample: "!@#$" },
];

const defaultOptions: GeneratorOptions = {
  length: 20,
  sets: { upper: true, lower: true, numbers: true, symbols: true },
  avoidAmbiguous: false,
};

const OPTIONS_KEY = "vault:password-generator";

function readOptions(): GeneratorOptions {
  try {
    const saved = JSON.parse(localStorage.getItem(OPTIONS_KEY) ?? "null") as Partial<GeneratorOptions> | null;
    if (!saved || !Number.isInteger(saved.length) || saved.length! < MIN_LENGTH || saved.length! > MAX_LENGTH) return defaultOptions;
    const sets = { ...defaultOptions.sets };
    for (const { id } of charSetOptions) if (typeof saved.sets?.[id] === "boolean") sets[id] = saved.sets[id];
    if (!Object.values(sets).some(Boolean)) return defaultOptions;
    return { length: saved.length!, sets, avoidAmbiguous: saved.avoidAmbiguous === true };
  } catch {
    return defaultOptions;
  }
}

function rememberOptions(options: GeneratorOptions) {
  try {
    localStorage.setItem(OPTIONS_KEY, JSON.stringify(options));
  } catch {
    return;
  }
}

const SET_PATTERNS: Record<CharSet, RegExp> = { upper: /[A-Z]/, lower: /[a-z]/, numbers: /\d/, symbols: /[^A-Za-z0-9]/ };

export function generatePassword({ length, sets, avoidAmbiguous }: GeneratorOptions = defaultOptions) {
  const options = { upper: sets.upper, lower: sets.lower, digits: sets.numbers, symbols: sets.symbols };
  if (!avoidAmbiguous) return generateSecurePassword({ ...options, length });
  const enabled = (Object.keys(sets) as CharSet[]).filter((set) => sets[set]);
  for (let attempt = 0; attempt < MAX_AMBIGUOUS_ATTEMPTS; attempt++) {
    const pool = generateSecurePassword({ ...options, length: PASSWORD_LENGTH_LIMITS.max }).replace(AMBIGUOUS, "");
    if (pool.length < length) continue;
    const candidate = pool.slice(0, length);
    if (enabled.every((set) => SET_PATTERNS[set].test(candidate))) return candidate;
  }
  throw new RangeError("Couldn't generate a password without look-alike characters.");
}

function PasswordChars({ value }: { value: string }) {
  return (
    <>
      {Array.from(value).map((char, index) => (
        <span
          key={index}
          className={cn(/\d/.test(char) && "text-primary", /[^A-Za-z0-9]/.test(char) && "text-muted-foreground")}
        >
          {char}
        </span>
      ))}
    </>
  );
}

type PasswordGeneratorProps = {
  onUse?: (password: string) => void;
  useLabel?: string;
  className?: string;
};

export function PasswordGenerator({ onUse, useLabel = "Use this password", className }: PasswordGeneratorProps) {
  const lengthId = useId();
  const [options, setOptions] = useState(readOptions);
  const [password, setPassword] = useState(() => generatePassword(options));
  const { copied, copy } = useCopy();
  const enabledCount = Object.values(options.sets).filter(Boolean).length;

  function update(next: GeneratorOptions) {
    setOptions(next);
    rememberOptions(next);
    setPassword(generatePassword(next));
  }

  function setLength(length: number) {
    update({ ...options, length: Math.min(MAX_LENGTH, Math.max(MIN_LENGTH, length)) });
  }

  return (
    <div className={cn("space-y-4", className)}>
      <div className="rounded-lg border bg-subtle">
        <div className="flex items-start gap-2 p-3">
          <p
            key={password}
            className="min-h-12 min-w-0 flex-1 self-center font-mono text-base leading-6 break-all tabular-nums motion-safe:animate-in motion-safe:fade-in motion-safe:duration-150"
          >
            <PasswordChars value={password} />
          </p>
          <div className="flex shrink-0 gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Generate new password"
              onClick={() => setPassword(generatePassword(options))}
              className="size-11 text-muted-foreground hover:text-foreground md:size-8"
            >
              <RefreshCw aria-hidden />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Copy generated password"
              onClick={() => copy(password, "Password")}
              className={cn(
                "size-11 text-muted-foreground hover:text-foreground md:size-8",
                copied && "text-success hover:text-success"
              )}
            >
              {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
            </Button>
          </div>
        </div>
        <StrengthMeter password={password} className="border-t px-3 py-2.5" />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <label htmlFor={lengthId} className="text-sm font-medium">
            Length
          </label>
          <span className="font-mono text-sm tabular-nums">{options.length} characters</span>
        </div>
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Shorter"
            disabled={options.length <= MIN_LENGTH}
            onClick={() => setLength(options.length - 1)}
            className="size-11 shrink-0 md:size-8"
          >
            <Minus aria-hidden />
          </Button>
          <Slider
            id={lengthId}
            aria-label="Password length"
            min={MIN_LENGTH}
            max={MAX_LENGTH}
            step={1}
            value={[options.length]}
            onValueChange={([length]) => setLength(length)}
            className="flex-1"
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Longer"
            disabled={options.length >= MAX_LENGTH}
            onClick={() => setLength(options.length + 1)}
            className="size-11 shrink-0 md:size-8"
          >
            <Plus aria-hidden />
          </Button>
        </div>
      </div>

      <div className="divide-y rounded-lg border bg-card px-3">
        {charSetOptions.map((option) => {
          const checked = options.sets[option.id];
          return (
            <label key={option.id} className="flex min-h-12 cursor-pointer items-center gap-3 md:min-h-11">
              <span className="flex-1 text-sm">{option.label}</span>
              <span className="font-mono text-xs text-muted-foreground">{option.sample}</span>
              <Switch
                checked={checked}
                disabled={checked && enabledCount === 1}
                onCheckedChange={(value) => update({ ...options, sets: { ...options.sets, [option.id]: value } })}
              />
            </label>
          );
        })}
        <label className="flex min-h-12 cursor-pointer items-center gap-3 md:min-h-11">
          <span className="flex-1">
            <span className="block text-sm">Avoid look-alikes</span>
            <span className="block text-xs text-muted-foreground">Skips I, l, 1, O, 0 and o</span>
          </span>
          <Switch
            checked={options.avoidAmbiguous}
            onCheckedChange={(avoidAmbiguous) => update({ ...options, avoidAmbiguous })}
          />
        </label>
      </div>

      {onUse && (
        <Button type="button" className="h-11 w-full md:h-9" onClick={() => onUse(password)}>
          <Check aria-hidden />
          {useLabel}
        </Button>
      )}
    </div>
  );
}
