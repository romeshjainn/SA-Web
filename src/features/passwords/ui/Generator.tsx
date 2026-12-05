"use client";

import { useId, useState } from "react";
import { Button, Checkbox, IconButton, Select } from "@/design-system/primitives";
import { CopyIcon, RefreshIcon } from "@/design-system/icons";
import { Dialog, useToast } from "@/design-system/overlays";
import { cx } from "@/design-system/utils/cx";
import {
  sampleGeneratedDigits,
  sampleGeneratedLetters,
  sampleGeneratedNoAmbiguous,
  sampleGeneratedPasswords,
  samplePassphrases,
  type Strength,
} from "@/design-data/passwords";
import { StrengthMeter } from "./parts";

type Mode = "password" | "passphrase";
type Preset = "strong" | "easy" | "pin" | "custom";

const PRESETS: { id: Preset; label: string }[] = [
  { id: "strong", label: "Strong" },
  { id: "easy", label: "Easy to type" },
  { id: "pin", label: "Digits only" },
  { id: "custom", label: "Custom" },
];

function pick<T>(list: readonly T[], i: number): T {
  return list[i % list.length] as T;
}

/** Colour digits and symbols so a generated value is easy to read back. */
function Highlighted({ value }: { value: string }) {
  return (
    <>
      {Array.from(value).map((ch, i) => (
        <span key={i} className={/[0-9]/.test(ch) ? "text-accent" : /[^A-Za-z0-9-]/.test(ch) ? "text-warning" : undefined}>
          {ch}
        </span>
      ))}
    </>
  );
}

/** Generator panel. Design only: cycles fixed sample strings, never generates real secrets. */
export function GeneratorPanel({ onUse, useLabel = "Use password" }: { onUse?: (value: string) => void; useLabel?: string }) {
  const { toast } = useToast();
  const lengthId = useId();
  const wordsId = useId();
  const [mode, setMode] = useState<Mode>("password");
  const [preset, setPreset] = useState<Preset>("strong");
  const [length, setLength] = useState(20);
  const [upper, setUpper] = useState(true);
  const [lower, setLower] = useState(true);
  const [digits, setDigits] = useState(true);
  const [symbols, setSymbols] = useState(true);
  const [noAmbiguous, setNoAmbiguous] = useState(false);
  const [words, setWords] = useState(5);
  const [separator, setSeparator] = useState("-");
  const [capitalise, setCapitalise] = useState(true);
  const [round, setRound] = useState(0);

  function applyPreset(p: Preset) {
    setPreset(p);
    if (p === "strong") { setLength(20); setUpper(true); setLower(true); setDigits(true); setSymbols(true); setNoAmbiguous(false); }
    if (p === "easy") { setLength(16); setUpper(true); setLower(true); setDigits(true); setSymbols(false); setNoAmbiguous(true); }
    if (p === "pin") { setLength(6); setUpper(false); setLower(false); setDigits(true); setSymbols(false); setNoAmbiguous(false); }
  }
  const custom = (fn: (v: boolean) => void) => (v: boolean) => { fn(v); setPreset("custom"); };

  let value: string;
  if (mode === "passphrase") {
    const list = pick(samplePassphrases, round).slice(0, words);
    value = list.map((w) => (capitalise ? w.charAt(0).toUpperCase() + w.slice(1) : w)).join(separator) + `${separator}${(round * 37 + 14) % 90 + 10}`;
  } else {
    const pool = digits && !upper && !lower && !symbols ? sampleGeneratedDigits
      : !digits && !symbols ? sampleGeneratedLetters
      : noAmbiguous ? sampleGeneratedNoAmbiguous : sampleGeneratedPasswords;
    value = pick(pool, round).slice(0, length);
  }

  const noneSelected = mode === "password" && !upper && !lower && !digits && !symbols;
  let strength: Strength = "very-strong";
  let detail = "would take centuries to guess offline";
  if (mode === "password") {
    const classes = [upper, lower, digits, symbols].filter(Boolean).length;
    const bits = length * (classes <= 1 ? 3.3 : classes === 2 ? 5.2 : classes === 3 ? 5.9 : 6.5);
    if (bits < 40) { strength = "weak"; detail = "could be guessed in hours"; }
    else if (bits < 64) { strength = "fair"; detail = "could be guessed in months"; }
    else if (bits < 100) { strength = "strong"; detail = "would take decades to guess"; }
  } else if (words < 4) { strength = "fair"; detail = "add a word or two"; }
  else if (words < 5) { strength = "strong"; detail = "would take decades to guess"; }

  return (
    <div className="flex flex-col gap-5">
      <div role="radiogroup" aria-label="Generator type" className="grid grid-cols-2 rounded-md border border-border bg-sunken p-1">
        {(["password", "passphrase"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={mode === m}
            onClick={() => setMode(m)}
            className={cx(
              "min-h-10 rounded-sm text-sm font-medium transition-colors duration-[var(--pv-dur-fast)] ease-pv",
              mode === m ? "bg-raised text-text shadow-1" : "text-muted hover:text-text",
            )}
          >
            {m === "password" ? "Password" : "Passphrase"}
          </button>
        ))}
      </div>

      <div className="rounded-md border border-border bg-raised p-4">
        <p aria-live="polite" className="min-h-16 font-mono text-lg leading-relaxed break-all text-text">
          {noneSelected ? <span className="font-sans text-base text-muted">Choose at least one character type.</span> : <Highlighted value={value} />}
        </p>
        <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3">
          <StrengthMeter strength={noneSelected ? "weak" : strength} detail={noneSelected ? undefined : detail} />
          <div className="flex shrink-0">
            <IconButton label="Regenerate" icon={<RefreshIcon size={18} />} onClick={() => setRound((r) => r + 1)} />
            <IconButton
              label="Copy generated password"
              icon={<CopyIcon size={18} />}
              disabled={noneSelected}
              onClick={() => toast({ title: "Password copied", description: "Clipboard clears in 30 seconds.", tone: "success" })}
            />
          </div>
        </div>
      </div>

      {mode === "password" ? (
        <>
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-text">Preset</legend>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={preset === p.id}
                  onClick={() => applyPreset(p.id)}
                  className={cx(
                    "min-h-touch rounded-pill border px-4 text-sm transition-colors duration-[var(--pv-dur-fast)] ease-pv",
                    preset === p.id ? "border-accent bg-accent-soft text-accent" : "border-border text-muted hover:text-text",
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </fieldset>
          <div>
            <div className="flex items-baseline justify-between">
              <label htmlFor={lengthId} className="text-sm font-medium text-text">Length</label>
              <span className="font-mono text-sm tabular text-text">{length}</span>
            </div>
            <input
              id={lengthId}
              type="range"
              min={4}
              max={32}
              value={length}
              onChange={(e) => { setLength(Number(e.target.value)); setPreset("custom"); }}
              className="mt-2 h-touch w-full accent-accent"
            />
          </div>
          <fieldset className="grid gap-x-4 sm:grid-cols-2">
            <legend className="mb-1 text-sm font-medium text-text">Characters</legend>
            <Checkbox label="Uppercase (A–Z)" checked={upper} onChange={(e) => custom(setUpper)(e.target.checked)} />
            <Checkbox label="Lowercase (a–z)" checked={lower} onChange={(e) => custom(setLower)(e.target.checked)} />
            <Checkbox label="Numbers (0–9)" checked={digits} onChange={(e) => custom(setDigits)(e.target.checked)} />
            <Checkbox label="Symbols (!@#$)" checked={symbols} onChange={(e) => custom(setSymbols)(e.target.checked)} />
            <Checkbox
              className="sm:col-span-2"
              label="Avoid look-alike characters"
              description="Leaves out 0 O o 1 l I so it's easier to type by hand."
              checked={noAmbiguous}
              onChange={(e) => custom(setNoAmbiguous)(e.target.checked)}
            />
          </fieldset>
        </>
      ) : (
        <>
          <div>
            <div className="flex items-baseline justify-between">
              <label htmlFor={wordsId} className="text-sm font-medium text-text">Words</label>
              <span className="font-mono text-sm tabular text-text">{words}</span>
            </div>
            <input id={wordsId} type="range" min={3} max={8} value={words} onChange={(e) => setWords(Number(e.target.value))} className="mt-2 h-touch w-full accent-accent" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-sm font-medium text-text">
              Separator
              <Select value={separator} onChange={(e) => setSeparator(e.target.value)}>
                <option value="-">Hyphen ( - )</option>
                <option value=".">Full stop ( . )</option>
                <option value="_">Underscore ( _ )</option>
                <option value=" ">Space</option>
              </Select>
            </label>
            <div className="self-end">
              <Checkbox label="Capitalise words" checked={capitalise} onChange={(e) => setCapitalise(e.target.checked)} />
            </div>
          </div>
        </>
      )}

      {onUse ? (
        <Button disabled={noneSelected} onClick={() => onUse(value)}>
          {useLabel}
        </Button>
      ) : null}
    </div>
  );
}

/** Standalone generator dialog (from the Passwords header). */
export function GeneratorDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <Dialog.Content size="md">
        <Dialog.Close />
        <Dialog.Title>Password generator</Dialog.Title>
        <Dialog.Description>Generated on this device. Nothing is saved until you add it to an item.</Dialog.Description>
        <div className="mt-5">
          <GeneratorPanel />
        </div>
      </Dialog.Content>
    </Dialog>
  );
}
