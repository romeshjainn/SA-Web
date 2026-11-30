"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Loader2, RotateCw } from "lucide-react";
import { signOutEverywhere, updatePassword } from "@/app/(auth)/actions";
import { createClient } from "@/lib/supabase/client";
import { initialAuthFormState } from "@/lib/auth/form-state";
import { AUTH_MESSAGES } from "@/lib/auth/messages";
import { PASSWORD_MIN_LENGTH } from "@/lib/auth/schemas";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/common/form-field";
import { StrengthMeter } from "@/components/passwords/strength-meter";
import { AuthLink } from "@/components/auth/auth-link";
import { FormMessage } from "@/components/auth/form-message";
import { PasswordInput } from "@/components/auth/password-input";
import { SubmitButton } from "@/components/auth/submit-button";
import { endClientSession } from "@/components/auth/end-client-session";

export function ResetPasswordForm() {
  const [state, formAction, pending] = useActionState(updatePassword, initialAuthFormState);
  const [password, setPassword] = useState("");
  const [seenState, setSeenState] = useState(state);
  if (seenState !== state) {
    setSeenState(state);
    setPassword("");
  }
  const [retrying, setRetrying] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);
  const handled = useRef(state);
  const errors = state.fieldErrors ?? {};

  useEffect(() => {
    if (handled.current === state) return;
    handled.current = state;
    if (state.status === "success") {
      void endClientSession({ reason: "password-changed", userId: state.userId, supabase: createClient() });
      return;
    }
    const first = (["password", "confirmPassword"] as const).find((field) => state.fieldErrors?.[field]);
    if (first) document.getElementById(first === "password" ? "reset-password" : "reset-confirm")?.focus();
  }, [state]);

  async function retryRevocation() {
    setRetrying(true);
    setRetryError(null);
    const result = await signOutEverywhere().catch(() => null);
    if (result?.status === "success" || (result?.status === "error" && result.signedOut)) {
      void endClientSession({ reason: "password-changed", userId: state.userId, supabase: createClient() });
      return;
    }
    setRetrying(false);
    setRetryError(result?.message ?? AUTH_MESSAGES.unavailable);
  }

  if (state.status === "success") {
    return (
      <div className="space-y-5" aria-busy="true">
        <FormMessage tone="success">Password changed. Signing you out everywhere…</FormMessage>
      </div>
    );
  }

  if (state.code === "revocation_failed") {
    return (
      <div className="space-y-5">
        <FormMessage tone="error">{retryError ?? state.message}</FormMessage>
        <Button className="h-11 w-full gap-1.5 md:h-9" disabled={retrying} onClick={() => void retryRevocation()}>
          {retrying ? <Loader2 className="motion-safe:animate-spin" aria-hidden /> : <RotateCw aria-hidden />}
          {retrying ? "Signing out…" : "Try again to sign out everywhere"}
        </Button>
      </div>
    );
  }

  const sessionMissing = state.message === AUTH_MESSAGES.resetSessionMissing;

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {state.status === "error" && state.message && (
        <FormMessage tone="error">
          {state.message}
          {sessionMissing && (
            <>
              {" "}
              <AuthLink href="/forgot-password">Request a new link</AuthLink>
            </>
          )}
        </FormMessage>
      )}
      <FormField
        id="reset-password"
        label="New account password"
        required
        hint={`At least ${PASSWORD_MIN_LENGTH} characters. Don't reuse your master password.`}
        error={errors.password}
      >
        <PasswordInput
          id="reset-password"
          name="password"
          autoComplete="new-password"
          required
          aria-required
          minLength={PASSWORD_MIN_LENGTH}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={errors.password}
        />
        <StrengthMeter password={password} className="pt-1" />
      </FormField>
      <FormField id="reset-confirm" label="Confirm password" required error={errors.confirmPassword}>
        <PasswordInput id="reset-confirm" name="confirmPassword" autoComplete="new-password" required aria-required error={errors.confirmPassword} />
      </FormField>
      <p className="rounded-lg border bg-subtle px-3 py-2.5 text-xs/5 text-muted-foreground">
        This changes the password you sign in with and signs out every session, including this one. Your master password and vault
        contents stay the same.
      </p>
      <SubmitButton pending={pending} pendingLabel="Updating password…">
        Update password
      </SubmitButton>
    </form>
  );
}
