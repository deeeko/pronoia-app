import { CALLING_CODES, callingCodeForCountry } from "./regions";

/*
 * Emergency contacts and their alert order. Pure helpers shared by the
 * Emergency settings screen, the privacy screen and the tests.
 */
export const CONTACT_KINDS = ["contact", "doctor", "hospital", "insurer"] as const;
export type ContactKind = (typeof CONTACT_KINDS)[number];

export type EmergencyContact = {
  id: string;
  firstName: string;
  phone: string;
  relationship: string | null;
  kind: ContactKind;
  alertOrder: number;
  createdAt: string;
};

export const CONTACT_KIND_LABELS: Record<ContactKind, string> = {
  contact: "Contact",
  doctor: "Doctor",
  hospital: "Preferred hospital",
  insurer: "Insurer or ambulance",
};

export const CONTACT_KIND_OPTIONS: readonly { value: ContactKind; label: string }[] = [
  { value: "contact", label: "Contact" },
  { value: "doctor", label: "Doctor" },
  { value: "hospital", label: "Preferred hospital" },
  { value: "insurer", label: "Insurer or ambulance" },
];

export function isContactKind(value: unknown): value is ContactKind {
  return typeof value === "string" && (CONTACT_KINDS as readonly string[]).includes(value);
}

type OrderedContact = { id: string; alertOrder: number; createdAt: string };

/* Alert order, then the order they were added. */
export function orderContacts<T extends OrderedContact>(contacts: readonly T[]): T[] {
  return [...contacts].sort(
    (a, b) =>
      a.alertOrder - b.alertOrder ||
      a.createdAt.localeCompare(b.createdAt) ||
      a.id.localeCompare(b.id),
  );
}

/* Move one contact up or down, then renumber the whole list from 0. */
export function reorderContacts<T extends OrderedContact>(
  contacts: readonly T[],
  id: string,
  direction: "up" | "down",
): T[] {
  const ordered = orderContacts(contacts).map((contact, index) => ({
    ...contact,
    alertOrder: index,
  }));
  const index = ordered.findIndex((contact) => contact.id === id);
  if (index < 0) return ordered;
  const swapWith = direction === "up" ? index - 1 : index + 1;
  if (swapWith < 0 || swapWith >= ordered.length) return ordered;
  const current = ordered[index];
  ordered[index] = ordered[swapWith];
  ordered[swapWith] = current;
  return ordered.map((contact, position) => ({ ...contact, alertOrder: position }));
}

export function nextAlertOrder(contacts: readonly { alertOrder: number }[]): number {
  return contacts.reduce((highest, contact) => Math.max(highest, contact.alertOrder), -1) + 1;
}

export const DEFAULT_CALLING_CODE = "+234";
const E164_RE = /^\+[1-9]\d{6,14}$/;

function callingCodeDigits(value: string): string {
  return value.replace(/\D/g, "");
}

function resolveCallingCode(countryCode: string): string | null {
  const raw = (countryCode ?? "").trim();
  if (!raw) return null;
  if (raw.startsWith("+")) {
    const digits = callingCodeDigits(raw);
    return digits ? `+${digits}` : null;
  }
  return callingCodeForCountry(raw);
}

function callingCodePrefix(digits: string): string | null {
  const codes = CALLING_CODES.map((item) => ({
    callingCode: item.callingCode,
    digits: callingCodeDigits(item.callingCode),
  })).sort((a, b) => b.digits.length - a.digits.length);
  return codes.find((item) => digits.startsWith(item.digits))?.callingCode ?? null;
}

export function toE164(countryCode: string, localNumber: string): string {
  const raw = (localNumber ?? "").trim();
  if (!raw) return "";
  if (raw.startsWith("+")) {
    const digits = callingCodeDigits(raw);
    return digits ? `+${digits}` : "";
  }
  const calling = resolveCallingCode(countryCode);
  if (!calling) return "";
  const local = callingCodeDigits(raw).replace(/^0+/, "");
  if (!local) return "";
  return `${calling}${local}`;
}

function groupPhoneDigits(digits: string): string[] {
  const groups: string[] = [];
  let index = 0;
  while (digits.length - index > 4) {
    groups.push(digits.slice(index, index + 3));
    index += 3;
  }
  if (index < digits.length) groups.push(digits.slice(index));
  return groups;
}

export function formatPhone(e164: string): string {
  const raw = (e164 ?? "").trim();
  if (!raw) return "";
  if (!raw.startsWith("+")) return raw;
  const digits = callingCodeDigits(raw);
  if (!digits) return "";
  const calling = callingCodePrefix(digits);
  if (!calling) return `+${digits}`;
  const rest = digits.slice(callingCodeDigits(calling).length);
  if (!rest) return calling;
  return `${calling} ${groupPhoneDigits(rest).join(" ")}`;
}

export function isValidPhone(e164: string): boolean {
  return typeof e164 === "string" && E164_RE.test(e164.trim());
}

export function splitPhone(
  phone: string,
  fallbackCountryCode: string,
): { callingCode: string; localNumber: string } {
  const raw = (phone ?? "").trim();
  const fallback = callingCodeForCountry(fallbackCountryCode) ?? DEFAULT_CALLING_CODE;
  if (!raw) return { callingCode: fallback, localNumber: "" };
  if (raw.startsWith("+")) {
    const digits = callingCodeDigits(raw);
    const calling = callingCodePrefix(digits);
    if (calling) {
      return {
        callingCode: calling,
        localNumber: digits.slice(callingCodeDigits(calling).length),
      };
    }
    return { callingCode: fallback, localNumber: digits };
  }
  return { callingCode: fallback, localNumber: raw };
}

export type ContactInsertPayload = {
  owner_id: string;
  first_name: string;
  phone: string;
  relationship: string | null;
  kind: ContactKind;
  alert_order: number;
};

export function buildContactInsertPayload(
  ownerId: string,
  input: {
    firstName: string;
    phone: string;
    relationship?: string | null;
    kind: ContactKind;
    alertOrder: number;
  },
): ContactInsertPayload {
  return {
    owner_id: ownerId,
    first_name: input.firstName,
    phone: input.phone,
    relationship:
      typeof input.relationship === "string" && input.relationship.trim()
        ? input.relationship.trim()
        : null,
    kind: input.kind,
    alert_order: input.alertOrder,
  };
}
