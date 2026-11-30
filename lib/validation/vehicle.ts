import { INDIAN_STATE_CODES } from "@/lib/validation/identity";
import { codeInput, isBlank, numericInput, type FieldMeta, type ValidateOptions, type ValidationError } from "@/lib/validation/types";

const REGULAR_PLATE = /^([A-Z]{2})(\d{1,2})([A-Z]{0,3})(\d{1,4})$/;
const BH_PLATE = /^(\d{2})BH(\d{4})([A-Z]{1,2})$/;

export function normalizeRegistration(value: string) {
  return value.replace(/[\s\-.]/g, "").toUpperCase();
}

export function formatRegistration(value: string) {
  const plate = normalizeRegistration(value);
  const bh = BH_PLATE.exec(plate);
  if (bh) return `${bh[1]} BH ${bh[2]} ${bh[3]}`;
  const regular = REGULAR_PLATE.exec(plate);
  if (regular) return [regular[1], regular[2], regular[3], regular[4]].filter(Boolean).join(" ");
  return plate;
}

export function isBharatSeries(value: string) {
  return BH_PLATE.test(normalizeRegistration(value));
}

export function validateRegistration(
  value: string,
  { required = false, currentYear = new Date().getFullYear() }: ValidateOptions & { currentYear?: number } = {}
): ValidationError {
  if (isBlank(value)) return required ? "Enter the registration number" : null;
  const plate = normalizeRegistration(value);
  if (!/^[A-Z0-9]+$/.test(plate)) return "Registration numbers have only letters and digits";
  const bh = BH_PLATE.exec(plate);
  if (bh) {
    const year = 2000 + Number(bh[1]);
    return year < 2021 || year > currentYear ? "BH series numbers start with the registration year, 21 or later" : null;
  }
  if (/^\d{2}BH/.test(plate)) return "BH series numbers look like 22 BH 1234 AA";
  const regular = REGULAR_PLATE.exec(plate);
  if (!regular) return "Enter a number like MH 12 AB 1234 or 22 BH 1234 AA";
  if (plate.length < 6) return "Enter the full number, like MH 12 AB 1234";
  if (!INDIAN_STATE_CODES.has(regular[1])) return "Registration numbers start with a state code, like MH or KA";
  if (Number(regular[4]) === 0) return "The last part of the number can't be 0000";
  return null;
}

export const registrationField: FieldMeta = {
  input: codeInput({ maxLength: 15, placeholder: "MH 12 AB 1234" }),
  hint: "Like MH 12 AB 1234, or 22 BH 1234 AA for BH series",
};

export const VIN_PATTERN = /^[A-HJ-NPR-Z0-9]{17}$/;

export function normalizeVin(value: string) {
  return value.replace(/[\s-]/g, "").toUpperCase();
}

export function validateVin(value: string, { required = false }: ValidateOptions = {}): ValidationError {
  if (isBlank(value)) return required ? "Enter the VIN" : null;
  const vin = normalizeVin(value);
  if (!/^[A-Z0-9]+$/.test(vin)) return "VINs have only letters and digits";
  if (vin.length !== 17) return "A VIN is 17 characters";
  return VIN_PATTERN.test(vin) ? null : "VINs never use the letters I, O or Q. Check for 1 or 0";
}

export function validateChassisNumber(value: string, { required = false }: ValidateOptions = {}): ValidationError {
  if (isBlank(value)) return required ? "Enter the chassis number" : null;
  const chassis = normalizeVin(value);
  if (!/^[A-Z0-9]+$/.test(chassis)) return "Chassis numbers have only letters and digits";
  if (chassis.length === 17) return VIN_PATTERN.test(chassis) ? null : "17-character chassis numbers never use I, O or Q. Check for 1 or 0";
  return chassis.length >= 6 && chassis.length <= 25 ? null : "Chassis numbers are usually 17 characters";
}

export const chassisNumberField: FieldMeta = {
  input: codeInput({ maxLength: 25, placeholder: "MA3FJEB1S00123456" }),
  hint: "17 characters on newer vehicles, printed on the RC",
};

export function normalizeEngineNumber(value: string) {
  return value.replace(/\s/g, "").toUpperCase();
}

export function validateEngineNumber(value: string, { required = false }: ValidateOptions = {}): ValidationError {
  if (isBlank(value)) return required ? "Enter the engine number" : null;
  const engine = normalizeEngineNumber(value);
  if (!/^[A-Z0-9][A-Z0-9-]*$/.test(engine)) return "Engine numbers have only letters, digits and hyphens";
  return engine.length >= 5 && engine.length <= 25 ? null : "Engine numbers are 5 to 25 characters";
}

export const engineNumberField: FieldMeta = {
  input: codeInput({ maxLength: 25, placeholder: "K12MN1234567" }),
  hint: "Printed on the RC",
};

export const ODOMETER_MAX = 2_000_000;

export function parseOdometer(value: string) {
  const cleaned = value.replace(/[\s,]/g, "").replace(/km$/i, "");
  return /^\d+$/.test(cleaned) && Number(cleaned) <= ODOMETER_MAX ? Number(cleaned) : undefined;
}

export function validateOdometer(value: string, { required = false }: ValidateOptions = {}): ValidationError {
  if (isBlank(value)) return required ? "Enter the odometer reading" : null;
  const cleaned = value.replace(/[\s,]/g, "").replace(/km$/i, "");
  if (!/^\d+$/.test(cleaned)) return "Enter whole kilometres, like 42,500";
  return Number(cleaned) <= ODOMETER_MAX ? null : "That reading looks too high";
}

export const odometerField: FieldMeta = {
  input: numericInput({ maxLength: 12, placeholder: "42,500" }),
  hint: "In kilometres",
};
