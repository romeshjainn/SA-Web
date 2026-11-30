"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { signIn } from "@/app/(auth)/actions";
import { initialAuthFormState, type AuthFormState } from "@/lib/auth/form-state";
import { authNoticeFor } from "@/lib/auth/messages";
import { sanitizeNext } from "@/lib/auth/redirect";
import { FormField } from "@/components/common/form-field";
import { AuthCard } from "@/components/auth/auth-card";
import { FormMessage } from "@/components/auth/form-message";
import { PasswordInput } from "@/components/auth/password-input";
import { SetupPasswordForm } from "@/components/auth/setup-password-form";
import { SubmitButton } from "@/components/auth/submit-button";

export function LoginForm() {
  const searchParams = useSearchParams();
  const [state, formAction, pending] = useActionState(signIn, initialAuthFormState);
  const [password, setPassword] = useState("");
  const [seenState, setSeenState] = useState(state);
  const [dismissedSetup, setDismissedSetup] = useState<AuthFormState | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  if (seenState !== state) {
    setSeenState(state);
    if (state.status === "error") setPassword("");
  }
  const next = sanitizeNext(searchParams.get("next"), "/");
  const notice =
    state.status === "idle"
      ? authNoticeFor({
          signedOut: searchParams.get("signedOut"),
          reset: searchParams.get("reset"),
          session: searchParams.get("session"),
        })
      : null;
  const errors = state.fieldErrors ?? {};

  useEffect(() => {
    if (state.status === "error") inputRef.current?.focus();
  }, [state]);

  if (state.status === "setup" && dismissedSetup !== state) {
    return (
      <SetupPasswordForm
        initialPassword={password}
        next={next}
        onBack={() => {
          setPassword("");
          setDismissedSetup(state);
        }}
      />
    );
  }

  return (
    <AuthCard title="Sign in to Vault" description="Enter your password. You'll unlock your vault next.">
      <form action={formAction} className="space-y-4" noValidate>
        {notice && <FormMessage tone={notice.tone}>{notice.message}</FormMessage>}
        {state.status === "error" && state.message && <FormMessage tone="error">{state.message}</FormMessage>}
        <input type="hidden" name="next" value={next} />
        <FormField id="login-password" label="Password" error={errors.password}>
          <PasswordInput
            ref={inputRef}
            id="login-password"
            name="password"
            autoComplete="current-password"
            autoFocus
            required
            value={password}
            readOnly={pending}
            onChange={(event) => setPassword(event.target.value)}
            error={errors.password}
          />
        </FormField>
        <SubmitButton pending={pending} pendingLabel="Signing in…">
          Sign in
        </SubmitButton>
      </form>
    </AuthCard>
  );
}
