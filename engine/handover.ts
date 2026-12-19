import {
  CONTACT_KIND_LABELS,
  formatPhone,
  type EmergencyContact,
} from "../lib/contacts";
import { bloodGroupLabel } from "../lib/essentials";

/*
 * One-page handover model. Pure and deterministic: every skipped essential
 * prints "Not answered", never a blank, and the printed date and age come from
 * the supplied printedAt value.
 */

export const HANDOVER_NOT_ANSWERED = "Not answered";

export type HandoverRecord = {
  identity: {
    fullName: string | null;
    dateOfBirth: string | null;
    sex: string | null;
  };
  bloodGroup: string | null;
  pregnancy: string | null;
  statuses: {
    allergies: string | null;
    medications: string | null;
    conditions: string | null;
    devices: string | null;
  };
  allergies: readonly {
    substance: string;
    reaction: string | null;
    severity: string | null;
  }[];
  medications: readonly {
    genericName: string;
    dose: string | null;
    frequency: string | null;
    asNeeded?: boolean;
  }[];
  conditions: readonly { name: string }[];
  devices: readonly { kind: string }[];
  body: {
    heightCm: number | null;
    weightKg: number | null;
    waistCm: number | null;
  };
  contacts: readonly EmergencyContact[];
  homeCountry: string;
  localNumber: string;
  handoverFormat: string;
  printedAt: Date | string;
  timeZone?: string;
};

export type HandoverRow = {
  label: string;
  value: string;
};

export type HandoverSection = {
  key: string;
  title: string;
  rows: HandoverRow[];
};

export type HandoverModel = {
  title: string;
  format: string;
  printedAt: string;
  localNumber: string;
  disclaimer: string;
  identity: {
    name: string;
    dateOfBirth: string;
    age: string;
    sex: string;
  };
  bloodGroup: string;
  pregnancy: string;
  allergies: string[];
  medicines: string[];
  conditions: string[];
  devices: string[];
  body: {
    height: string;
    weight: string;
    waist: string;
  };
  contacts: string[];
  sections: HandoverSection[];
};

function clean(value: string | null | undefined): string {
  const text = value?.trim();
  return text ? text : HANDOVER_NOT_ANSWERED;
}

function asDate(value: Date | string): Date | null {
  const date = typeof value === "string" ? new Date(value) : value;
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDateOnly(value: string | null | undefined): string {
  if (!value) return HANDOVER_NOT_ANSWERED;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return HANDOVER_NOT_ANSWERED;
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatHandoverPrintedAt(
  printedAt: Date | string,
  timeZone = "UTC",
): string {
  const date = asDate(printedAt);
  if (!date) return HANDOVER_NOT_ANSWERED;
  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
    timeZoneName: "short",
  });
}

export function ageAt(
  dateOfBirth: string | null | undefined,
  printedAt: Date | string,
): string {
  if (!dateOfBirth) return HANDOVER_NOT_ANSWERED;
  const dob = new Date(dateOfBirth);
  const printed = asDate(printedAt);
  if (Number.isNaN(dob.getTime()) || !printed) return HANDOVER_NOT_ANSWERED;
  let age = printed.getUTCFullYear() - dob.getUTCFullYear();
  const monthDiff = printed.getUTCMonth() - dob.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && printed.getUTCDate() < dob.getUTCDate())) {
    age -= 1;
  }
  return age >= 0 ? String(age) : HANDOVER_NOT_ANSWERED;
}

function sexText(value: string | null | undefined): string {
  if (!value || value === "not_answered") return HANDOVER_NOT_ANSWERED;
  if (value === "female") return "Female";
  if (value === "male") return "Male";
  if (value === "intersex") return "Intersex";
  if (value === "prefer_not_to_say") return "Prefer not to say";
  return value;
}

function bloodGroupText(value: string | null | undefined): string {
  if (!value || value === "not_answered") return HANDOVER_NOT_ANSWERED;
  if (value === "not_known") return "Not known";
  return bloodGroupLabel(value);
}

function pregnancyText(value: string | null | undefined): string {
  if (value === "yes") return "Yes";
  if (value === "no") return "No";
  return HANDOVER_NOT_ANSWERED;
}

function measurement(value: number | null | undefined, unit: string): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return HANDOVER_NOT_ANSWERED;
  }
  const rounded = Math.round(value * 10) / 10;
  return `${rounded} ${unit}`;
}

function statusList<T>(
  status: string | null | undefined,
  items: readonly T[],
  format: (item: T) => string,
): string[] {
  if (status === "none") return ["None"];
  if (items.length === 0) return [HANDOVER_NOT_ANSWERED];
  const lines = items.map(format).map((line) => line.trim());
  return lines.some((line) => line.length > 0) ? lines : [HANDOVER_NOT_ANSWERED];
}

function section(key: string, title: string, rows: HandoverRow[]): HandoverSection {
  return { key, title, rows };
}

export function buildHandover(input: HandoverRecord): HandoverModel {
  const printedAt = formatHandoverPrintedAt(input.printedAt, input.timeZone ?? "UTC");
  const name = clean(input.identity.fullName);
  const dateOfBirth = formatDateOnly(input.identity.dateOfBirth);
  const age = ageAt(input.identity.dateOfBirth, input.printedAt);
  const sex = sexText(input.identity.sex);
  const bloodGroup = bloodGroupText(input.bloodGroup);
  const pregnancy = pregnancyText(input.pregnancy);

  const allergies = statusList(input.statuses.allergies, input.allergies, (item) => {
    const severity = clean(item.severity);
    const reaction = clean(item.reaction);
    return `${clean(item.substance)} (severity: ${severity}, reaction: ${reaction})`;
  });
  const medicines = statusList(
    input.statuses.medications,
    input.medications,
    (item) => {
      const dose = clean(item.dose);
      const frequency = clean(item.frequency);
      return `${clean(item.genericName)} (dose: ${dose}, frequency: ${frequency}${
        item.asNeeded ? ", as needed" : ""
      })`;
    },
  );
  const conditions = statusList(input.statuses.conditions, input.conditions, (item) =>
    clean(item.name),
  );
  const devices = statusList(input.statuses.devices, input.devices, (item) => clean(item.kind));
  const body = {
    height: measurement(input.body.heightCm, "cm"),
    weight: measurement(input.body.weightKg, "kg"),
    waist: measurement(input.body.waistCm, "cm"),
  };
  const contacts =
    input.contacts.length === 0
      ? [HANDOVER_NOT_ANSWERED]
      : input.contacts.map((contact) => {
          const relation =
            contact.relationship?.trim() ||
            CONTACT_KIND_LABELS[contact.kind] ||
            "Contact";
          const phone = formatPhone(contact.phone) || contact.phone;
          return `${clean(contact.firstName)} (${relation}) - ${clean(phone)}`;
        });

  const formatKey = (input.handoverFormat || "generic").trim();
  const upper = formatKey.toUpperCase();
  const isAtmist = upper === "ATMIST";
  const isMist = upper === "MIST";
  const title = isAtmist ? "ATMIST handover" : isMist ? "MIST handover" : "Handover report";
  const localNumber = input.localNumber.trim() || HANDOVER_NOT_ANSWERED;
  const disclaimer = `Not a diagnosis. In an emergency call ${localNumber}.`;

  const allergyText = allergies.join("; ");
  const medicineText = medicines.join("; ");
  const conditionText = conditions.join("; ");
  const deviceText = devices.join("; ");
  const contactText = contacts.join("; ");

  let sections: HandoverSection[];
  if (isAtmist) {
    sections = [
      section("age_time", "Age / time", [
        { label: "Date of birth", value: dateOfBirth },
        { label: "Age", value: age },
        { label: "Printed", value: printedAt },
      ]),
      section("mechanism", "Mechanism", [
        { label: "What happened", value: HANDOVER_NOT_ANSWERED },
      ]),
      section("injuries", "Injuries", [
        { label: "Conditions", value: conditionText },
        { label: "Devices", value: deviceText },
      ]),
      section("signs", "Signs", [
        { label: "Blood group", value: bloodGroup },
        { label: "Pregnancy", value: pregnancy },
        { label: "Allergies", value: allergyText },
        { label: "Height", value: body.height },
        { label: "Weight", value: body.weight },
        { label: "Waist", value: body.waist },
      ]),
      section("treatment", "Treatment", [{ label: "Medicines", value: medicineText }]),
      section("contacts", "Emergency contacts", [{ label: "Contacts", value: contactText }]),
    ];
  } else if (isMist) {
    sections = [
      section("mechanism", "Mechanism", [
        { label: "What happened", value: HANDOVER_NOT_ANSWERED },
      ]),
      section("injuries", "Injuries", [
        { label: "Conditions", value: conditionText },
        { label: "Devices", value: deviceText },
      ]),
      section("signs", "Signs", [
        { label: "Blood group", value: bloodGroup },
        { label: "Pregnancy", value: pregnancy },
        { label: "Allergies", value: allergyText },
        { label: "Height", value: body.height },
        { label: "Weight", value: body.weight },
        { label: "Waist", value: body.waist },
      ]),
      section("treatment", "Treatment", [{ label: "Medicines", value: medicineText }]),
      section("contacts", "Emergency contacts", [{ label: "Contacts", value: contactText }]),
    ];
  } else {
    sections = [
      section("identity", "Identity", [
        { label: "Name", value: name },
        { label: "Date of birth", value: dateOfBirth },
        { label: "Age", value: age },
        { label: "Sex", value: sex },
      ]),
      section("essentials", "Essentials", [
        { label: "Blood group", value: bloodGroup },
        { label: "Pregnancy", value: pregnancy },
      ]),
      section("allergies", "Allergies", [{ label: "Allergies", value: allergyText }]),
      section("medicines", "Medicines", [{ label: "Medicines", value: medicineText }]),
      section("conditions", "Conditions", [{ label: "Conditions", value: conditionText }]),
      section("devices", "Devices", [{ label: "Devices", value: deviceText }]),
      section("body", "Body measurements", [
        { label: "Height", value: body.height },
        { label: "Weight", value: body.weight },
        { label: "Waist", value: body.waist },
      ]),
      section("contacts", "Emergency contacts", [{ label: "Contacts", value: contactText }]),
    ];
  }

  return {
    title,
    format: formatKey,
    printedAt,
    localNumber,
    disclaimer,
    identity: { name, dateOfBirth, age, sex },
    bloodGroup,
    pregnancy,
    allergies,
    medicines,
    conditions,
    devices,
    body,
    contacts,
    sections,
  };
}
