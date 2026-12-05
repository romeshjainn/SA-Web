"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button, Checkbox, Field, Input, PasswordInput } from "@/design-system/primitives";
import { ArrowUpRightIcon, CheckIcon, ChevronLeftIcon, KeyIcon } from "@/design-system/icons";
import { SAMPLE_RECOVERY_KEY, scorePassword } from "@/design-data/auth";
import { AuthHeading } from "./AuthHeading";
import { AuthNotice } from "./AuthNotice";
import { RecoveryKeyBlock } from "./RecoveryKeyBlock";
import { StepProgress } from "./StepProgress";
import { StrengthMeter } from "./StrengthMeter";
import { useStepFocus } from "./useStepFocus";

type Step = 1 | 2 | 3 | 4 | 5 | 6;
const TOTAL = 5;
const LAST_GROUP = SAMPLE_RECOVERY_KEY[SAMPLE_RECOVERY_KEY.length - 1] ?? "";

export function SignupFlow() {
  const [step, setStep] = useState<Step>(1);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [understood, setUnderstood] = useState(false);
  const [lastGroup, setLastGroup] = useState("");
  const [error, setError] = useState<string | null>(null);
  const headingRef = useStepFocus(step);

  const go = (next: Step) => {
    setError(null);
    setStep(next);
  };

  const back =
    step > 1 && step < 6 ? (
      <button
        type="button"
        onClick={() => go((step - 1) as Step)}
        className="-ml-2 mb-4 inline-flex min-h-touch items-center gap-1 rounded-md px-2 text-sm text-muted hover:text-text focus-visible:outline-2 focus-visible:outline-focus"
      >
        <ChevronLeftIcon size={18} /> Back
      </button>
    ) : null;

  function submitEmail(e: FormEvent) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError("Enter an email address like name@example.com.");
    go(2);
  }

  function submitPassword(e: FormEvent) {
    e.preventDefault();
    if (scorePassword(password).score < 3) return setError("Use at least 12 characters.");
    if (password !== confirm) return setError("The two passwords don't match.");
    go(3);
  }

  function submitConfirmKey(e: FormEvent) {
    e.preventDefault();
    if (lastGroup.trim().toUpperCase() !== LAST_GROUP) {
      return setError("That doesn't match the last group of your key. Check your saved copy.");
    }
    go(6);
  }

  return (
    <div>
      {step < 6 ? <StepProgress step={step} total={TOTAL} /> : null}
      {back}

      {step === 1 && (
        <form onSubmit={submitEmail} noValidate>
          <AuthHeading title="Create your vault" headingRef={headingRef} />
          <Field invalid={!!error}>
            <Field.Label>Email</Field.Label>
            <Input
              type="email"
              inputMode="email"
              autoComplete="email"
              spellCheck={false}
              autoCapitalize="off"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {error ? <Field.Error>{error}</Field.Error> : <Field.Hint>Used to sign in.</Field.Hint>}
          </Field>
          <Button type="submit" className="mt-8 w-full">
            Continue
          </Button>
          <p className="mt-6 text-center text-sm text-muted">
            Already have a vault?{" "}
            <Link href="/login" className="font-medium text-text underline-offset-4 hover:underline">
              Log in
            </Link>
          </p>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={submitPassword} noValidate>
          <AuthHeading title="Choose a master password" headingRef={headingRef}>
            Long and memorable beats complex.
          </AuthHeading>
          <div className="space-y-5">
            <Field>
              <Field.Label>Master password</Field.Label>
              <PasswordInput
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-describedby="pv-strength"
              />
              <StrengthMeter id="pv-strength" value={password} />
            </Field>
            <Field invalid={!!error && password !== confirm}>
              <Field.Label>Confirm master password</Field.Label>
              <PasswordInput autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
              {error ? <Field.Error>{error}</Field.Error> : null}
            </Field>
          </div>
          <Button type="submit" className="mt-8 w-full">
            Continue
          </Button>
        </form>
      )}

      {step === 3 && (
        <div>
          <AuthHeading title="We can't reset this password" icon={<KeyIcon size={26} />} headingRef={headingRef}>
            We never see it. Next you&rsquo;ll get a recovery key, the only other way back in.
          </AuthHeading>
          <div className="mt-6">
            <Checkbox
              label="I understand a forgotten password can't be recovered without the recovery key."
              checked={understood}
              onChange={(e) => setUnderstood(e.target.checked)}
            />
          </div>
          <Button className="mt-8 w-full" disabled={!understood} onClick={() => go(4)}>
            Show my recovery key
          </Button>
        </div>
      )}

      {step === 4 && (
        <div>
          <AuthHeading title="Save your recovery key" headingRef={headingRef}>
            Shown once. Keep it offline.
          </AuthHeading>
          <RecoveryKeyBlock groups={SAMPLE_RECOVERY_KEY} />
          <Button className="mt-6 w-full" onClick={() => go(5)}>
            I&rsquo;ve saved it
          </Button>
        </div>
      )}

      {step === 5 && (
        <form onSubmit={submitConfirmKey} noValidate>
          <AuthHeading title="Confirm your recovery key" headingRef={headingRef}>
            Type its last four characters.
          </AuthHeading>
          <Field invalid={!!error}>
            <Field.Label>Last group</Field.Label>
            <Input
              autoComplete="off"
              spellCheck={false}
              autoCapitalize="characters"
              maxLength={4}
              placeholder="XXXX"
              value={lastGroup}
              onChange={(e) => setLastGroup(e.target.value)}
              className="max-w-40 font-mono text-lg uppercase tracking-[0.2em]"
            />
            {error ? <Field.Error>{error}</Field.Error> : <Field.Hint>Not case-sensitive. Sample: {LAST_GROUP}</Field.Hint>}
          </Field>
          <Button type="submit" className="mt-8 w-full">
            Confirm
          </Button>
        </form>
      )}

      {step === 6 && (
        <div>
          <AuthHeading title="Your vault is ready" icon={<CheckIcon size={26} />} headingRef={headingRef}>
            Signed in as <span className="text-text">{email || "asha@example.com"}</span>
          </AuthHeading>
          <Button href="/" className="mt-8 w-full" trailingIcon={<ArrowUpRightIcon size={18} />}>
            Open my vault
          </Button>
        </div>
      )}
    </div>
  );
}
