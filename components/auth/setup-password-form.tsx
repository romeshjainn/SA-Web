"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { setUpPassword } from "@/app/(auth)/actions";
import { initialAuthFormState, type AuthFormState } from "@/lib/auth/form-state";
import { createLoginVerifier } from "@/lib/auth/login-verifier";
import { AUTH_MESSAGES } from "@/lib/auth/messages";
import { clearPasswordHandoff, holdPasswordHandoff } from "@/lib/auth/password-handoff";
import { isNavigationError, safeAction } from "@/lib/auth/safe-action";
import { masterPasswordIssue, MASTER_PASSWORD_MAX_LENGTH, MASTER_PASSWORD_MIN_LENGTH } from "@/lib/vault/policy";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/common/form-field";
import { StrengthMeter } from "@/components/passwords/strength-meter";
import { AuthCard } from "@/components/auth/auth-card";
import { FormMessage } from "@/components/auth/form-message";
import { PasswordInput } from "@/components/auth/password-input";
import { SubmitButton } from "@/components/auth/submit-button";

async function setUpOnePassword(prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const password = String(formData.get("password") ?? "");
  const { verifier, kdf } = await createLoginVerifier(password);
  const payload = new FormData();
  payload.set("initialPassword", String(formData.get("initialPassword") ?? ""));
  payload.set("password", verifier);
  payload.set("loginKdf", JSON.stringify(kdf));
  payload.set("next", String(formData.get("next") ?? ""));
  holdPasswordHandoff({ password, secret: verifier, derived: true });
  try {
    const result = await setUpPassword(prev, payload);
    if (result) clearPasswordHandoff();
    return result;
  } catch (error) {
    if (!isNavigationError(error)) clearPasswordHandoff();
    throw error;
  }
}

function setupErrors(initialPassword: string, password: string, confirmPassword: string): Record<string, string> | null {
  const issue = masterPasswordIssue(password);
  if (issue) return { password: issue };
  if (password === initialPassword) return { password: "Choose a password that's different from the temporary one." };
  if (confirmPassword !== password) return { confirmPassword: "Passwords don't match." };
  return null;
}

const submitSetup = safeAction<AuthFormState>(setUpOnePassword, { status: "error", message: AUTH_MESSAGES.unavailable });

type SetupPasswordFormProps = {
  initialPassword: string;
  next: string;
  onBack: () => void;
};

export function SetupPasswordForm({ initialPassword, next, onBack }: SetupPasswordFormProps) {
  const [state, formAction, pending] = useActionState(submitSetup, initialAuthFormState);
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

  useEffect(
    () => () => {
      setPassword("");
      setConfirmPassword("");
    },
    [],
  );

  useEffect(() => {
    if (focusTick === 0) return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [focusTick]);

  function validateBeforeSubmit(event: React.FormEvent<HTMLFormElement>) {
    const invalid = setupErrors(initialPassword, password, confirmPassword);
    if (!invalid) {
      setClientErrors(null);
      return;
    }
    event.preventDefault();
    setClientErrors(invalid);
    setFocusTick((tick) => tick + 1);
  }

  function clearError(key: string) {
    if (errors[key]) setClientErrors({ ...errors, [key]: undefined });
  }

  return (
    <AuthCard title="Choose your password" description="Replace the temporary password with your own. It signs you in and unlocks your vault, and Vault can't reset it.">
      <form ref={formRef} action={formAction} onSubmit={validateBeforeSubmit} className="space-y-4" noValidate>
        {state.status === "error" && state.message && <FormMessage tone="error">{state.message}</FormMessage>}
        <input type="hidden" name="initialPassword" value={initialPassword} />
        <input type="hidden" name="next" value={next} />
        <FormField id="setup-password" label="New master password" hint={`At least ${MASTER_PASSWORD_MIN_LENGTH} characters. A long passphrase is easiest to remember.`} error={errors.password}>
          <PasswordInput
            id="setup-password"
            name="password"
            autoComplete="new-password"
            autoFocus
            required
            minLength={MASTER_PASSWORD_MIN_LENGTH}
            maxLength={MASTER_PASSWORD_MAX_LENGTH}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              clearError("password");
            }}
            error={errors.password}
          />
          <StrengthMeter password={password} className="pt-1" />
        </FormField>
        <FormField id="setup-confirm" label="Confirm master password" error={errors.confirmPassword}>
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
