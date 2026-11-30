"use client";

import { useActionState } from "react";
import Link from "next/link";
import { requestPasswordReset } from "@/app/(auth)/actions";
import { initialAuthFormState } from "@/lib/auth/form-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField, inputClass } from "@/components/common/form-field";
import { EmailSentPanel } from "@/components/auth/email-sent-panel";
import { FormMessage } from "@/components/auth/form-message";
import { SubmitButton } from "@/components/auth/submit-button";

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(requestPasswordReset, initialAuthFormState);
  const errors = state.fieldErrors ?? {};

  if (state.status === "success") {
    return (
      <EmailSentPanel
        email={state.values?.email}
        action={
          <Button asChild variant="outline" className="h-11 w-full md:h-9">
            <Link href="/login">Back to sign in</Link>
          </Button>
        }
      >
        If an account exists for this email, a reset link is on its way. It expires after a short time.
      </EmailSentPanel>
    );
  }

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {state.status === "error" && state.message && <FormMessage tone="error">{state.message}</FormMessage>}
      <FormField id="forgot-email" label="Email" error={errors.email}>
        <Input
          id="forgot-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          required
          defaultValue={state.values?.email}
          aria-invalid={Boolean(errors.email) || undefined}
          aria-describedby={errors.email ? "forgot-email-error" : undefined}
          className={inputClass}
        />
      </FormField>
      <SubmitButton pending={pending} pendingLabel="Sending link…">
        Send reset link
      </SubmitButton>
    </form>
  );
}
