"use client";

import { useState } from "react";
import {
  Badge,
  Button,
  Field,
  Input,
  PasswordInput,
  PaymentCard,
  RadioGroup,
  Select,
  Switch,
  Textarea,
  type PaymentCardTone,
} from "@/design-system/primitives";
import { ScanIcon } from "@/design-system/icons";
import { Sheet, useToast } from "@/design-system/overlays";
import { LINKABLE_ACCOUNTS, type CardKind, type VaultCard } from "@/design-data/cards";
import { NETWORK_LABEL, detectNetwork, groupNumber, luhnOk, visualNetwork } from "./parts";

export interface CardFormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Present when editing. */
  card?: VaultCard;
  defaultKind?: CardKind;
}

function expiryError(v: string) {
  if (v.length < 5) return null;
  const m = /^(\d{2})\/(\d{2})$/.exec(v);
  if (!m) return "Use MM/YY, for example 08/29.";
  const month = Number(m[1]);
  const year = 2000 + Number(m[2]);
  if (month < 1 || month > 12) return "Month must be 01 to 12.";
  if (year < 2026 || (year === 2026 && month < 11)) return "This card has expired. Check the date on the card.";
  return null;
}

/** Add / edit card. Design only: saving shows a toast and nothing persists. */
export function CardFormSheet({ open, onOpenChange, card, defaultKind = "debit" }: CardFormSheetProps) {
  const { toast } = useToast();
  const [kind, setKind] = useState<CardKind>(card?.kind ?? defaultKind);
  const [number, setNumber] = useState(card ? groupNumber(card.number) : "");
  const [expiry, setExpiry] = useState(card?.expiry ?? "");
  const [holder, setHolder] = useState(card?.holder ?? "");
  const [bank, setBank] = useState(card?.bankName ?? "");
  const [tone, setTone] = useState<PaymentCardTone>(card?.tone ?? "network");
  const [storeCvv, setStoreCvv] = useState(Boolean(card?.cvv));

  const digits = number.replace(/\D/g, "");
  const network = detectNetwork(digits);
  const luhnChecked = digits.length >= 13;
  const luhnPass = luhnChecked && luhnOk(digits);
  const expErr = expiryError(expiry);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <Sheet.Content>
        <Sheet.Title>{card ? "Edit card" : "Add card"}</Sheet.Title>
        <Sheet.Description>Stored encrypted on this device. Card details are never sent to your bank.</Sheet.Description>

        <div className="mt-5 flex justify-center">
          <PaymentCard
            network={visualNetwork(network ?? "unknown")}
            last4={digits.slice(-4).padStart(4, "•")}
            holder={holder || "Cardholder name"}
            expiry={expiry || "MM/YY"}
            bankName={bank || "Bank name"}
            tone={tone}
            className="max-w-[300px]"
          />
        </div>

        <form
          className="mt-6 flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            toast({ title: card ? "Card updated" : "Card saved", description: "Design preview: nothing was stored.", tone: "success" });
            onOpenChange(false);
          }}
        >
          {!card ? (
            <>
              <Button
                type="button"
                variant="secondary"
                leadingIcon={<ScanIcon size={18} />}
                onClick={() => toast({ title: "Scanner", description: "The camera scan opens here. You check every field before saving.", tone: "neutral" })}
              >
                Scan card
              </Button>
              <RadioGroup
                legend="Card type"
                name="card-kind"
                value={kind}
                onValueChange={(v) => setKind(v as CardKind)}
                options={[
                  { value: "debit", label: "Debit" },
                  { value: "credit", label: "Credit" },
                ]}
              />
            </>
          ) : null}

          <Field invalid={luhnChecked && !luhnPass}>
            <Field.Label>Card number</Field.Label>
            <Input
              value={number}
              inputMode="numeric"
              autoComplete="off"
              className="font-mono tabular"
              placeholder="4000 0000 0000 0002"
              onChange={(e) => setNumber(groupNumber(e.target.value.replace(/\D/g, "").slice(0, 19)))}
            />
            {luhnChecked && !luhnPass ? (
              <Field.Error>This number doesn&apos;t pass the card check. Look for a mistyped digit.</Field.Error>
            ) : (
              <Field.Hint>
                {network ? (
                  <span className="inline-flex items-center gap-2">
                    <Badge tone="accent">{NETWORK_LABEL[network]}</Badge>
                    {luhnPass ? "Number checks out." : "Detected from the first digits."}
                  </span>
                ) : (
                  "The network is detected as you type."
                )}
              </Field.Hint>
            )}
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field invalid={Boolean(expErr)}>
              <Field.Label>Expiry</Field.Label>
              <Input
                value={expiry}
                inputMode="numeric"
                placeholder="MM/YY"
                className="font-mono tabular"
                onChange={(e) => {
                  const d = e.target.value.replace(/\D/g, "").slice(0, 4);
                  setExpiry(d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d);
                }}
              />
              {expErr ? <Field.Error>{expErr}</Field.Error> : null}
            </Field>
            <Field>
              <Field.Label>Bank</Field.Label>
              <Input value={bank} onChange={(e) => setBank(e.target.value)} placeholder="Example Bank" />
            </Field>
          </div>

          <Field>
            <Field.Label>Name on card</Field.Label>
            <Input value={holder} onChange={(e) => setHolder(e.target.value)} autoCapitalize="characters" />
          </Field>

          <Field>
            <Field.Label>Linked account</Field.Label>
            <Select defaultValue={card?.linkedAccount?.id ?? ""}>
              <option value="">Not linked</option>
              {LINKABLE_ACCOUNTS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label} ••{a.last4}
                </option>
              ))}
            </Select>
          </Field>

          {kind === "credit" ? (
            <fieldset className="flex flex-col gap-4 border-t border-border pt-5">
              <legend className="pt-5 text-sm font-medium text-text">Credit details</legend>
              <Field>
                <Field.Label>Credit limit (₹)</Field.Label>
                <Input inputMode="decimal" className="tabular" defaultValue={card?.kind === "credit" ? String(card.creditLimit) : ""} />
              </Field>
              <div className="grid grid-cols-2 gap-4">
                <Field>
                  <Field.Label>Statement day</Field.Label>
                  <Select defaultValue={card?.kind === "credit" ? String(card.statementDay) : "1"}>
                    {Array.from({ length: 28 }, (_, i) => (
                      <option key={i} value={String(i + 1)}>
                        {i + 1}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field>
                  <Field.Label>Days to pay</Field.Label>
                  <Input inputMode="numeric" defaultValue="20" className="tabular" />
                </Field>
              </div>
              <Field>
                <Field.Label>Minimum due (optional)</Field.Label>
                <Input inputMode="decimal" className="tabular" />
                <Field.Hint>Copy it from your statement. We never estimate it.</Field.Hint>
              </Field>
            </fieldset>
          ) : null}

          <RadioGroup
            legend="Appearance"
            name="card-tone"
            value={tone}
            onValueChange={(v) => setTone(v as PaymentCardTone)}
            options={[
              { value: "network", label: "Network colours" },
              { value: "ink", label: "Ink" },
              { value: "paper", label: "Paper" },
            ]}
          />

          <div className="flex flex-col gap-3 rounded-md border border-border bg-sunken p-4">
            <Switch
              label="Store CVV"
              description="Off is recommended. If you turn it on, the CVV is encrypted separately, hidden until you reveal it and never searchable."
              checked={storeCvv}
              onCheckedChange={setStoreCvv}
            />
            {storeCvv ? (
              <Field>
                <Field.Label>CVV</Field.Label>
                <PasswordInput autoComplete="off" inputMode="numeric" maxLength={4} />
              </Field>
            ) : null}
          </div>

          <p className="text-sm text-muted">Never save your PIN here or anywhere else. Your bank will never ask for it.</p>

          <Field>
            <Field.Label>Notes</Field.Label>
            <Textarea rows={3} defaultValue={card?.notes ?? ""} />
          </Field>

          <Sheet.Footer>
            <Sheet.Close>Cancel</Sheet.Close>
            <Button type="submit">{card ? "Save changes" : "Save card"}</Button>
          </Sheet.Footer>
        </form>
      </Sheet.Content>
    </Sheet>
  );
}
