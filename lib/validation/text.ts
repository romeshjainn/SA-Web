import { isBlank, type ValidateOptions, type ValidationError } from "@/lib/validation/types";

export const TEXT_LIMITS = {
  title: 120,
  notes: 20_000,
  customFieldLabel: 60,
  customFieldValue: 500,
  tag: 32,
  tags: 20,
} as const;

export function charCount(value: string) {
  return [...value].length;
}

export function validateLength(
  value: string,
  max: number,
  { required = false, label = "this" }: ValidateOptions & { label?: string } = {}
): ValidationError {
  if (isBlank(value)) return required ? `Enter ${label}` : null;
  const length = charCount(value.trim());
  return length > max ? `Keep it to ${max.toLocaleString("en-IN")} characters or fewer (now ${length.toLocaleString("en-IN")})` : null;
}

export function validateTitle(value: string, { required = true }: ValidateOptions = {}): ValidationError {
  return validateLength(value, TEXT_LIMITS.title, { required, label: "a title" });
}

export function validateNotes(value: string, { required = false }: ValidateOptions = {}): ValidationError {
  return validateLength(value, TEXT_LIMITS.notes, { required, label: "a note" });
}

export type CustomFieldErrors = { label?: string; value?: string };

export function validateCustomField({ label, value }: { label: string; value: string }): CustomFieldErrors {
  const errors: CustomFieldErrors = {};
  if (isBlank(label) && !isBlank(value)) errors.label = "Add a label for this field";
  const labelError = validateLength(label, TEXT_LIMITS.customFieldLabel);
  const valueError = validateLength(value, TEXT_LIMITS.customFieldValue);
  if (labelError) errors.label = labelError;
  if (valueError) errors.value = valueError;
  return errors;
}

export function normalizeTag(value: string) {
  return value.trim().toLowerCase().replace(/^#+/, "").replace(/\s+/g, "-");
}

export function normalizeTags(tags: string[]) {
  return [...new Set(tags.map(normalizeTag).filter(Boolean))];
}

export function validateTag(value: string): ValidationError {
  const tag = normalizeTag(value);
  if (!tag) return "Enter a tag";
  return charCount(tag) > TEXT_LIMITS.tag ? `Tags can be up to ${TEXT_LIMITS.tag} characters` : null;
}

export function validateTags(tags: string[]): ValidationError {
  const normalized = normalizeTags(tags);
  if (normalized.length > TEXT_LIMITS.tags) return `Use up to ${TEXT_LIMITS.tags} tags`;
  const long = normalized.find((tag) => charCount(tag) > TEXT_LIMITS.tag);
  return long ? `Tags can be up to ${TEXT_LIMITS.tag} characters` : null;
}

export function canAddTag(tags: string[], next: string): ValidationError {
  const error = validateTag(next);
  if (error) return error;
  const normalized = normalizeTags(tags);
  if (normalized.includes(normalizeTag(next))) return "That tag is already added";
  return normalized.length >= TEXT_LIMITS.tags ? `Use up to ${TEXT_LIMITS.tags} tags` : null;
}
