/*
 * Responder code and handover helpers: six digits shown 3+3, a salted hash,
 * 30-minute expiry, five wrong tries, and the built-in one-page handover.
 * Pure apart from Web Crypto, so the tests and screens agree.
 */

export const RESPONDER_CODE_LENGTH = 6;
export const RESPONDER_CODE_TTL_MS = 30 * 60 * 1000;
export const RESPONDER_MAX_ATTEMPTS = 5;

export type ResponderIncident = {
  urgency?: string | null;
  what?: string | null;
  reason?: string | null;
  who?: string | null;
};

export type ResponderIdentity = {
  full_name: string | null;
  date_of_birth: string | null;
  photo_url: string | null;
  sex: string | null;
  country: string | null;
  birth_month: number | null;
  birth_year: number | null;
};

export type ResponderAllergy = {
  substance: string;
  reaction: string | null;
  severity: string | null;
};

export type ResponderMedication = {
  generic_name: string;
  dose: string | null;
  frequency: string | null;
  as_needed: boolean | null;
  rescue?: boolean | null;
  started?: string | null;
  stopped?: string | null;
};

export type ResponderCondition = {
  name: string;
  kind: string | null;
  since: string | null;
  resolved: string | null;
};

export type ResponderDevice = {
  kind: string;
  since: string | null;
};

export type ResponderBody = {
  height_cm: number | null;
  weight_kg: number | null;
  waist_cm: number | null;
  height_unit: string | null;
  weight_unit: string | null;
};

export type ResponderContact = {
  first_name: string;
  phone: string;
  relationship: string | null;
  kind: string | null;
  alert_order: number | null;
};

export type ResponderTimelineEvent = {
  at: string;
  kind: string;
  summary: string | null;
  detail: string | null;
};

export type ResponderRecord = {
  identity: ResponderIdentity;
  blood_group: string | null;
  pregnancy: string | null;
  allergies_status: string | null;
  medications_status: string | null;
  conditions_status: string | null;
  devices_status: string | null;
  allergies: ResponderAllergy[];
  medications: ResponderMedication[];
  conditions: ResponderCondition[];
  devices: ResponderDevice[];
  body: ResponderBody;
  sample: {
    signs_and_symptoms: string | null;
    allergies: ResponderAllergy[];
    medications: ResponderMedication[];
    past_history: ResponderCondition[];
    last_meal: { description: string; at: string } | null;
    events: ResponderTimelineEvent[];
  };
  contacts: ResponderContact[];
  card: { active: boolean; created_at: string | null; revoked_at: string | null };
};

export type ResponderCodeStatus = "active" | "expired" | "locked";

function toHex(bytes: Uint8Array): string {
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function fromHex(hex: string): Uint8Array | null {
  if (!/^[0-9a-f]+$/i.test(hex) || hex.length % 2 !== 0) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function randomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  return bytes;
}

async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", data);
  return toHex(new Uint8Array(digest));
}

function equalStrings(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function normaliseResponderCode(input: string): string {
  return (input ?? "").replace(/\D/g, "").slice(0, RESPONDER_CODE_LENGTH);
}

/* 482913 -> "482 913" */
export function formatResponderCode(input: string): string {
  const code = normaliseResponderCode(input);
  if (code.length <= 3) return code;
  return `${code.slice(0, 3)} ${code.slice(3)}`;
}

export function responderCodeFromBytes(bytes: Uint8Array): string {
  const value =
    ((((bytes[0] ?? 0) * 256 + (bytes[1] ?? 0)) * 256 + (bytes[2] ?? 0)) * 256 +
      (bytes[3] ?? 0)) %
    1_000_000;
  return String(value).padStart(RESPONDER_CODE_LENGTH, "0");
}

export function generateResponderCode(
  bytes: () => Uint8Array = () => randomBytes(4),
): string {
  return responderCodeFromBytes(bytes());
}

/* The same v1$salt$hash format the database function stores. */
export async function hashResponderCode(
  code: string,
  saltHex?: string,
): Promise<{ salt: string; hash: string; stored: string }> {
  const salt = saltHex && fromHex(saltHex) ? saltHex : toHex(randomBytes(16));
  const normalized = normaliseResponderCode(code);
  const hash = await sha256Hex(`v1:${salt}:${normalized}`);
  return { salt, hash, stored: `v1$${salt}$${hash}` };
}

export async function verifyResponderCode(code: string, stored: string): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "v1") return false;
  const [, salt, expected] = parts;
  if (!salt || !expected) return false;
  const hash = await sha256Hex(`v1:${salt}:${normaliseResponderCode(code)}`);
  return equalStrings(hash, expected);
}

export function responderCodeExpiresAt(nowMs = Date.now()): number {
  return nowMs + RESPONDER_CODE_TTL_MS;
}

export function responderCodeStatus(
  input: {
    expiresAt: string | number;
    usedAt?: string | null;
    lockedAt?: string | null;
    failedAttempts?: number;
  },
  nowMs = Date.now(),
): ResponderCodeStatus {
  if (input.lockedAt) return "locked";
  if (input.usedAt) return "expired";
  const expires =
    typeof input.expiresAt === "number"
      ? input.expiresAt
      : new Date(input.expiresAt).getTime();
  if (!Number.isFinite(expires) || nowMs >= expires) return "expired";
  if ((input.failedAttempts ?? 0) >= RESPONDER_MAX_ATTEMPTS) return "locked";
  return "active";
}

export function responderAttemptsLeft(failedAttempts: number): number {
  return Math.max(0, RESPONDER_MAX_ATTEMPTS - Math.max(0, Math.floor(failedAttempts)));
}

export function formatResponderCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil((Number.isFinite(ms) ? ms : 0) / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function isResponderCardToken(value: string | null | undefined): boolean {
  return typeof value === "string" && /^[0-9a-f]{64}$/i.test(value.trim());
}

export function responderUrl(baseUrl: string, token: string): string {
  const base = baseUrl.trim() || "http://localhost:3000";
  const url = new URL("/responder", base.endsWith("/") ? base : `${base}/`);
  if (token.trim()) url.searchParams.set("t", token.trim().toLowerCase());
  return url.toString();
}

/* ---------- built-in handover report (one printable page) ---------- */

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function textOrNotAnswered(value: string | null | undefined): string {
  const text = value?.trim();
  return text ? text : "Not answered";
}

function listText(items: readonly string[], status: string | null | undefined, noneLabel = "None"): string {
  if (status === "none") return noneLabel;
  return items.length ? items.join("; ") : "Not answered";
}

function allergyText(record: ResponderRecord): string {
  return listText(
    record.allergies.map((item) => {
      const severity = item.severity?.trim() || "unknown severity";
      const reaction = item.reaction?.trim() ? `, ${item.reaction.trim()}` : "";
      return `${item.substance} (${severity}${reaction})`;
    }),
    record.allergies_status,
  );
}

function medicationText(record: ResponderRecord): string {
  return listText(
    record.medications.map((item) => {
      const dose = item.dose?.trim() ? ` ${item.dose.trim()}` : "";
      const frequency = item.frequency?.trim() ? `, ${item.frequency.trim()}` : "";
      const asNeeded = item.as_needed ? ", as needed" : "";
      return `${item.generic_name}${dose}${frequency}${asNeeded}`;
    }),
    record.medications_status,
  );
}

function conditionText(record: ResponderRecord): string {
  return listText(
    record.conditions.map((item) => {
      const kind = item.kind && item.kind !== "current" ? ` (${item.kind})` : "";
      const since = item.since ? ` since ${item.since}` : "";
      return `${item.name}${kind}${since}`;
    }),
    record.conditions_status,
  );
}

function deviceText(record: ResponderRecord): string {
  return listText(
    record.devices.map((item) => `${item.kind}${item.since ? ` since ${item.since}` : ""}`),
    record.devices_status,
  );
}

function bodyText(record: ResponderRecord): string {
  const parts: string[] = [];
  if (record.body.height_cm !== null) parts.push(`${record.body.height_cm} cm`);
  if (record.body.weight_kg !== null) parts.push(`${record.body.weight_kg} kg`);
  if (record.body.waist_cm !== null) parts.push(`waist ${record.body.waist_cm} cm`);
  return parts.length ? parts.join(", ") : "Not answered";
}

function contactText(record: ResponderRecord): string {
  if (record.contacts.length === 0) return "Not answered";
  return record.contacts
    .map((contact) => {
      const relation = contact.relationship?.trim() || contact.kind?.trim() || "contact";
      return `${contact.first_name} (${relation}) ${contact.phone}`;
    })
    .join("; ");
}

function incidentText(incident: ResponderIncident | undefined): string {
  const what = incident?.what?.trim();
  return what || "Opened with a code";
}

function urgencyText(incident: ResponderIncident | undefined): string {
  const urgency = incident?.urgency?.trim();
  if (!urgency) return "Not answered";
  const reason = incident?.reason?.trim();
  return reason ? `${urgency} - ${reason}` : urgency;
}

function section(title: string, rows: [string, string][]): string {
  const body = rows
    .map(
      ([label, value]) =>
        `<tr><th>${escapeHtml(label)}</th><td>${escapeHtml(value)}</td></tr>`,
    )
    .join("");
  return `<section><h2>${escapeHtml(title)}</h2><table>${body}</table></section>`;
}

export function buildHandoverHtml(
  record: ResponderRecord,
  format: string,
  generatedAt: Date,
  incident?: ResponderIncident,
): string {
  const formatKey = (format || "generic").trim();
  const upper = formatKey.toUpperCase();
  const name = textOrNotAnswered(record.identity.full_name);
  const when = generatedAt.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  const signs = [
    `Blood group: ${textOrNotAnswered(record.blood_group)}`,
    `Pregnancy: ${textOrNotAnswered(record.pregnancy)}`,
    `Allergies: ${allergyText(record)}`,
    `Signs and symptoms: ${textOrNotAnswered(
      record.sample.signs_and_symptoms || incident?.what || null,
    )}`,
  ].join("; ");
  const treatment = medicationText(record);
  const mechanism = incidentText(incident);
  const injuries = conditionText(record);

  let sections: string;
  if (upper === "ATMIST") {
    sections = [
      section("Age / time", [
        ["Date of birth", textOrNotAnswered(record.identity.date_of_birth)],
        ["Report time", when],
      ]),
      section("Mechanism", [["What happened", mechanism]]),
      section("Injuries", [["Injuries / conditions", injuries]]),
      section("Signs", [["Signs", signs]]),
      section("Treatment", [["Medicines", treatment]]),
    ].join("");
  } else if (upper === "MIST") {
    sections = [
      section("Mechanism", [["What happened", mechanism]]),
      section("Injuries", [["Injuries / conditions", injuries]]),
      section("Signs", [["Signs", signs]]),
      section("Treatment", [["Medicines", treatment]]),
    ].join("");
  } else {
    sections = [
      section("Identity", [
        ["Name", name],
        ["Date of birth", textOrNotAnswered(record.identity.date_of_birth)],
        ["Sex", textOrNotAnswered(record.identity.sex)],
        ["Country", textOrNotAnswered(record.identity.country)],
        ["Emergency card", record.card.active ? "Active" : "Not active"],
      ]),
      section("Incident", [
        ["Urgency", urgencyText(incident)],
        ["What happened", mechanism],
      ]),
      section("Essentials", [
        ["Blood group", textOrNotAnswered(record.blood_group)],
        ["Pregnancy", textOrNotAnswered(record.pregnancy)],
        ["Allergies", allergyText(record)],
        ["Medicines", treatment],
        ["Conditions", injuries],
        ["Devices", deviceText(record)],
        ["Body", bodyText(record)],
      ]),
      section("SAMPLE history", [
        ["Signs and symptoms", textOrNotAnswered(record.sample.signs_and_symptoms || incident?.what || null)],
        ["Allergies", allergyText(record)],
        ["Medicines", treatment],
        ["Past history", injuries],
        [
          "Last meal",
          record.sample.last_meal
            ? `${record.sample.last_meal.description} (${record.sample.last_meal.at})`
            : "Not answered",
        ],
        [
          "Events",
          record.sample.events.length
            ? record.sample.events
                .map((event) => `${event.summary || event.kind} (${event.at})`)
                .join("; ")
            : "Not answered",
        ],
      ]),
      section("Contacts", [["Emergency contacts", contactText(record)]]),
    ].join("");
  }

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Handover report - ${escapeHtml(name)}</title>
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
  <p class="eyebrow">Pronoia handover - ${escapeHtml(formatKey)}</p>
  <h1>${escapeHtml(name)}</h1>
  <p>${escapeHtml(when)}</p>
</header>
${sections}
<footer>Pronoia gives first-aid guidance and estimates, not a diagnosis. The call-taker's instructions come first.</footer>
</main>
</body>
</html>`;
}
