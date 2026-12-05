"use client";

import { useState, type FormEvent } from "react";
import { Dialog } from "@/design-system/overlays";
import { Button, Field, PasswordInput } from "@/design-system/primitives";
import { KeyIcon } from "@/design-system/icons";

export interface ReauthDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** What the user is about to do, e.g. "export your vault". */
  action?: string;
  /** Called after the (design-only) confirmation. */
  onConfirmed?: () => void;
  /** Preview the wrong-password state. */
  invalid?: boolean;
}

/** "Confirm it's you" step-up prompt before a sensitive action. Design-only: any input confirms. */
export function ReauthDialog({ open, onOpenChange, action = "continue", onConfirmed, invalid = false }: ReauthDialogProps) {
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);

  function submit(e: FormEvent) {
    e.preventDefault();
    setPending(true);
    window.setTimeout(() => {
      setPending(false);
      setPassword("");
      onConfirmed?.();
      onOpenChange(false);
    }, 800);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <Dialog.Content size="sm">
        <Dialog.Close />
        <Dialog.Title>Confirm it&rsquo;s you</Dialog.Title>
        <Dialog.Description>Enter your master password to {action}.</Dialog.Description>
        <form onSubmit={submit} noValidate className="mt-5">
          <Field invalid={invalid}>
            <Field.Label>Master password</Field.Label>
            <PasswordInput autoFocus value={password} onChange={(e) => setPassword(e.target.value)} />
            {invalid ? <Field.Error>That password isn&rsquo;t right. Try again.</Field.Error> : null}
          </Field>
          <Button type="button" variant="ghost" size="sm" className="mt-3" leadingIcon={<KeyIcon size={16} />}>
            Use passkey instead
          </Button>
          <Dialog.Footer>
            <Dialog.Close>Cancel</Dialog.Close>
            <Button type="submit" loading={pending} disabled={password.length === 0}>
              Confirm
            </Button>
          </Dialog.Footer>
        </form>
      </Dialog.Content>
    </Dialog>
  );
}
