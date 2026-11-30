import { codeInput, isBlank, numericInput, type FieldMeta, type ValidateOptions, type ValidationError } from "@/lib/validation/types";

export const INDIAN_STATE_CODES = new Set([
  "AN", "AP", "AR", "AS", "BR", "CG", "CH", "CT", "DD", "DL", "DN", "GA", "GJ", "HP", "HR", "JH", "JK", "KA", "KL", "LA",
  "LD", "MH", "ML", "MN", "MP", "MZ", "NL", "OD", "OR", "PB", "PY", "RJ", "SK", "TG", "TN", "TR", "TS", "UA", "UK", "UP", "WB",
]);

const strip = (value: string) => value.replace(/[\s-]/g, "").toUpperCase();

export const PAN_PATTERN = /^[A-Z]{3}[ABCFGHJLPT][A-Z]\d{4}[A-Z]$/;

export function normalizePan(value: string) {
  return strip(value);
}

export function validatePan(value: string, { required = false }: ValidateOptions = {}): ValidationError {
  if (isBlank(value)) return required ? "Enter the PAN" : null;
  const pan = normalizePan(value);
  if (!/^[A-Z]{5}\d{4}[A-Z]$/.test(pan)) return "PAN is 10 characters: 5 letters, 4 digits, 1 letter, like ABCPE1234F";
  return PAN_PATTERN.test(pan) ? null : "The 4th letter of a PAN must be one of A, B, C, F, G, H, J, L, P or T";
}

export const panField: FieldMeta = {
  input: codeInput({ maxLength: 10, placeholder: "ABCPE1234F" }),
  hint: "10 characters, like ABCPE1234F",
};

const VERHOEFF_D = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];
const VERHOEFF_P = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];
const VERHOEFF_INV = [0, 4, 3, 2, 1, 5, 6, 7, 8, 9];

function verhoeffState(digits: string, offset: number) {
  let check = 0;
  const reversed = [...digits].reverse();
  reversed.forEach((digit, index) => {
    check = VERHOEFF_D[check][VERHOEFF_P[(index + offset) % 8][Number(digit)]];
  });
  return check;
}

export function verhoeffValid(digits: string) {
  return /^\d+$/.test(digits) && verhoeffState(digits, 0) === 0;
}

export function verhoeffCheckDigit(digits: string) {
  return String(VERHOEFF_INV[verhoeffState(digits, 1)]);
}

export function normalizeAadhaar(value: string) {
  return value.replace(/[\s-]/g, "");
}

export function formatAadhaar(value: string) {
  return normalizeAadhaar(value).replace(/\D/g, "").slice(0, 12).replace(/(\d{4})(?=\d)/g, "$1 ");
}

export function maskAadhaar(value: string) {
  const digits = normalizeAadhaar(value).replace(/\D/g, "");
  return `•••• •••• ${digits.slice(-4).padStart(4, "•")}`;
}

export function validateAadhaar(value: string, { required = false }: ValidateOptions = {}): ValidationError {
  if (isBlank(value)) return required ? "Enter the Aadhaar number" : null;
  const digits = normalizeAadhaar(value);
  if (!/^\d+$/.test(digits)) return "Aadhaar numbers contain digits only";
  if (digits.length !== 12) return "Aadhaar is 12 digits";
  if (/^[01]/.test(digits)) return "Aadhaar numbers don't start with 0 or 1";
  return verhoeffValid(digits) ? null : "That Aadhaar number isn't valid. Check for a typo";
}

export const aadhaarField: FieldMeta = {
  input: numericInput({ maxLength: 14, placeholder: "1234 5678 9012" }),
  hint: "12 digits",
};

export const PASSPORT_PATTERN = /^[A-Z]\d{7}$/;

export function normalizePassport(value: string) {
  return strip(value);
}

export function validatePassport(value: string, { required = false }: ValidateOptions = {}): ValidationError {
  if (isBlank(value)) return required ? "Enter the passport number" : null;
  const passport = normalizePassport(value);
  return PASSPORT_PATTERN.test(passport) ? null : "Indian passport numbers are 1 letter and 7 digits, like K1234567";
}

export const passportField: FieldMeta = {
  input: codeInput({ maxLength: 9, placeholder: "K1234567" }),
  hint: "1 letter and 7 digits, like K1234567",
};

export function normalizeDrivingLicence(value: string) {
  return value.replace(/[\s\-/]/g, "").toUpperCase();
}

export function formatDrivingLicence(value: string) {
  const dl = normalizeDrivingLicence(value);
  return /^[A-Z]{2}\d{13}$/.test(dl) ? `${dl.slice(0, 4)} ${dl.slice(4)}` : dl;
}

export function validateDrivingLicence(
  value: string,
  { required = false, currentYear = new Date().getFullYear() }: ValidateOptions & { currentYear?: number } = {}
): ValidationError {
  if (isBlank(value)) return required ? "Enter the licence number" : null;
  const dl = normalizeDrivingLicence(value);
  if (!/^[A-Z0-9]+$/.test(dl)) return "Licence numbers have only letters and digits";
  if (!INDIAN_STATE_CODES.has(dl.slice(0, 2))) return "Licence numbers start with a state code, like MH or DL";
  if (dl.length < 10 || dl.length > 20) return "Licence numbers are usually 15 characters, like MH14 20110062821";
  if (/^[A-Z]{2}\d{13}$/.test(dl)) {
    const year = Number(dl.slice(4, 8));
    if (year < 1950 || year > currentYear) return "The issue year in this licence number doesn't look right";
  }
  return null;
}

export const drivingLicenceField: FieldMeta = {
  input: codeInput({ maxLength: 20, placeholder: "MH14 20110062821" }),
  hint: "State code, RTO code, year and number, like MH14 20110062821",
};

export const VOTER_ID_PATTERN = /^[A-Z]{3}\d{7}$/;

export function normalizeVoterId(value: string) {
  return value.replace(/[\s\-/]/g, "").toUpperCase();
}

export function validateVoterId(value: string, { required = false }: ValidateOptions = {}): ValidationError {
  if (isBlank(value)) return required ? "Enter the voter ID (EPIC) number" : null;
  return VOTER_ID_PATTERN.test(normalizeVoterId(value)) ? null : "Voter ID (EPIC) is 3 letters and 7 digits, like ABC1234567";
}

export const voterIdField: FieldMeta = {
  input: codeInput({ maxLength: 10, placeholder: "ABC1234567" }),
  hint: "3 letters and 7 digits, like ABC1234567",
};
