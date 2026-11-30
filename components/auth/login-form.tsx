"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { signIn } from "@/app/(auth)/actions";
import { initialAuthFormState } from "@/lib/auth/form-state";
import { authNoticeFor } from "@/lib/auth/messages";
import { sanitizeNext } from "@/lib/auth/redirect";
import { Input } from "@/components/ui/input";
import { FormField, inputClass } from "@/components/common/form-field";
import { AuthLink } from "@/components/auth/auth-link";
import { FormMessage } from "@/components/auth/form-message";
import { PasswordInput } from "@/components/auth/password-input";
import { SubmitButton } from "@/components/auth/submit-button";

export function LoginForm() {
  const searchParams = useSearchParams();
  const [state, formAction, pending] = useActionState(signIn, initialAuthFormState);
  const next = sanitizeNext(searchParams.get("next"), "/");
  const notice =
    state.status === "idle"
      ? authNoticeFor({
          signedOut: searchParams.get("signedOut"),
          error: searchParams.get("error"),
          reset: searchParams.get("reset"),
          session: searchParams.get("session"),
        })
      : null;
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {notice && <FormMessage tone={notice.tone}>{notice.message}</FormMessage>}
      {state.status === "error" && state.message && <FormMessage tone="error">{state.message}</FormMessage>}
      <input type="hidden" name="next" value={next} />
      <FormField id="login-email" label="Email" error={errors.email}>
        <Input
          id="login-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          defaultValue={state.values?.email}
          aria-invalid={Boolean(errors.email) || undefined}
          aria-describedby={errors.email ? "login-email-error" : undefined}
          className={inputClass}
        />
      </FormField>
      <FormField id="login-password" label="Password" error={errors.password}>
        <PasswordInput id="login-password" name="password" autoComplete="current-password" required error={errors.password} />
      </FormField>
      <SubmitButton pending={pending} pendingLabel="Signing in…">
        Sign in
      </SubmitButton>
      <div className="flex justify-center">
        <AuthLink href="/forgot-password" className="py-1 text-xs">
          Forgot password?
        </AuthLink>
      </div>
    </form>
  );
}
