"use client";

import { useState, type FormEvent } from "react";
import { Button, Field, PasswordInput } from "@/design-system/primitives";
import { KeyIcon, LockIcon, LogOutIcon } from "@/design-system/icons";
import { ATTEMPTS_LEFT, RATE_LIMIT_RETRY, SAMPLE_EMAIL, type AuthErrorState } from "@/design-data/auth";
import { AuthHeading } from "./AuthHeading";
import { AuthNotice } from "./AuthNotice";

export function UnlockForm({ state }: { state: AuthErrorState | null }) {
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
      <AuthHeading title="Locked" icon={<LockIcon size={26} />}>
        {SAMPLE_EMAIL}
      </AuthHeading>

      {limited ? (
        <AuthNotice tone="warning" title="Unlocking is paused" className="mb-6">
          Too many wrong attempts. Try again in {RATE_LIMIT_RETRY}, or use your passkey.
        </AuthNotice>
      ) : null}

      <Field invalid={wrong} disabled={limited}>
        <Field.Label>Master password</Field.Label>
        <PasswordInput autoFocus value={password} onChange={(e) => setPassword(e.target.value)} />
        {wrong ? (
          <Field.Error>That password didn&rsquo;t unlock the vault. {ATTEMPTS_LEFT} attempts left.</Field.Error>
        ) : null}
      </Field>

      <Button type="submit" className="mt-8 w-full" loading={pending} disabled={limited}>
        Unlock
      </Button>

      <div className="mt-2 grid grid-cols-2 gap-2">
        <Button variant="ghost" leadingIcon={<KeyIcon size={18} />}>
          Use passkey
        </Button>
        <Button variant="ghost" href="/login" leadingIcon={<LogOutIcon size={18} />}>
          Sign out
        </Button>
      </div>
    </form>
  );
}
