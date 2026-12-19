/*
 * Response team invite helpers. Pure: no network and no database.
 */
export const TEAM_INVITE_STATUSES = ["invited", "confirmed", "removed"] as const;
export type TeamInviteStatus = (typeof TEAM_INVITE_STATUSES)[number];

export type TeamInviteEntry = {
  id: string;
  contactId: string;
  token: string;
  status: TeamInviteStatus;
  respondedAt: string | null;
  createdAt: string;
};

export type TeamInviteRow = {
  id: string;
  contact_id: string;
  token: string;
  status: string;
  responded_at: string | null;
  created_at: string;
};

export type TeamInviteInfo = {
  status: TeamInviteStatus;
  ownerFirstName: string | null;
  contactFirstName: string | null;
  respondedAt: string | null;
};

export function isTeamInviteStatus(value: unknown): value is TeamInviteStatus {
  return (
    typeof value === "string" &&
    (TEAM_INVITE_STATUSES as readonly string[]).includes(value)
  );
}

export function isTeamInviteToken(value: unknown): boolean {
  return typeof value === "string" && /^[0-9a-f]{64}$/i.test(value.trim());
}

export function teamInviteFromRow(row: TeamInviteRow): TeamInviteEntry | null {
  if (!isTeamInviteStatus(row.status) || !isTeamInviteToken(row.token)) return null;
  return {
    id: row.id,
    contactId: row.contact_id,
    token: row.token,
    status: row.status,
    respondedAt: row.responded_at,
    createdAt: row.created_at,
  };
}

export function teamInviteStatusLabel(status: TeamInviteStatus): string {
  if (status === "confirmed") return "Confirmed";
  if (status === "removed") return "Removed";
  return "Invited";
}

export function teamInviteUrl(baseUrl: string, token: string): string {
  const base = baseUrl.trim() || "http://localhost:3000";
  return `${base.replace(/\/+$/, "")}/team/${token.trim().toLowerCase()}`;
}
