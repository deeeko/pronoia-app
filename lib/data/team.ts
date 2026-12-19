import type { OpenPublicCard } from "@/lib/card-access";
import { decryptOpenPublicCard } from "@/lib/crypto/records";
import { decryptText } from "@/lib/crypto/server";
import { createClient } from "@/lib/supabase/server";
import {
  isTeamInviteStatus,
  isTeamInviteToken,
  teamInviteFromRow,
  type TeamInviteEntry,
  type TeamInviteInfo,
  type TeamInviteRow,
} from "@/lib/team";

export async function getMyTeamInvites(): Promise<TeamInviteEntry[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("team_invites")
    .select("id, contact_id, token, status, responded_at, created_at")
    .order("created_at", { ascending: false });
  return ((data as TeamInviteRow[] | null) ?? [])
    .map(teamInviteFromRow)
    .filter((invite): invite is TeamInviteEntry => invite !== null);
}

export async function getTeamInvite(token: string): Promise<TeamInviteInfo | null> {
  const clean = typeof token === "string" ? token.trim().toLowerCase() : "";
  if (!isTeamInviteToken(clean)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_team_invite", { p_token: clean });
  if (error || !data || typeof data !== "object") return null;

  const row = data as {
    status?: unknown;
    owner_first_name?: unknown;
    contact_first_name?: unknown;
    responded_at?: unknown;
  };
  if (!isTeamInviteStatus(row.status)) return null;

  const contactFirstName =
    typeof row.contact_first_name === "string" && row.contact_first_name.trim()
      ? decryptText(row.contact_first_name).trim()
      : null;
  return {
    status: row.status,
    ownerFirstName:
      typeof row.owner_first_name === "string" && row.owner_first_name.trim()
        ? row.owner_first_name.trim()
        : null,
    contactFirstName: contactFirstName || null,
    respondedAt: typeof row.responded_at === "string" ? row.responded_at : null,
  };
}

export async function getTeamCard(token: string): Promise<OpenPublicCard | null> {
  const clean = typeof token === "string" ? token.trim().toLowerCase() : "";
  if (!isTeamInviteToken(clean)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_team_card", { p_team_token: clean });
  if (error || !data || typeof data !== "object") return null;
  return decryptOpenPublicCard(data as OpenPublicCard);
}
