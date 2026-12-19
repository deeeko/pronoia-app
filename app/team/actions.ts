"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isTeamInviteToken, type TeamInviteStatus } from "@/lib/team";

export type RespondToTeamInviteResult =
  | { ok: true; status: TeamInviteStatus }
  | { ok: false; error: string };

const INVITE_ERROR = "The invite couldn't be updated. Check your connection and try again.";

export async function respondToTeamInvite(
  token: string,
  response: "confirmed" | "removed",
): Promise<RespondToTeamInviteResult> {
  const clean = typeof token === "string" ? token.trim().toLowerCase() : "";
  if (!isTeamInviteToken(clean) || (response !== "confirmed" && response !== "removed")) {
    return { ok: false, error: INVITE_ERROR };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("respond_to_team_invite", {
    p_token: clean,
    p_response: response,
  });
  if (error || !data || typeof data !== "object") {
    return { ok: false, error: INVITE_ERROR };
  }

  const row = data as { status?: unknown };
  if (row.status === "confirmed" || row.status === "removed") {
    revalidatePath(`/team/${clean}`);
    return { ok: true, status: row.status };
  }
  if (row.status === "rate_limited") {
    return { ok: false, error: "Too many changes. Try again later." };
  }
  if (row.status === "invalid") {
    return { ok: false, error: "This invite link is not active." };
  }
  return { ok: false, error: INVITE_ERROR };
}
