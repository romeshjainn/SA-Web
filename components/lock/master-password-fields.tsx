"use client";

import { masterPasswordIssue, MASTER_PASSWORD_MAX_LENGTH, MASTER_PASSWORD_MIN_LENGTH } from "@/lib/vault/policy";
import { FormField } from "@/components/common/form-field";
import { PasswordInput } from "@/components/auth/password-input";
import { StrengthMeter } from "@/components/passwords/strength-meter";

export type NewPasswordValues = { password: string; confirm: string };
export type NewPasswordErrors = Partial<Record<keyof NewPasswordValues, string>>;

export function newPasswordErrors(values: NewPasswordValues): NewPasswordErrors {
  const issue = masterPasswordIssue(values.password);
  if (issue) return { password: issue };
  if (values.confirm !== values.password) return { confirm: "Passwords don't match." };
  return {};
}

type MasterPasswordFieldsProps = {
  idPrefix: string;
  label: string;
  values: NewPasswordValues;
  errors: NewPasswordErrors;
  disabled?: boolean;
  onChange: (field: keyof NewPasswordValues, value: string) => void;
};

export function MasterPasswordFields({ idPrefix, label, values, errors, disabled, onChange }: MasterPasswordFieldsProps) {
  const passwordId = `${idPrefix}-password`;
  const confirmId = `${idPrefix}-confirm`;

  return (
    <>
      <FormField
        id={passwordId}
        label={label}
        hint={`At least ${MASTER_PASSWORD_MIN_LENGTH} characters. A long passphrase is easiest to remember.`}
        error={errors.password}
        required
      >
        <PasswordInput
          id={passwordId}
          name="new-master-password"
          autoComplete="off"
          required
          aria-required
          maxLength={MASTER_PASSWORD_MAX_LENGTH}
          aria-describedby={errors.password ? `${passwordId}-error` : `${passwordId}-hint`}
          disabled={disabled}
          value={values.password}
          onChange={(event) => onChange("password", event.target.value)}
          error={errors.password}
          className="font-mono"
        />
        <StrengthMeter password={values.password} className="pt-1" />
      </FormField>
      <FormField id={confirmId} label="Confirm master password" error={errors.confirm} required>
        <PasswordInput
          id={confirmId}
          name="confirm-master-password"
          autoComplete="off"
          required
          aria-required
          maxLength={MASTER_PASSWORD_MAX_LENGTH}
          disabled={disabled}
          value={values.confirm}
          onChange={(event) => onChange("confirm", event.target.value)}
          error={errors.confirm}
          className="font-mono"
        />
      </FormField>
    </>
  );
}
