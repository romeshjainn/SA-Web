import type {
  Contact,
  Credential,
  DocumentTypeId,
  ItemRef,
  LinkableCollection,
  NoteItem,
  Profile,
  VaultDocument,
} from "@/lib/types";
import type { LinkableItem } from "@/lib/relations";
import { documentNumberRule, getDocumentType, validateDocumentField } from "@/lib/document-types";
import { formatDate, lastFour, todayIso } from "@/lib/format";
import { isIsoDate, validateDateOfBirth } from "@/lib/validation";

export type PersonalFactKey =
  | "fullName"
  | "dateOfBirth"
  | "gender"
  | "bloodGroup"
  | "fatherName"
  | "nationality"
  | "placeOfBirth"
  | "email"
  | "phone"
  | "altPhone"
  | "address"
  | "city"
  | "country"
  | "aadhaar"
  | "pan"
  | "passport"
  | "passportIssuedOn"
  | "passportExpiresOn"
  | "passportPlaceOfIssue"
  | "drivingLicence"
  | "drivingLicenceExpiresOn"
  | "voterId";

export type PersonalFact = {
  key: PersonalFactKey;
  label: string;
  value: string;
  source: string;
  confirmed: boolean;
  contactId?: string;
};

export type OwnedDocument = { type: DocumentTypeId; ref: ItemRef; title: string };

export type PersonalDetails = {
  ownerName: string;
  facts: Partial<Record<PersonalFactKey, PersonalFact[]>>;
  documents: OwnedDocument[];
};

export const NO_PERSONAL_DETAILS: PersonalDetails = { ownerName: "", facts: {}, documents: [] };

const factMeta: Record<PersonalFactKey, { label: string; aliases: string[] }> = {
  fullName: {
    label: "name",
    aliases: [
      "full name",
      "name",
      "owner",
      "owner name",
      "holder",
      "holder name",
      "account holder",
      "account holder name",
      "cardholder",
      "cardholder name",
      "name on card",
      "name on document",
      "registered owner",
      "policy holder",
      "policyholder",
      "policy holder name",
      "policyholder name",
      "insured name",
      "applicant name",
      "passenger name",
    ],
  },
  dateOfBirth: { label: "date of birth", aliases: ["date of birth", "dob", "d o b", "birth date", "birthdate"] },
  gender: { label: "gender", aliases: ["gender", "sex"] },
  bloodGroup: { label: "blood group", aliases: ["blood group", "blood type"] },
  fatherName: { label: "father's name", aliases: ["father name", "fathers name"] },
  nationality: { label: "nationality", aliases: ["nationality", "citizenship"] },
  placeOfBirth: { label: "place of birth", aliases: ["place of birth", "birth place", "birthplace"] },
  email: { label: "email", aliases: ["email", "e mail", "email id", "email address"] },
  phone: {
    label: "mobile",
    aliases: ["phone", "phone number", "phone no", "mobile", "mobile number", "mobile no", "contact number", "contact no"],
  },
  altPhone: {
    label: "alternate phone",
    aliases: ["alternate phone", "alternate mobile", "alternate number", "alternate phone number", "alternate mobile number", "alternate contact"],
  },
  address: { label: "address", aliases: ["address", "home address", "residential address", "aadhaar address", "address as per aadhaar"] },
  city: { label: "city", aliases: ["city"] },
  country: { label: "country", aliases: ["country"] },
  aadhaar: {
    label: "Aadhaar",
    aliases: [
      "aadhaar",
      "aadhar",
      "aadhaar number",
      "aadhar number",
      "aadhaar no",
      "aadhar no",
      "aadhaar card",
      "aadhar card",
      "aadhaar card number",
      "aadhar card number",
    ],
  },
  pan: { label: "PAN", aliases: ["pan", "pan number", "pan no", "pan card", "pan card number", "permanent account number"] },
  passport: { label: "passport", aliases: ["passport", "passport number", "passport no"] },
  passportIssuedOn: { label: "passport issue date", aliases: ["passport issue date", "passport issued on", "passport date of issue"] },
  passportExpiresOn: {
    label: "passport expiry",
    aliases: ["passport expiry", "passport expiry date", "passport expires on", "passport valid till"],
  },
  passportPlaceOfIssue: { label: "passport place of issue", aliases: ["passport place of issue", "passport issued at"] },
  drivingLicence: {
    label: "driving licence",
    aliases: [
      "driving licence",
      "driving license",
      "driving licence number",
      "driving license number",
      "driving licence no",
      "driving license no",
      "dl",
      "dl number",
      "dl no",
    ],
  },
  drivingLicenceExpiresOn: {
    label: "driving licence expiry",
    aliases: ["driving licence expiry", "driving license expiry", "dl expiry", "dl expiry date", "driving licence valid till"],
  },
  voterId: { label: "voter ID", aliases: ["voter id", "voter id number", "voter id no", "epic", "epic number", "epic no", "voter card"] },
};

const keyByAlias = new Map<string, PersonalFactKey>(
  (Object.keys(factMeta) as PersonalFactKey[]).flatMap((key) => factMeta[key].aliases.map((alias) => [alias, key] as const))
);

const numberFacts: Partial<Record<DocumentTypeId, PersonalFactKey>> = {
  aadhaar: "aadhaar",
  pan: "pan",
  passport: "passport",
  "driving-license": "drivingLicence",
  "voter-id": "voterId",
};

const valueFacts: Partial<Record<DocumentTypeId, Record<string, PersonalFactKey>>> = {
  aadhaar: { dob: "dateOfBirth", gender: "gender", address: "address" },
  pan: { dob: "dateOfBirth", fatherName: "fatherName" },
  passport: { dob: "dateOfBirth", nationality: "nationality", placeOfBirth: "placeOfBirth" },
  "driving-license": { dob: "dateOfBirth", bloodGroup: "bloodGroup" },
  "voter-id": { dob: "dateOfBirth" },
};

const prefillKeys = new Set<PersonalFactKey>(["dateOfBirth", "gender", "bloodGroup", "fatherName", "nationality", "placeOfBirth"]);
const dateKeys = new Set<PersonalFactKey>(["dateOfBirth", "passportIssuedOn", "passportExpiresOn", "drivingLicenceExpiresOn"]);
const identityKeys = new Set<PersonalFactKey>(["aadhaar", "pan", "passport", "drivingLicence", "voterId"]);
const visibleKeys = new Set<PersonalFactKey>(["fullName", "email", "city", "country", "nationality"]);

export function matchFactKey(label: string): PersonalFactKey | null {
  const normalized = label
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/^my /, "");
  return keyByAlias.get(normalized) ?? null;
}

function nameTokens(name: string) {
  return name
    .toLowerCase()
    .replace(/[^\p{L}\p{M}]+/gu, " ")
    .trim()
    .split(" ")
    .filter(Boolean)
    .sort();
}

export function isOwnerName(details: Pick<PersonalDetails, "ownerName">, name: string) {
  const owner = nameTokens(details.ownerName).join(" ");
  return owner.length > 0 && owner === nameTokens(name).join(" ");
}

function ownershipOf(ownerName: string, holder: string): "owner" | "possible" | "other" {
  if (isOwnerName({ ownerName }, holder)) return "owner";
  const holderTokens = nameTokens(holder);
  if (holderTokens.length === 0) return "possible";
  const owner = nameTokens(ownerName);
  return owner.length > 1 && owner.every((token) => holderTokens.includes(token)) ? "possible" : "other";
}

function isExpired(doc: VaultDocument, today: string) {
  return Boolean(doc.expiresOn && doc.expiresOn < today);
}

type PersonalState = { profile: Profile; contacts: Contact[]; documents: VaultDocument[] };

export function buildPersonalDetails({ profile, contacts, documents }: PersonalState, today = todayIso()): PersonalDetails {
  const ownerName = profile.name.trim();
  const facts: PersonalDetails["facts"] = {};
  const ownedDocuments: OwnedDocument[] = [];
  const fromProfile = new Set<PersonalFactKey>();

  function add(key: PersonalFactKey, value: unknown, source: string, confirmed: boolean, contactId?: string) {
    const clean = typeof value === "string" ? value.trim() : "";
    if (!clean || fromProfile.has(key)) return;
    const list = (facts[key] ??= []);
    const same = list.find((fact) => fact.value.toLowerCase() === clean.toLowerCase());
    if (!same) list.push({ key, label: factMeta[key].label, value: clean, source, confirmed, contactId });
    else if (confirmed && !same.confirmed) Object.assign(same, { confirmed, source });
  }

  function addFromProfile(key: PersonalFactKey, value: unknown, contactId?: string) {
    add(key, value, "Personal details", true, contactId);
    if (facts[key]) fromProfile.add(key);
  }

  function contactOf(kind: Contact["kind"], id: string | undefined) {
    const chosen = contacts.find((contact) => contact.kind === kind && contact.id === id);
    if (chosen) return chosen;
    const primaries = contacts.filter((contact) => contact.kind === kind && contact.primary);
    return primaries.length === 1 ? primaries[0] : undefined;
  }

  const email = contactOf("email", profile.emailId);
  const phone = contactOf("phone", profile.phoneId);
  const altPhone = contacts.find((contact) => contact.kind === "phone" && contact.id === profile.altPhoneId);
  addFromProfile("fullName", ownerName);
  if (profile.dateOfBirth && !validateDateOfBirth(profile.dateOfBirth, { today })) addFromProfile("dateOfBirth", profile.dateOfBirth);
  addFromProfile("email", email?.value, email?.id);
  addFromProfile("phone", phone?.value, phone?.id);
  addFromProfile("altPhone", altPhone?.value, altPhone?.id);
  addFromProfile("city", profile.city);
  addFromProfile("country", profile.country);

  const owned = documents
    .map((doc) => ({ doc, match: ownershipOf(ownerName, doc.holder ?? "") }))
    .filter(({ match }) => match !== "other");

  for (const { doc, match } of owned) {
    const expired = isExpired(doc, today);
    if (expired && owned.some((other) => other.doc.type === doc.type && other.match === "owner" && !isExpired(other.doc, today))) continue;

    const confirmed = match === "owner";
    const current = confirmed && !expired;
    const title = doc.title?.trim() || getDocumentType(doc.type).label;
    const source = [title, !confirmed && (doc.holder?.trim() || "no name on document"), expired && "expired"].filter(Boolean).join(", ");
    const numberKey = numberFacts[doc.type];
    const rule = documentNumberRule(doc.type);
    const number = doc.number?.trim() ?? "";

    if (numberKey && number && !rule.validate(number)) {
      add(numberKey, rule.normalize(number), source, current);
      if (confirmed) ownedDocuments.push({ type: doc.type, ref: { collection: "documents", id: doc.id }, title });
    }
    if (doc.type === "passport") {
      if (doc.issuedOn && isIsoDate(doc.issuedOn)) add("passportIssuedOn", doc.issuedOn, source, current);
      if (doc.expiresOn && isIsoDate(doc.expiresOn)) add("passportExpiresOn", doc.expiresOn, source, current);
      add("passportPlaceOfIssue", doc.issuer, source, current);
    }
    if (doc.type === "driving-license" && doc.expiresOn && isIsoDate(doc.expiresOn)) {
      add("drivingLicenceExpiresOn", doc.expiresOn, source, current);
    }
    for (const field of getDocumentType(doc.type).fields) {
      const key = valueFacts[doc.type]?.[field.key];
      const value = doc.values?.[field.key] ?? "";
      if (key && value && !validateDocumentField(field, value, today)) add(key, value, source, confirmed);
    }
    for (const field of doc.customFields ?? []) {
      if (matchFactKey(field.label ?? "") === "address") add("address", field.value, source, false);
    }
  }

  return { ownerName, facts, documents: ownedDocuments };
}

export function factsFor(details: PersonalDetails, ...keys: (PersonalFactKey | null)[]): PersonalFact[] {
  return keys.flatMap((key) => (key ? (details.facts[key] ?? []) : []));
}

export function documentNumberKey(type: DocumentTypeId): PersonalFactKey | null {
  return numberFacts[type] ?? null;
}

export function documentFieldKey(type: DocumentTypeId, field: string): PersonalFactKey | null {
  if (type === "aadhaar" && field === "mobile") return "phone";
  return valueFacts[type]?.[field] ?? null;
}

export function documentPrefill(details: PersonalDetails, type: DocumentTypeId, holder: string): Record<string, PersonalFact> {
  const result: Record<string, PersonalFact> = {};
  if (!isOwnerName(details, holder)) return result;
  for (const field of getDocumentType(type).fields) {
    const key = documentFieldKey(type, field.key);
    if (!key || !prefillKeys.has(key)) continue;
    const options = factsFor(details, key);
    if (options.length === 1 && options[0].confirmed && !validateDocumentField(field, options[0].value)) result[field.key] = options[0];
  }
  return result;
}

export function factText(fact: PersonalFact) {
  return dateKeys.has(fact.key) ? formatDate(fact.value) : fact.value;
}

export function factPreview(fact: PersonalFact) {
  if (visibleKeys.has(fact.key)) return fact.value;
  if (identityKeys.has(fact.key)) return `•••• ${fact.value.replace(/\s/g, "").slice(-4)}`;
  if (fact.key === "phone" || fact.key === "altPhone") return `•••• ${lastFour(fact.value)}`;
  return "";
}

const topicRules: { type: DocumentTypeId; pattern: RegExp }[] = [
  { type: "passport", pattern: /\b(passport|visa application|e-?visa|travel|trip|flights?|airlines?|boarding pass|immigration)\b/i },
  { type: "aadhaar", pattern: /\b(aadhaar|aadhar|uidai|kyc)\b/i },
  { type: "pan", pattern: /\b(pan card|pan number|income ?tax|itr|tax return|tax filing|kyc)\b/i },
  { type: "driving-license", pattern: /\b(driving licen[cs]e|parivahan|sarathi|car rental)\b/i },
  { type: "voter-id", pattern: /\b(voter|epic card)\b/i },
];

function topicText(collection: LinkableCollection, item: LinkableItem) {
  if (collection === "notes") {
    const { title, content, category, tags, siteName } = item as NoteItem;
    return [title, content, category, siteName, ...(tags ?? [])].filter(Boolean).join(" ");
  }
  if (collection === "credentials") {
    const { name, url } = item as Credential;
    return [name, url].filter(Boolean).join(" ");
  }
  if (collection === "documents") {
    const { type, title, customTypeLabel, tags } = item as VaultDocument;
    return type === "custom" ? [title, customTypeLabel, ...(tags ?? [])].filter(Boolean).join(" ") : "";
  }
  return "";
}

export function relevantDocuments(details: PersonalDetails, ref: ItemRef, item: LinkableItem): OwnedDocument[] {
  if (details.documents.length === 0) return [];
  const text = topicText(ref.collection, item);
  const types = new Set(topicRules.filter((rule) => rule.pattern.test(text)).map((rule) => rule.type));
  if (ref.collection === "bankAccounts") types.add("pan").add("aadhaar");
  if (ref.collection === "creditCards") types.add("pan");
  if (ref.collection === "vehicles") types.add("driving-license");
  return details.documents.filter((doc) => types.has(doc.type) && doc.ref.id !== ref.id);
}
