"use server";

import { revalidatePath } from "next/cache";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { SUPABASE_ENV, supabaseUrl } from "@/lib/supabase/config";
import { isCardVisibility } from "@/lib/card-access";
import { decryptText } from "@/lib/crypto/server";
import { EXPORT_CARD_COLUMNS, buildExportDocument } from "@/lib/export";
import { SHARE_COLUMNS, SHARE_LABELS, isShareKey } from "@/lib/card";
import { recordSecurityEvent } from "@/lib/data/security";
import {
  deleteAccountRequestedEvent,
  downloadEverythingEvent,
  sharingChangedEvent,
} from "@/lib/security";
import { teamInviteFromRow, type TeamInviteEntry, type TeamInviteRow } from "@/lib/team";

const SIGNED_OUT_ERROR = "You're signed out. Sign in again to continue.";
const EXPORT_ERROR = "Your file wasn't made. Check your connection and try again.";
const DELETE_ERROR = "Your account wasn't deleted. Check your connection and try again.";
const TWO_STEP_ERROR = "Turn on two-step verification first.";
const TWO_STEP_SIGN_IN_ERROR = "Finish two-step sign-in first.";
const SHARING_ERROR = "Your sharing choice wasn't saved. Check your connection and try again.";
const VISIBILITY_ERROR = "Your card visibility wasn't saved. Check your connection and try again.";
const INVITE_ERROR = "The invite link wasn't made. Check your connection and try again.";
const DOCTOR_LINK_ERROR = "The doctor link wasn't made. Check your connection and try again.";
const DOCTOR_CANCEL_ERROR = "That doctor link wasn't cancelled. Check your connection and try again.";
const CONTACT_ERROR = "Choose one of your contacts.";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function revalidatePrivacy() {
  revalidatePath("/app/settings/privacy");
  revalidatePath("/app/settings/security/activity");
  revalidatePath("/app/card");
  revalidatePath("/app");
}

async function owner() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("person_id").maybeSingle();
  if (!profile?.person_id) return null;
  return { supabase, userId: user.id, personId: profile.person_id as string };
}

async function twoStepGate(
  me: NonNullable<Awaited<ReturnType<typeof owner>>>,
): Promise<string | null> {
  try {
    const { data: factors } = await me.supabase.auth.mfa.listFactors();
    const enabled = factors?.totp?.some((factor) => factor.status === "verified") ?? false;
    if (!enabled) return TWO_STEP_ERROR;
    const { data: aal } = await me.supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal?.currentLevel !== "aal2") return TWO_STEP_SIGN_IN_ERROR;
    return null;
  } catch {
    return TWO_STEP_ERROR;
  }
}

export async function savePrivacySharing(
  key: string,
  on: boolean,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isShareKey(key) || typeof on !== "boolean") return { ok: false, error: SHARING_ERROR };
  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_ERROR };
  const gate = await twoStepGate(me);
  if (gate) return { ok: false, error: gate };

  const { error } = await me.supabase
    .from("sharing_choices")
    .upsert({ person_id: me.personId, [SHARE_COLUMNS[key]]: on }, { onConflict: "person_id" });
  if (error) return { ok: false, error: SHARING_ERROR };
  const logged = await recordSecurityEvent(
    me.supabase,
    me.personId,
    sharingChangedEvent(SHARE_LABELS[key], on),
  );
  if (!logged) return { ok: false, error: SHARING_ERROR };
  revalidatePrivacy();
  return { ok: true };
}

export async function savePrivacyCardVisibility(
  value: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isCardVisibility(value)) return { ok: false, error: VISIBILITY_ERROR };
  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_ERROR };
  const gate = await twoStepGate(me);
  if (gate) return { ok: false, error: gate };

  const { data: current } = await me.supabase
    .from("person_settings")
    .select("card_visibility")
    .maybeSingle();
  const currentValue = isCardVisibility(current?.card_visibility)
    ? current.card_visibility
    : "protected";
  if (currentValue === value) return { ok: true };

  const { error } = await me.supabase
    .from("person_settings")
    .upsert({ person_id: me.personId, card_visibility: value }, { onConflict: "person_id" });
  if (error) return { ok: false, error: VISIBILITY_ERROR };

  const { error: eventError } = await me.supabase.from("security_events").insert({
    owner_id: me.personId,
    kind: "security_change",
    detail: "Card visibility changed",
  });
  if (eventError) return { ok: false, error: VISIBILITY_ERROR };

  revalidatePrivacy();
  return { ok: true };
}

export async function createTeamInvite(
  contactId: string,
): Promise<{ ok: true; invite: TeamInviteEntry } | { ok: false; error: string }> {
  if (typeof contactId !== "string" || !UUID_RE.test(contactId)) {
    return { ok: false, error: CONTACT_ERROR };
  }
  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_ERROR };
  const gate = await twoStepGate(me);
  if (gate) return { ok: false, error: gate };

  const { data: contact } = await me.supabase
    .from("emergency_contacts")
    .select("id")
    .eq("id", contactId)
    .maybeSingle();
  if (!contact) return { ok: false, error: CONTACT_ERROR };

  const { data: existing } = await me.supabase
    .from("team_invites")
    .select("id, contact_id, token, status, responded_at, created_at")
    .eq("contact_id", contactId)
    .in("status", ["invited", "confirmed"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const existingInvite = existing
    ? teamInviteFromRow(existing as TeamInviteRow)
    : null;
  if (existingInvite) return { ok: true, invite: existingInvite };

  const { data: inserted, error } = await me.supabase
    .from("team_invites")
    .insert({ owner_id: me.personId, contact_id: contactId })
    .select("id, contact_id, token, status, responded_at, created_at")
    .single();
  if (error || !inserted) return { ok: false, error: INVITE_ERROR };

  const invite = teamInviteFromRow(inserted as TeamInviteRow);
  if (!invite) return { ok: false, error: INVITE_ERROR };

  revalidatePrivacy();
  return { ok: true, invite };
}

export type CreatedDoctorLink = {
  id: string;
  token: string;
  label: string | null;
  code: string;
  expiresAt: string;
};

export type CreateDoctorLinkResult =
  | { ok: true; link: CreatedDoctorLink }
  | { ok: false; error: string };

export async function createDoctorLink(label: string): Promise<CreateDoctorLinkResult> {
  const cleanLabel = typeof label === "string" ? label.trim().slice(0, 120) : "";
  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_ERROR };
  const gate = await twoStepGate(me);
  if (gate) return { ok: false, error: gate };

  const { data, error } = await me.supabase.rpc("create_doctor_link", {
    p_label: cleanLabel || null,
  });
  if (error || !data || typeof data !== "object") {
    return { ok: false, error: DOCTOR_LINK_ERROR };
  }

  const row = data as {
    id?: unknown;
    token?: unknown;
    code?: unknown;
    expires_at?: unknown;
    label?: unknown;
  };
  if (
    typeof row.id !== "string" ||
    typeof row.token !== "string" ||
    !/^[0-9a-f]{64}$/i.test(row.token) ||
    typeof row.code !== "string" ||
    !/^\d{6}$/.test(row.code) ||
    typeof row.expires_at !== "string"
  ) {
    return { ok: false, error: DOCTOR_LINK_ERROR };
  }

  revalidatePrivacy();
  return {
    ok: true,
    link: {
      id: row.id,
      token: row.token,
      label: typeof row.label === "string" && row.label.trim() ? row.label.trim() : null,
      code: row.code,
      expiresAt: row.expires_at,
    },
  };
}

export async function revokeDoctorLink(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (typeof id !== "string" || !UUID_RE.test(id)) {
    return { ok: false, error: DOCTOR_CANCEL_ERROR };
  }
  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_ERROR };
  const gate = await twoStepGate(me);
  if (gate) return { ok: false, error: gate };

  const { data, error } = await me.supabase
    .from("doctor_links")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error || !data) return { ok: false, error: DOCTOR_CANCEL_ERROR };

  revalidatePrivacy();
  return { ok: true };
}

export async function withdrawConsent(): Promise<
  { ok: true } | { ok: false; error: string }
> {
  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_ERROR };

  const { error } = await me.supabase
    .from("consents")
    .update({ withdrawn_at: new Date().toISOString() })
    .eq("owner_id", me.personId)
    .is("withdrawn_at", null);
  if (error) {
    return {
      ok: false,
      error: "Your consent wasn't withdrawn. Check your connection and try again.",
    };
  }

  revalidatePath("/app/timeline");
  try {
    await me.supabase.auth.signOut();
  } catch {
    // The session is cleared when the browser goes to sign in.
  }
  return { ok: true };
}

export type ExportResult =
  | { ok: true; filename: string; json: string }
  | { ok: false; error: string };

export async function downloadEverything(): Promise<ExportResult> {
  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_ERROR };
  const gate = await twoStepGate(me);
  if (gate) return { ok: false, error: gate };

  const [
    identity,
    profile,
    body,
    allergies,
    medications,
    conditions,
    devices,
    sharing,
    settings,
    activity,
    meals,
    cards,
    timeline,
    consents,
    contacts,
  ] = await Promise.all([
    me.supabase.from("identities").select("full_name, email").maybeSingle(),
    me.supabase.from("profiles").select("*").maybeSingle(),
    me.supabase.from("body_metrics").select("*").maybeSingle(),
    me.supabase.from("allergies").select("*").order("created_at", { ascending: true }),
    me.supabase.from("medications").select("*").order("created_at", { ascending: true }),
    me.supabase.from("conditions").select("*").order("created_at", { ascending: true }),
    me.supabase.from("devices").select("*").order("created_at", { ascending: true }),
    me.supabase.from("sharing_choices").select("*").maybeSingle(),
    me.supabase.from("person_settings").select("*").maybeSingle(),
    me.supabase.from("activity_log").select("*").order("created_at", { ascending: false }),
    me.supabase.from("meal_log").select("*").order("created_at", { ascending: false }),
    me.supabase
      .from("emergency_cards")
      .select(EXPORT_CARD_COLUMNS)
      .order("created_at", { ascending: false }),
    me.supabase.from("timeline_events").select("*").order("at", { ascending: false }),
    me.supabase.from("consents").select("*").order("agreed_at", { ascending: false }),
    me.supabase.from("emergency_contacts").select("*").order("alert_order", { ascending: true }),
  ] as const);

  const results = [
    identity,
    profile,
    body,
    allergies,
    medications,
    conditions,
    devices,
    sharing,
    settings,
    activity,
    meals,
    cards,
    timeline,
    consents,
    contacts,
  ];
  if (results.some((result) => result.error)) {
    return { ok: false, error: EXPORT_ERROR };
  }

  const decryptRows = (rows: unknown, fields: readonly string[]) => {
    if (!Array.isArray(rows)) return [];
    return rows.map((row) => {
      if (!row || typeof row !== "object") return row;
      const next = { ...(row as Record<string, unknown>) };
      for (const field of fields) {
        if (typeof next[field] === "string") next[field] = decryptText(next[field] as string);
      }
      return next;
    });
  };

  const doc = buildExportDocument(
    {
      identity: identity.data
        ? {
            full_name: (identity.data.full_name as string | null) ?? null,
            email: (identity.data.email as string | null) ?? null,
          }
        : null,
      profile: profile.data ?? null,
      body_metrics: body.data ?? null,
      essentials: {
        allergies: decryptRows(allergies.data, ["substance", "reaction"]),
        medications: decryptRows(medications.data, ["generic_name", "dose", "frequency"]),
        conditions: decryptRows(conditions.data, ["name"]),
        devices: decryptRows(devices.data, ["kind"]),
      },
      sharing_choices: sharing.data ?? null,
      person_settings: settings.data ?? null,
      activity_log: activity.data ?? [],
      meal_log: meals.data ?? [],
      emergency_cards: cards.data ?? [],
      timeline_events: timeline.data ?? [],
      consents: consents.data ?? [],
      emergency_contacts: decryptRows(contacts.data, ["first_name", "phone", "relationship"]),
    },
    new Date().toISOString(),
  );

  const logged = await recordSecurityEvent(
    me.supabase,
    me.personId,
    downloadEverythingEvent(),
  );
  if (!logged) return { ok: false, error: EXPORT_ERROR };

  return {
    ok: true,
    filename: "pronoia-export.json",
    json: JSON.stringify(doc, null, 2),
  };
}

export type DeleteAccountResult =
  | { ok: true; path: "auth_deleted" | "data_only"; message: string }
  | { ok: false; error: string };

export async function deleteMyAccount(): Promise<DeleteAccountResult> {
  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_ERROR };
  const gate = await twoStepGate(me);
  if (gate) return { ok: false, error: gate };

  const logged = await recordSecurityEvent(
    me.supabase,
    me.personId,
    deleteAccountRequestedEvent(),
  );
  if (!logged) return { ok: false, error: DELETE_ERROR };

  const { data: deleted, error: deleteError } = await me.supabase
    .from("profiles")
    .delete()
    .eq("person_id", me.personId)
    .select("person_id")
    .maybeSingle();
  if (deleteError || !deleted) return { ok: false, error: DELETE_ERROR };

  const serviceKey = process.env[SUPABASE_ENV.serviceRoleKey];
  let path: "auth_deleted" | "data_only" = "data_only";
  let message =
    "Your health data was deleted and you are signed out. The sign-in itself is still with your sign-in provider: remove it there, or it will be removed when the server key is set.";

  if (serviceKey) {
    try {
      const admin = createSupabaseClient(supabaseUrl(), serviceKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      const { error: authError } = await admin.auth.admin.deleteUser(me.userId);
      if (!authError) {
        path = "auth_deleted";
        message = "Your account, health data and sign-in were deleted. You are signed out.";
      } else {
        message =
          "Your health data was deleted and you are signed out. The sign-in itself could not be removed here; remove it with your sign-in provider or try again.";
      }
    } catch {
      message =
        "Your health data was deleted and you are signed out. The sign-in itself could not be removed here; remove it with your sign-in provider or try again.";
    }
  }

  try {
    await me.supabase.auth.signOut();
  } catch {
    // The session is already unusable after the account deletion.
  }

  return { ok: true, path, message };
}
