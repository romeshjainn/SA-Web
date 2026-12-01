"use client";

import { useState } from "react";
import { useVaultSession } from "@/lib/vault/session-provider";
import { vaultSessionMessage } from "@/lib/vault/errors";
import { AuthCard } from "@/components/auth/auth-card";
import { FormMessage } from "@/components/auth/form-message";
import { SubmitButton } from "@/components/auth/submit-button";
import {
  MasterPasswordFields,
  newPasswordErrors,
  type NewPasswordErrors,
  type NewPasswordValues,
} from "@/components/lock/master-password-fields";

type SetupMasterPasswordProps = {
  onStart: () => void;
  onCreated: (recoveryKey: string, password: string) => void;
  onFailed: () => void;
};

export function SetupMasterPassword({ onStart, onCreated, onFailed }: SetupMasterPasswordProps) {
  const { setup } = useVaultSession();
  const [values, setValues] = useState<NewPasswordValues>({ password: "", confirm: "" });
  const [errors, setErrors] = useState<NewPasswordErrors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function update(field: keyof NewPasswordValues, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const next = newPasswordErrors(values);
    setErrors(next);
    setMessage(null);
    if (Object.keys(next).length > 0) return;
    setPending(true);
    onStart();
    try {
      const { recoveryKey } = await setup(values.password);
      setValues({ password: "", confirm: "" });
      onCreated(recoveryKey, values.password);
    } catch (error) {
      onFailed();
      setMessage(vaultSessionMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthCard
      title="Create your master password"
      description="It encrypts everything in Vault on your device. We never see it, so we can't reset it for you."
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {message && <FormMessage tone="error">{message}</FormMessage>}
        <MasterPasswordFields
          idPrefix="setup-master"
          label="Master password"
          values={values}
          errors={errors}
          disabled={pending}
          onChange={update}
        />
        <p className="rounded-lg border bg-subtle px-3 py-2.5 text-xs/5 text-muted-foreground">
          It&apos;s also the password you sign in with. Next, you&apos;ll save a recovery key in case you forget it.
        </p>
        <SubmitButton pending={pending} pendingLabel="Securing your vault…">
          Create vault
        </SubmitButton>
      </form>
    </AuthCard>
  );
}
