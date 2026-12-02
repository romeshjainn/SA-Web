import { Mail, Smartphone, type LucideIcon } from "lucide-react";
import type { Contact, ContactKind } from "@/lib/types";
import {
  emailField,
  formatPhone,
  normalizeEmail,
  normalizePhone,
  phoneField,
  validateEmail,
  validateLength,
  validatePhone,
  type FieldMeta,
} from "@/lib/validation";

export const contactKinds: Record<ContactKind, { label: string; short: string; noun: string; group: string; icon: LucideIcon; field: FieldMeta }> = {
  email: { label: "Email", short: "email", noun: "email address", group: "Emails", icon: Mail, field: emailField },
  phone: { label: "Mobile number", short: "mobile number", noun: "mobile number", group: "Mobile numbers", icon: Smartphone, field: phoneField },
};

export const CONTACT_LABEL_MAX = 40;
export const CONTACT_NOTE_MAX = 500;

export function digitsOf(value: string) {
  return value.replace(/\D/g, "");
}

export function normalizeContact(kind: ContactKind, value: string) {
  return kind === "email" ? normalizeEmail(value) : (normalizePhone(value) ?? digitsOf(value));
}

export function formatContactValue(kind: ContactKind, value: string) {
  return kind === "email" ? normalizeEmail(value) : formatPhone(value);
}

export function validateContact(kind: ContactKind, value: string) {
  return (kind === "email" ? validateEmail(value, { required: true }) : validatePhone(value, { required: true })) ?? undefined;
}

export function validateContactLabel(value: string) {
  return validateLength(value, CONTACT_LABEL_MAX, { required: true, label: "a label, like Personal or Work" }) ?? undefined;
}

export function validateContactNote(value: string) {
  return validateLength(value, CONTACT_NOTE_MAX) ?? undefined;
}

export function contactMatchesValue(contact: Pick<Contact, "kind" | "value">, value: string) {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (contact.kind === "email") return normalizeEmail(contact.value) === normalizeEmail(trimmed);
  const phone = normalizePhone(trimmed);
  return phone !== null && normalizeContact("phone", contact.value) === phone;
}

export function findContactByValue(contacts: Contact[], value: string) {
  return contacts.find((contact) => contactMatchesValue(contact, value));
}

export function sortContacts(list: Contact[]) {
  return [...list].sort((a, b) => Number(Boolean(b.primary)) - Number(Boolean(a.primary)) || a.label.localeCompare(b.label));
}
