"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { setUpPassword } from "@/app/(auth)/actions";
import { initialAuthFormState } from "@/lib/auth/form-state";
import { PASSWORD_HINT, PASSWORD_MIN_LENGTH, fieldErrorsOf, formDataToObject, setupPasswordSchema } from "@/lib/auth/schemas";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/common/form-field";
import { StrengthMeter } from "@/components/passwords/strength-meter";
import { AuthCard } from "@/components/auth/auth-card";
import { FormMessage } from "@/components/auth/form-message";
import { PasswordInput } from "@/components/auth/password-input";
import { SubmitButton } from "@/components/auth/submit-button";

type SetupPasswordFormProps = {
  initialPassword: string;
  next: string;
  onBack: () => void;
};

export function SetupPasswordForm({ initialPassword, next, onBack }: SetupPasswordFormProps) {
  const [state, formAction, pending] = useActionState(setUpPassword, initialAuthFormState);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [clientErrors, setClientErrors] = useState<Record<string, string | undefined> | null>(null);
  const [focusTick, setFocusTick] = useState(0);
  const [seenState, setSeenState] = useState(state);
  const formRef = useRef<HTMLFormElement>(null);
  if (seenState !== state) {
    setSeenState(state);
    setClientErrors(null);
    setFocusTick((tick) => tick + 1);
  }
  const errors: Record<string, string | undefined> = clientErrors ?? state.fieldErrors ?? {};

  useEffect(() => {
    if (focusTick === 0) return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [focusTick]);

  function validateBeforeSubmit(event: React.FormEvent<HTMLFormElement>) {
    const fields = formDataToObject(new FormData(event.currentTarget), ["initialPassword", "password", "confirmPassword", "next"]);
    const parsed = setupPasswordSchema.safeParse(fields);
    if (parsed.success) {
      setClientErrors(null);
      return;
    }
    event.preventDefault();
    setClientErrors(fieldErrorsOf(parsed.error));
    setFocusTick((tick) => tick + 1);
  }

  function clearError(key: string) {
    if (errors[key]) setClientErrors({ ...errors, [key]: undefined });
  }

  return (
    <AuthCard title="Choose your password" description="You signed in with the initial password. Replace it with your own to finish setting up.">
      <form ref={formRef} action={formAction} onSubmit={validateBeforeSubmit} className="space-y-4" noValidate>
        {state.status === "error" && state.message && <FormMessage tone="error">{state.message}</FormMessage>}
        <input type="hidden" name="initialPassword" value={initialPassword} />
        <input type="hidden" name="next" value={next} />
        <FormField id="setup-password" label="New password" hint={PASSWORD_HINT} error={errors.password}>
          <PasswordInput
            id="setup-password"
            name="password"
            autoComplete="new-password"
            autoFocus
            required
            minLength={PASSWORD_MIN_LENGTH}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              clearError("password");
            }}
            error={errors.password}
          />
          <StrengthMeter password={password} className="pt-1" />
        </FormField>
        <FormField id="setup-confirm" label="Confirm password" error={errors.confirmPassword}>
          <PasswordInput
            id="setup-confirm"
            name="confirmPassword"
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value);
              clearError("confirmPassword");
            }}
            error={errors.confirmPassword}
          />
        </FormField>
        <SubmitButton pending={pending} pendingLabel="Saving password…">
          Save and continue
        </SubmitButton>
        <Button type="button" variant="link" className="h-11 w-full text-xs md:h-8" disabled={pending} onClick={onBack}>
          Back to sign in
        </Button>
      </form>
    </AuthCard>
  );
}
