/*
 * Step 8 and the emergency card: one tick per essential (sharing_choices), the
 * short answer shown under each tick, and the lines printed on the card front.
 * Shared by the screen, the print-out and the lock-screen picture, so all three
 * always say the same thing. Only ticked items show; nothing is ticked for you.
 */
import { bloodGroupLabel, type EssentialsInitial } from "./essentials";

export const SHARE_KEYS = [
  "blood_group",
  "allergies",
  "medications",
  "conditions",
  "devices",
  "pregnancy",
] as const;

export type ShareKey = (typeof SHARE_KEYS)[number];
export type SharingChoices = Record<ShareKey, boolean>;

export const SHARE_LABELS: Record<ShareKey, string> = {
  blood_group: "Blood group",
  allergies: "Allergies",
  medications: "Medicines",
  conditions: "Conditions",
  devices: "Implants and devices",
  pregnancy: "Pregnancy",
};

/* The sharing_choices column for each tick. */
export const SHARE_COLUMNS: Record<ShareKey, string> = {
  blood_group: "share_blood_group",
  allergies: "share_allergies",
  medications: "share_medications",
  conditions: "share_conditions",
  devices: "share_devices",
  pregnancy: "share_pregnancy",
};

export const NO_SHARING: SharingChoices = {
  blood_group: false,
  allergies: false,
  medications: false,
  conditions: false,
  devices: false,
  pregnancy: false,
};

export function isShareKey(v: unknown): v is ShareKey {
  return typeof v === "string" && (SHARE_KEYS as readonly string[]).includes(v);
}

/* "Penicillin" reads as "penicillin" inside a sentence; "ACE inhibitor" keeps its capitals. */
function inSentence(name: string): string {
  const t = name.trim();
  if (t.length > 1 && t[1] === t[1].toUpperCase() && t[1] !== t[1].toLowerCase()) return t;
  return t.charAt(0).toLowerCase() + t.slice(1);
}

function listNames(e: EssentialsInitial, key: "allergies" | "medications" | "conditions" | "devices"): string[] {
  if (key === "allergies") return e.items.allergies.map((i) => i.substance);
  if (key === "medications") return e.items.medications.map((i) => i.genericName);
  if (key === "conditions") return e.items.conditions.map((i) => i.name);
  return e.items.devices.map((i) => i.kind);
}

/* Up to three names, stopping before about 40 characters, then "and N more". */
function shortList(names: string[]): string {
  const shown: string[] = [];
  let length = 0;
  for (const n of names) {
    const add = (shown.length ? 2 : 0) + n.length;
    if (shown.length > 0 && (shown.length === 3 || length + add > 40)) break;
    shown.push(n);
    length += add;
  }
  const words = shown.map((n, i) => (i === 0 ? n.charAt(0).toUpperCase() + n.slice(1) : inSentence(n)));
  const rest = names.length - shown.length;
  return rest > 0 ? `${words.join(", ")} and ${rest} more` : words.join(", ");
}

/* The owner's own answer under each tick. `null` means "Not answered" (shown in italics). */
export function tickSummary(e: EssentialsInitial, key: ShareKey): string | null {
  if (key === "blood_group") {
    if (e.bloodGroup === "not_answered") return null;
    return e.bloodGroup === "not_known" ? "I don't know" : bloodGroupLabel(e.bloodGroup);
  }
  if (key === "pregnancy") {
    if (e.pregnancy === "yes") return "Yes";
    if (e.pregnancy === "no") return "No";
    return null;
  }
  const status = e.status[key];
  if (status === "none") return "None";
  if (status === "listed") {
    const names = listNames(e, key);
    return names.length ? shortList(names) : null;
  }
  return null;
}

export type CardFront = {
  /** The blood group in large leaf-green type, when ticked and known. */
  bloodGroup: string | null;
  /** One line per other ticked item, in the order of the ticks. */
  lines: string[];
};

const NONE_LINES: Record<"allergies" | "medications" | "conditions" | "devices", string> = {
  allergies: "No known allergies",
  medications: "Takes no regular medicines",
  conditions: "No known conditions",
  devices: "No implants or devices",
};

const LISTED_LEAD: Record<"allergies" | "medications" | "conditions" | "devices", string> = {
  allergies: "Allergic to",
  medications: "Takes",
  conditions: "Lives with",
  devices: "Has",
};

/*
 * What the card front says. A ticked essential that was skipped says
 * "not answered", never a blank (README, the emergency card).
 */
export function cardFront(e: EssentialsInitial, ticks: SharingChoices): CardFront {
  const lines: string[] = [];
  let bloodGroup: string | null = null;

  for (const key of SHARE_KEYS) {
    if (!ticks[key]) continue;
    if (key === "blood_group") {
      if (e.bloodGroup === "not_answered") lines.push("Blood group not answered");
      else if (e.bloodGroup === "not_known") lines.push("Blood group not known");
      else bloodGroup = bloodGroupLabel(e.bloodGroup);
      continue;
    }
    if (key === "pregnancy") {
      if (e.pregnancy === "yes") lines.push("Pregnant");
      else if (e.pregnancy === "no") lines.push("Not pregnant");
      else lines.push("Pregnancy not answered");
      continue;
    }
    const status = e.status[key];
    const names = listNames(e, key);
    if (status === "none") lines.push(NONE_LINES[key]);
    else if (status === "listed" && names.length) {
      lines.push(`${LISTED_LEAD[key]} ${names.map(inSentence).join(", ")}`);
    } else lines.push(`${SHARE_LABELS[key]} not answered`);
  }
  return { bloodGroup, lines };
}

/* "Dec 2026", from the day the card was made. */
export function printedMonth(iso: string | Date): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  return d.toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });
}

const CARD_FRESHNESS_GRACE_MS = 5000;

/* A card is out of date when the record changed after the card was made. */
export function isCardOutOfDate(
  cardCreatedAt: string | Date,
  lastUpdatedAt: string | Date | null | undefined,
): boolean {
  if (!lastUpdatedAt) return false;
  const created = typeof cardCreatedAt === "string" ? new Date(cardCreatedAt) : cardCreatedAt;
  const updated = typeof lastUpdatedAt === "string" ? new Date(lastUpdatedAt) : lastUpdatedAt;
  if (Number.isNaN(created.getTime()) || Number.isNaN(updated.getTime())) return false;
  return updated.getTime() > created.getTime() + CARD_FRESHNESS_GRACE_MS;
}

/* Where the QR code points: the stranger's page, built in phase C. */
export function cardUrl(siteUrl: string, publicToken: string): string {
  return `${siteUrl.replace(/\/+$/, "")}/c/${publicToken}`;
}

export const CARD_BACK_ROWS: [string, string][] = [
  ["Full record", "With the code"],
  ["Handover report", "Ready to read"],
  ["The code", "Made for this emergency"],
  ["Every view", "Logged, owner told"],
];
