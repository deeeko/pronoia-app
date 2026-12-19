/*
 * "Mail my doc" helpers: a plain-text handover summary, basic email validation
 * and a length-safe mailto: link. Pure, so the page and tests agree.
 */
import type { HandoverModel } from "./handover";

export const SUMMARY_FILE_NAME = "pronoia-summary.txt";
export const MAILTO_MAX_LENGTH = 2000;
export const TRUNCATION_NOTE =
  "The full summary is available in the file pronoia-summary.txt. Download it and attach it to this email.";

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function normaliseEmail(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function isValidEmail(value: unknown): boolean {
  const email = normaliseEmail(value);
  return email.length > 0 && email.length <= 254 && EMAIL_RE.test(email);
}

/* The same summary shown on the handover page, as plain text for an email. */
export function handoverToPlainText(model: HandoverModel): string {
  const lines: string[] = [
    model.title,
    "",
    `Name: ${model.identity.name}`,
    `Date of birth: ${model.identity.dateOfBirth}`,
    `Age: ${model.identity.age}`,
    `Sex: ${model.identity.sex}`,
    `Printed: ${model.printedAt}`,
    "",
  ];

  for (const section of model.sections) {
    lines.push(section.title);
    for (const row of section.rows) lines.push(`${row.label}: ${row.value}`);
    lines.push("");
  }

  lines.push(model.disclaimer);
  return lines.join("\n").trim();
}

export type MailtoResult = {
  url: string;
  subject: string;
  body: string;
  truncated: boolean;
};

function mailtoUrl(email: string, subject: string, body: string): string {
  const address = encodeURIComponent(email).replace(/%40/g, "@");
  return `mailto:${address}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function buildMailto(input: {
  to: string;
  ownerName: string;
  summary: string;
  maxLength?: number;
}): MailtoResult | null {
  const email = normaliseEmail(input.to);
  if (!isValidEmail(email)) return null;

  const owner = input.ownerName.trim().replace(/\s+/g, " ").slice(0, 120);
  const subject = owner ? `Pronoia health summary for ${owner}` : "Pronoia health summary";
  const maxLength = Math.max(200, input.maxLength ?? MAILTO_MAX_LENGTH);
  const summary = input.summary;

  const fullUrl = mailtoUrl(email, subject, summary);
  if (fullUrl.length <= maxLength) {
    return { url: fullUrl, subject, body: summary, truncated: false };
  }

  const note = `\n\n${TRUNCATION_NOTE}`;
  let low = 0;
  let high = summary.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    const candidate = `${summary.slice(0, mid).trimEnd()}${note}`;
    if (mailtoUrl(email, subject, candidate).length <= maxLength) low = mid;
    else high = mid - 1;
  }

  let cut = summary.slice(0, low).replace(/\s+\S*$/, "").trimEnd();
  if (!cut) cut = summary.slice(0, low).trimEnd();
  const body = `${cut}${note}`;
  return {
    url: mailtoUrl(email, subject, body),
    subject,
    body,
    truncated: true,
  };
}
