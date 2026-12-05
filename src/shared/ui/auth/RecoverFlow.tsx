"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button, Field, Input, PasswordInput, Textarea } from "@/design-system/primitives";
import { ArrowUpRightIcon, ChevronLeftIcon } from "@/design-system/icons";
import { RATE_LIMIT_RETRY, SAMPLE_NEW_RECOVERY_KEY, scorePassword, type AuthErrorState } from "@/design-data/auth";
import { AuthHeading } from "./AuthHeading";
import { AuthNotice } from "./AuthNotice";
import { RecoveryKeyBlock } from "./RecoveryKeyBlock";
import { StepProgress } from "./StepProgress";
import { StrengthMeter } from "./StrengthMeter";
import { useStepFocus } from "./useStepFocus";

type Step = 1 | 2 | 3;

export function RecoverFlow({ state }: { state: AuthErrorState | null }) {
  const [step, setStep] = useState<Step>(1);
  const [email, setEmail] = useState("");
  const [key, setKey] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const headingRef = useStepFocus(step);
  const limited = state === "rate-limited";
  const wrongKey = state === "wrong-password";

  const go = (s: Step) => {
    setError(null);
    setStep(s);
  };

  function submitKey(e: FormEvent) {
    e.preventDefault();
    if (wrongKey) return;
    if (key.replace(/[^a-z0-9]/gi, "").length !== 52) return setError("A recovery key has 52 characters.");
    go(2);
  }

  function submitPassword(e: FormEvent) {
    e.preventDefault();
    if (scorePassword(password).score < 3) return setError("Use at least 12 characters.");
    if (password !== confirm) return setError("The two passwords don't match.");
    go(3);
  }

  return (
    <div>
      <StepProgress step={step} total={3} />
      {step === 2 ? (
        <button
          type="button"
          onClick={() => go(1)}
          className="-ml-2 mb-4 inline-flex min-h-touch items-center gap-1 rounded-md px-2 text-sm text-muted hover:text-text focus-visible:outline-2 focus-visible:outline-focus"
        >
          <ChevronLeftIcon size={18} /> Back
        </button>
      ) : null}

      {step === 1 && (
        <form onSubmit={submitKey} noValidate>
          <AuthHeading title="Recover your vault" headingRef={headingRef}>
            Use the recovery key you saved.
          </AuthHeading>

          {limited ? (
            <AuthNotice tone="warning" title="Recovery is paused" className="mb-6">
              Too many attempts. Try again in {RATE_LIMIT_RETRY}.
            </AuthNotice>
          ) : null}

          <fieldset disabled={limited} className="space-y-5">
            <Field>
              <Field.Label>Email</Field.Label>
              <Input
                type="email"
                inputMode="email"
                autoComplete="username"
                spellCheck={false}
                autoCapitalize="off"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <Field invalid={wrongKey || !!error}>
              <Field.Label>Recovery key</Field.Label>
              <Textarea
                rows={3}
                autoComplete="off"
                spellCheck={false}
                autoCapitalize="characters"
                placeholder="XXXX XXXX XXXX …"
                value={key}
                onChange={(e) => setKey(e.target.value)}
                className="font-mono uppercase tracking-[0.12em]"
              />
              {wrongKey ? (
                <Field.Error>That key doesn&rsquo;t match this account. Check each group against your saved copy.</Field.Error>
              ) : error ? (
                <Field.Error>{error}</Field.Error>
              ) : (
                <Field.Hint>52 characters. Spaces and dashes are ignored.</Field.Hint>
              )}
            </Field>
          </fieldset>
          <Button type="submit" className="mt-8 w-full" disabled={limited}>
            Continue
          </Button>
          <p className="mt-6 text-center text-sm text-muted">
            Remembered it?{" "}
            <Link href="/login" className="font-medium text-text underline-offset-4 hover:underline">
              Log in
            </Link>
          </p>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={submitPassword} noValidate>
          <AuthHeading title="Set a new master password" headingRef={headingRef}>
            Your recovery key checked out.
          </AuthHeading>
          <div className="space-y-5">
            <Field>
              <Field.Label>New master password</Field.Label>
              <PasswordInput autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
              <StrengthMeter value={password} />
            </Field>
            <Field invalid={!!error}>
              <Field.Label>Confirm new master password</Field.Label>
              <PasswordInput autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
              {error ? <Field.Error>{error}</Field.Error> : null}
            </Field>
          </div>
          <Button type="submit" className="mt-8 w-full">
            Set password
          </Button>
        </form>
      )}

      {step === 3 && (
        <div>
          <AuthHeading title="Save your new recovery key" headingRef={headingRef}>
            Your old key no longer works.
          </AuthHeading>
          <RecoveryKeyBlock groups={SAMPLE_NEW_RECOVERY_KEY} label="New recovery key" />
          <Button href="/" className="mt-6 w-full" trailingIcon={<ArrowUpRightIcon size={18} />}>
            I&rsquo;ve saved it, open my vault
          </Button>
        </div>
      )}
    </div>
  );
}
