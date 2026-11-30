"use client";

import { useActionState, useEffect, useRef } from "react";
import type { SyncEngine } from "@/lib/sync/engine";
import { PASSWORD_HINT, PASSWORD_MIN_LENGTH } from "@/lib/auth/schemas";
import { createClient } from "@/lib/supabase/client";
import { changeAccountPassword } from "@/app/(app)/settings/actions";
import { initialSettingsActionState } from "@/app/(app)/settings/_lib/account-schemas";
import { FormField } from "@/components/common/form-field";
import { FormMessage } from "@/components/auth/form-message";
import { PasswordInput } from "@/components/auth/password-input";
import { endClientSession } from "@/components/auth/end-client-session";
import { SettingsOverlay } from "@/components/settings/settings-overlay";

const FORM_ID = "change-account-password-form";
const FIELD_ORDER = ["currentPassword", "password", "confirmPassword"] as const;
const FIELD_IDS: Record<(typeof FIELD_ORDER)[number], string> = {
  currentPassword: "account-current-password",
  password: "account-new-password",
  confirmPassword: "account-confirm-password",
};

type ChangeAccountPasswordDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string | null;
  engine?: Pick<SyncEngine, "stop"> | null;
  lock?: () => void;
};

function ChangeAccountPasswordOverlay({ onOpenChange, userId, engine, lock }: Omit<ChangeAccountPasswordDialogProps, "open">) {
  const [state, action, pending] = useActionState(changeAccountPassword, initialSettingsActionState);
  const handled = useRef(state);
  const errors = state.fieldErrors ?? {};
  const finishing = state.status === "success";
  const busy = pending || finishing;

  useEffect(() => {
    if (handled.current === state) return;
    handled.current = state;
    if (state.status === "success") {
      void endClientSession({ reason: "password-changed", userId, supabase: createClient(), engine, lock });
      return;
    }
    const first = FIELD_ORDER.find((field) => state.fieldErrors?.[field]);
    if (first) document.getElementById(FIELD_IDS[first])?.focus();
  }, [state, userId, engine, lock]);

  return (
    <SettingsOverlay
      open
      onOpenChange={(open) => !busy && onOpenChange(open)}
      title="Change account password"
      description="You'll be signed out everywhere, including this device and any trusted ones, and sign in again with the new password."
      action={{ formId: FORM_ID, label: "Change password", pendingLabel: finishing ? "Signing out…" : "Changing…", pending: busy }}
    >
      <form id={FORM_ID} action={action} className="space-y-4" noValidate>
        {state.status === "error" && state.message && !state.fieldErrors && <FormMessage tone="error">{state.message}</FormMessage>}
        <FormField id={FIELD_IDS.currentPassword} label="Current account password" required error={errors.currentPassword}>
          <PasswordInput
            id={FIELD_IDS.currentPassword}
            name="currentPassword"
            autoComplete="current-password"
            required
            aria-required
            maxLength={1024}
            disabled={busy}
            error={errors.currentPassword}
          />
        </FormField>
        <FormField
          id={FIELD_IDS.password}
          label="New account password"
          required
          hint={PASSWORD_HINT}
          error={errors.password}
        >
          <PasswordInput
            id={FIELD_IDS.password}
            name="password"
            autoComplete="new-password"
            required
            aria-required
            minLength={PASSWORD_MIN_LENGTH}
            disabled={busy}
            error={errors.password}
          />
        </FormField>
        <FormField id={FIELD_IDS.confirmPassword} label="Confirm new password" required error={errors.confirmPassword}>
          <PasswordInput
            id={FIELD_IDS.confirmPassword}
            name="confirmPassword"
            autoComplete="new-password"
            required
            aria-required
            disabled={busy}
            error={errors.confirmPassword}
          />
        </FormField>
        <p className="rounded-lg border bg-subtle px-3 py-2.5 text-xs/5 text-muted-foreground">
          This is the password you sign in with. It doesn&apos;t change your master password, and it should be different from it.
        </p>
      </form>
    </SettingsOverlay>
  );
}

export function ChangeAccountPasswordDialog({ open, ...props }: ChangeAccountPasswordDialogProps) {
  return open ? <ChangeAccountPasswordOverlay {...props} /> : null;
}
