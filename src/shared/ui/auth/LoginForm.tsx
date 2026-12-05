"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button, Field, Input, PasswordInput } from "@/design-system/primitives";
import { KeyIcon } from "@/design-system/icons";
import { ATTEMPTS_LEFT, RATE_LIMIT_RETRY, SAMPLE_EMAIL, type AuthErrorState } from "@/design-data/auth";
import { AuthHeading } from "./AuthHeading";
import { AuthNotice } from "./AuthNotice";

export function LoginForm({ state }: { state: AuthErrorState | null }) {
  const [email, setEmail] = useState(state ? SAMPLE_EMAIL : "");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const limited = state === "rate-limited";
  const wrong = state === "wrong-password";

  function submit(e: FormEvent) {
    e.preventDefault();
    setPending(true);
    window.setTimeout(() => setPending(false), 1200);
  }

  return (
    <form onSubmit={submit} noValidate>
      <AuthHeading title="Welcome back" />

      {limited ? (
        <AuthNotice tone="warning" title="Too many attempts" className="mb-6">
          For your safety, logging in is paused. Try again in {RATE_LIMIT_RETRY}.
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
        <Field invalid={wrong}>
          <div className="flex items-baseline justify-between gap-4">
            <Field.Label>Master password</Field.Label>
            <Link href="/recover" className="text-sm text-muted underline-offset-4 hover:text-text hover:underline">
              Forgot it?
            </Link>
          </div>
          <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} />
          {wrong ? (
            <Field.Error>
              That email and password don&rsquo;t match. {ATTEMPTS_LEFT} attempts left before a short pause.
            </Field.Error>
          ) : null}
        </Field>
      </fieldset>

      <Button type="submit" className="mt-8 w-full" loading={pending} disabled={limited}>
        Log in
      </Button>

      <Button variant="ghost" className="mt-2 w-full" leadingIcon={<KeyIcon size={18} />} disabled={limited}>
        Use a passkey
      </Button>

      <p className="mt-8 text-center text-sm text-muted">
        New here?{" "}
        <Link href="/signup" className="font-medium text-text underline-offset-4 hover:underline">
          Create a vault
        </Link>
      </p>
    </form>
  );
}
