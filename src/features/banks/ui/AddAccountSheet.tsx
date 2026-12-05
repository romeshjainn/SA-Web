"use client";

import { useState, type FormEvent } from "react";
import { Sheet } from "@/design-system/overlays";
import { Button, Field, Input, Select } from "@/design-system/primitives";
import { ACCOUNT_TYPES } from "@/design-data/banks";

/** Add-account sheet. Design only: the form validates one field locally and saves nothing. */
export function AddAccountSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [ifsc, setIfsc] = useState("");
  const [saved, setSaved] = useState(false);
  const ifscInvalid = ifsc.length > 0 && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (ifscInvalid) return;
    setSaved(true);
    onOpenChange(false);
  }

  return (
    <>
      <p aria-live="polite" className="sr-only">
        {saved ? "Account added to this preview. Nothing was saved." : ""}
      </p>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <Sheet.Content>
          <Sheet.Title>Add bank account</Sheet.Title>
          <Sheet.Description>Only you can read these details. Balances are entered by hand.</Sheet.Description>
          <form id="add-bank-account" onSubmit={submit} className="mt-6 space-y-5">
            <Field required>
              <Field.Label>Bank</Field.Label>
              <Input name="bank" placeholder="e.g. Northwind Bank" autoComplete="off" />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field>
                <Field.Label>Nickname</Field.Label>
                <Field.Hint>Shown in lists instead of the number.</Field.Hint>
                <Input name="nickname" placeholder="Everyday savings" autoComplete="off" />
              </Field>
              <Field>
                <Field.Label>Account type</Field.Label>
                <Select name="type" defaultValue="Savings">
                  {ACCOUNT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <Field required>
              <Field.Label>Account number</Field.Label>
              <Field.Hint>Masked everywhere after saving.</Field.Hint>
              <Input name="account" inputMode="numeric" autoComplete="off" spellCheck={false} className="font-mono" />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field invalid={ifscInvalid}>
                <Field.Label>IFSC</Field.Label>
                <Input
                  name="ifsc"
                  value={ifsc}
                  onChange={(e) => setIfsc(e.target.value.toUpperCase())}
                  placeholder="NWBK0001234"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={11}
                  className="font-mono uppercase"
                />
                {ifscInvalid ? <Field.Error>IFSC is 11 characters: 4 letters, a zero, then 6 letters or digits.</Field.Error> : null}
              </Field>
              <Field>
                <Field.Label>Branch</Field.Label>
                <Input name="branch" placeholder="Indiranagar, Bengaluru" autoComplete="off" />
              </Field>
            </div>
            <Field>
              <Field.Label>Nominee</Field.Label>
              <Input name="nominee" placeholder="Name and relationship" autoComplete="off" />
            </Field>
            <Field>
              <Field.Label>Current balance (₹)</Field.Label>
              <Field.Hint>Optional. We record today as the date you entered it.</Field.Hint>
              <Input name="balance" inputMode="decimal" placeholder="0.00" autoComplete="off" className="font-mono tabular-nums" />
            </Field>
          </form>
          <Sheet.Footer>
            <Sheet.Close>Cancel</Sheet.Close>
            <Button type="submit" form="add-bank-account">
              Add account
            </Button>
          </Sheet.Footer>
        </Sheet.Content>
      </Sheet>
    </>
  );
}
