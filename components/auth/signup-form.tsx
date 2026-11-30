"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { signUp } from "@/app/(auth)/actions";
import { initialAuthFormState } from "@/lib/auth/form-state";
import { sanitizeNext } from "@/lib/auth/redirect";
import { PASSWORD_MIN_LENGTH, fieldErrorsOf, formDataToObject, signUpSchema } from "@/lib/auth/schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField, inputClass } from "@/components/common/form-field";
import { StrengthMeter } from "@/components/passwords/strength-meter";
import { EmailSentPanel } from "@/components/auth/email-sent-panel";
import { FormMessage } from "@/components/auth/form-message";
import { PasswordInput } from "@/components/auth/password-input";
import { SubmitButton } from "@/components/auth/submit-button";

export function SignUpForm() {
  const searchParams = useSearchParams();
  const [state, formAction, pending] = useActionState(signUp, initialAuthFormState);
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
    if (state.fieldErrors?.password) {
      setPassword("");
      setConfirmPassword("");
    } else if (state.fieldErrors?.confirmPassword) {
      setConfirmPassword("");
    }
  }
  const next = sanitizeNext(searchParams.get("next"), "/");
  const errors = clientErrors ?? state.fieldErrors ?? {};

  useEffect(() => {
    if (focusTick === 0) return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [focusTick]);

  function validateBeforeSubmit(event: React.FormEvent<HTMLFormElement>) {
    const parsed = signUpSchema.safeParse(formDataToObject(new FormData(event.currentTarget), ["email", "password", "confirmPassword", "next"]));
    if (parsed.success) {
      setClientErrors(null);
      return;
    }
    event.preventDefault();
    setClientErrors(fieldErrorsOf(parsed.error));
    setFocusTick((tick) => tick + 1);
  }

  function clearClientError(key: string) {
    if (clientErrors?.[key]) setClientErrors({ ...clientErrors, [key]: undefined });
  }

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
        If this email can be used for a new account, we&apos;ve sent a verification link to it. Open the link to activate
        your account, then sign in.
      </EmailSentPanel>
    );
  }

  return (
    <form ref={formRef} action={formAction} onSubmit={validateBeforeSubmit} className="space-y-4" noValidate>
      {state.status === "error" && state.message && <FormMessage tone="error">{state.message}</FormMessage>}
      <input type="hidden" name="next" value={next} />
      <FormField id="signup-email" label="Email" error={errors.email}>
        <Input
          id="signup-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          required
          defaultValue={state.values?.email}
          onChange={() => clearClientError("email")}
          aria-invalid={Boolean(errors.email) || undefined}
          aria-describedby={errors.email ? "signup-email-error" : undefined}
          className={inputClass}
        />
      </FormField>
      <FormField
        id="signup-password"
        label="Account password"
        hint={`At least ${PASSWORD_MIN_LENGTH} characters. Don't reuse your master password.`}
        error={errors.password}
      >
        <PasswordInput
          id="signup-password"
          name="password"
          autoComplete="new-password"
          required
          minLength={PASSWORD_MIN_LENGTH}
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            clearClientError("password");
          }}
          error={errors.password}
        />
        <StrengthMeter password={password} className="pt-1" />
      </FormField>
      <FormField id="signup-confirm" label="Confirm password" error={errors.confirmPassword}>
        <PasswordInput
          id="signup-confirm"
          name="confirmPassword"
          autoComplete="new-password"
          required
          value={confirmPassword}
          onChange={(event) => {
            setConfirmPassword(event.target.value);
            clearClientError("confirmPassword");
          }}
          error={errors.confirmPassword}
        />
      </FormField>
      <SubmitButton pending={pending} pendingLabel="Creating account…">
        Create account
      </SubmitButton>
    </form>
  );
}
