import type { EmergencyContact } from "../lib/contacts";
import type { HandoverModel, HandoverRecord } from "./handover";

/*
 * Doctor link code, expiry and lock helpers, plus the record summary conversion
 * into the shared handover model. Pure: no network and no database.
 */
export const DOCTOR_CODE_LENGTH = 6;
export const DOCTOR_CODE_TTL_MS = 15 * 60 * 1000;
export const DOCTOR_MAX_ATTEMPTS = 5;

export type DoctorLinkStatus = "active" | "expired" | "used" | "locked";

export type DoctorRecord = {
  identity: {
    full_name: string | null;
    date_of_birth: string | null;
    photo_url: string | null;
    sex: string | null;
  };
  blood_group: string | null;
  pregnancy: string | null;
  allergies_status: string | null;
  medications_status: string | null;
  conditions_status: string | null;
  devices_status: string | null;
  allergies: {
    substance: string;
    reaction: string | null;
    severity: string | null;
  }[];
  medications: {
    generic_name: string;
    dose: string | null;
    frequency: string | null;
    as_needed?: boolean | null;
  }[];
  conditions: { name: string }[];
  devices: { kind: string }[];
  body: {
    height_cm: number | null;
    weight_kg: number | null;
    waist_cm: number | null;
  };
  contacts: {
    first_name: string;
    phone: string;
    relationship: string | null;
    kind: string | null;
    alert_order?: number | null;
  }[];
  country: string | null;
  printed_at: string;
};

export function normaliseDoctorCode(input: string): string {
  return (input ?? "").replace(/\D/g, "").slice(0, DOCTOR_CODE_LENGTH);
}

export function formatDoctorCode(input: string): string {
  const code = normaliseDoctorCode(input);
  if (code.length <= 3) return code;
  return `${code.slice(0, 3)} ${code.slice(3)}`;
}

export function doctorCodeExpiresAt(nowMs = Date.now()): number {
  return nowMs + DOCTOR_CODE_TTL_MS;
}

export function doctorCodeStatus(
  input: {
    expiresAt: string | number;
    usedAt?: string | null;
    lockedAt?: string | null;
    revokedAt?: string | null;
    failedAttempts?: number;
  },
  nowMs = Date.now(),
): DoctorLinkStatus {
  if (input.usedAt) return "used";
  if (input.revokedAt) return "expired";
  const expires =
    typeof input.expiresAt === "number"
      ? input.expiresAt
      : new Date(input.expiresAt).getTime();
  if (!Number.isFinite(expires) || nowMs >= expires) return "expired";
  if (input.lockedAt || (input.failedAttempts ?? 0) >= DOCTOR_MAX_ATTEMPTS) return "locked";
  return "active";
}

export function doctorAttemptsLeft(failedAttempts: number): number {
  return Math.max(0, DOCTOR_MAX_ATTEMPTS - Math.max(0, Math.floor(failedAttempts)));
}

export function isDoctorToken(value: string | null | undefined): boolean {
  return typeof value === "string" && /^[0-9a-f]{64}$/i.test(value.trim());
}

export function doctorLinkUrl(baseUrl: string, token: string): string {
  const base = baseUrl.trim() || "http://localhost:3000";
  return `${base.replace(/\/+$/, "")}/doctor/${token.trim().toLowerCase()}`;
}

export function doctorRequestUrl(baseUrl: string, ownerToken?: string | null): string {
  const base = baseUrl.trim() || "http://localhost:3000";
  const url = new URL("/doctor/request", base.endsWith("/") ? base : `${base}/`);
  const token = ownerToken?.trim();
  if (token) url.searchParams.set("owner", token.toLowerCase());
  return url.toString();
}

function numberOrNull(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? number : null;
}

function contactKind(value: string | null | undefined): EmergencyContact["kind"] {
  if (value === "doctor" || value === "hospital" || value === "insurer" || value === "contact") {
    return value;
  }
  return "contact";
}

export function doctorRecordToHandoverInput(
  record: DoctorRecord,
  options: {
    localNumber: string;
    handoverFormat: string;
    printedAt?: Date | string;
    timeZone?: string;
  },
): HandoverRecord {
  return {
    identity: {
      fullName: record.identity.full_name,
      dateOfBirth: record.identity.date_of_birth,
      sex: record.identity.sex,
    },
    bloodGroup: record.blood_group,
    pregnancy: record.pregnancy,
    statuses: {
      allergies: record.allergies_status,
      medications: record.medications_status,
      conditions: record.conditions_status,
      devices: record.devices_status,
    },
    allergies: record.allergies.map((item) => ({
      substance: item.substance,
      reaction: item.reaction,
      severity: item.severity,
    })),
    medications: record.medications.map((item) => ({
      genericName: item.generic_name,
      dose: item.dose,
      frequency: item.frequency,
      asNeeded: item.as_needed === true,
    })),
    conditions: record.conditions.map((item) => ({ name: item.name })),
    devices: record.devices.map((item) => ({ kind: item.kind })),
    body: {
      heightCm: numberOrNull(record.body.height_cm),
      weightKg: numberOrNull(record.body.weight_kg),
      waistCm: numberOrNull(record.body.waist_cm),
    },
    contacts: record.contacts.map((contact, index) => ({
      id: `doctor-contact-${index}`,
      firstName: contact.first_name,
      phone: contact.phone,
      relationship: contact.relationship,
      kind: contactKind(contact.kind),
      alertOrder: contact.alert_order ?? index,
      createdAt: "",
    })),
    homeCountry: record.country ?? "",
    localNumber: options.localNumber,
    handoverFormat: options.handoverFormat,
    printedAt: options.printedAt ?? record.printed_at,
    timeZone: options.timeZone ?? "UTC",
  };
}

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildDoctorHandoverHtml(model: HandoverModel): string {
  const sections = model.sections
    .map((section) => {
      const rows = section.rows
        .map(
          (row) =>
            `<tr><th>${escapeHtml(row.label)}</th><td>${escapeHtml(row.value)}</td></tr>`,
        )
        .join("");
      return `<section><h2>${escapeHtml(section.title)}</h2><table>${rows}</table></section>`;
    })
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(model.title)} - ${escapeHtml(model.identity.name)}</title>
<style>
  @page { size: A4; margin: 12mm; }
  * { box-sizing: border-box; }
  body { margin: 0; background: #F1FAF5; color: #004E64; font: 12px/1.4 Arial, Helvetica, sans-serif; }
  main { max-width: 190mm; margin: 0 auto; padding: 10mm; background: #FBFEFC; }
  header { border-bottom: 2px solid #004E64; padding-bottom: 8px; margin-bottom: 10px; }
  h1 { margin: 0; font-size: 22px; }
  h2 { margin: 10px 0 4px; font-size: 13px; border-bottom: 1px solid #CDE0DF; padding-bottom: 2px; }
  .eyebrow { margin: 0 0 4px; color: #337282; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; }
  table { width: 100%; border-collapse: collapse; }
  th, td { text-align: left; vertical-align: top; padding: 3px 0; border-bottom: 1px solid #CDE0DF; }
  th { width: 34%; color: #337282; font-weight: 700; padding-right: 8px; }
  td { font-weight: 600; }
  footer { margin-top: 12px; padding-top: 8px; border-top: 1px solid #CDE0DF; color: #337282; font-size: 10px; }
  @media print { body { background: #fff; } main { max-width: none; padding: 0; } }
</style>
</head>
<body>
<main>
<header>
  <p class="eyebrow">Pronoia handover - ${escapeHtml(model.format)}</p>
  <h1>${escapeHtml(model.identity.name)}</h1>
  <p>Printed ${escapeHtml(model.printedAt)}</p>
</header>
${sections}
<footer>${escapeHtml(model.disclaimer)}</footer>
</main>
</body>
</html>`;
}
