/*
 * The Download everything file. Pure shape, so the export action and the tests
 * agree on what is included.
 */
export const EXPORT_VERSION = 1;

/* Emergency cards go out without their public token. */
export const EXPORT_CARD_COLUMNS = "id, created_at, revoked_at";

export type ExportData = {
  identity: { full_name: string | null; email: string | null } | null;
  profile: unknown;
  body_metrics: unknown;
  essentials: {
    allergies: unknown[];
    medications: unknown[];
    conditions: unknown[];
    devices: unknown[];
  };
  sharing_choices: unknown;
  person_settings: unknown;
  activity_log: unknown[];
  meal_log: unknown[];
  emergency_cards: unknown[];
  timeline_events: unknown[];
  consents: unknown[];
  emergency_contacts: unknown[];
};

export function buildExportDocument(data: ExportData, exportedAt: string) {
  return {
    version: EXPORT_VERSION,
    app: "Pronoia",
    exported_at: exportedAt,
    identity: data.identity,
    profile: data.profile,
    body_metrics: data.body_metrics,
    essentials: data.essentials,
    sharing_choices: data.sharing_choices,
    person_settings: data.person_settings,
    activity_log: data.activity_log,
    meal_log: data.meal_log,
    emergency_cards: data.emergency_cards,
    timeline_events: data.timeline_events,
    consents: data.consents,
    emergency_contacts: data.emergency_contacts,
  };
}
