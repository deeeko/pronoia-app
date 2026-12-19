"use server";

import { revalidatePath } from "next/cache";
import {
  buildContactInsertPayload,
  isContactKind,
  isValidPhone,
  nextAlertOrder,
  type EmergencyContact,
} from "@/lib/contacts";
import { encryptNullableText } from "@/lib/crypto/records";
import { decryptText, encryptText } from "@/lib/crypto/server";
import { contactFromRow } from "@/lib/data/contacts";
import { recordSecurityEvent } from "@/lib/data/security";
import {
  cardContactChangedEvent,
  contactAddedEvent,
  contactRemovedEvent,
} from "@/lib/security";
import { createClient } from "@/lib/supabase/server";

const SIGNED_OUT_ERROR = "You're signed out. Sign in again to save your response team.";
const SAVE_ERROR = "That contact wasn't saved. Check your connection and try again.";
const DELETE_ERROR = "That contact wasn't deleted. Check your connection and try again.";
const ORDER_ERROR = "The order wasn't saved. Check your connection and try again.";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NAME_TOO_LONG_ERROR = "Keep the first name to 80 characters or fewer.";
const NOTE_TOO_LONG_ERROR = "Keep the relationship or note to 160 characters or fewer.";
const PHONE_ERROR = "Add a valid phone number.";
const TABLE_NOT_READY_ERROR =
  "The response team isn't ready yet. Apply the database update and try again.";
const NOT_ALLOWED_ERROR =
  "Your account isn't allowed to save this contact yet. Apply the database update and try again.";

type SupabaseErrorLike = { code?: string | null; message?: string | null } | null;

function logSupabaseError(action: string, error: SupabaseErrorLike) {
  if (!error) return;
  console.error(`[emergency-contacts] ${action}`, {
    code: error.code ?? "unknown",
  });
}

function contactErrorMessage(error: SupabaseErrorLike, fallback: string): string {
  if (!error) return fallback;
  const code = error.code ?? "";
  const message = (error.message ?? "").toLowerCase();
  if (
    code === "42P01" ||
    code === "42703" ||
    code === "PGRST204" ||
    message.includes("schema cache") ||
    message.includes("does not exist")
  ) {
    return TABLE_NOT_READY_ERROR;
  }
  if (
    code === "42501" ||
    message.includes("row-level security") ||
    message.includes("permission denied")
  ) {
    return NOT_ALLOWED_ERROR;
  }
  if (code === "23514") return "Check the entry: the name, phone or kind is not valid.";
  if (code === "23502") return "Add a first name and phone number.";
  if (code === "23503") return "Your profile isn't ready yet. Reload the page and try again.";
  return fallback;
}

export type ContactInput = {
  firstName: string;
  phone: string;
  relationship?: string | null;
  kind: string;
};

export type ContactResult =
  | { ok: true; contact: EmergencyContact }
  | { ok: false; error: string };

export type ContactActionResult = { ok: true } | { ok: false; error: string };

type ContactRow = {
  id: string;
  first_name: string;
  phone: string;
  relationship: string | null;
  kind: string;
  alert_order: number;
  created_at: string;
};

const COLUMNS = "id, first_name, phone, relationship, kind, alert_order, created_at";

async function owner() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("person_id").maybeSingle();
  if (!profile?.person_id) return null;
  return { supabase, personId: profile.person_id as string };
}

function revalidateContacts() {
  revalidatePath("/app/settings");
  revalidatePath("/app/settings/privacy");
  revalidatePath("/app/settings/emergency");
  revalidatePath("/app");
}

export async function saveEmergencyContact(
  id: string | null,
  input: ContactInput,
): Promise<ContactResult> {
  if (id !== null && (typeof id !== "string" || !UUID_RE.test(id))) {
    return { ok: false, error: "That contact wasn't found. Reload the page and try again." };
  }
  if (!input || typeof input !== "object") return { ok: false, error: SAVE_ERROR };

  const firstName = typeof input.firstName === "string" ? input.firstName.trim() : "";
  const phone = typeof input.phone === "string" ? input.phone.trim() : "";
  const relationship =
    typeof input.relationship === "string" && input.relationship.trim()
      ? input.relationship.trim()
      : null;
  if (!firstName) return { ok: false, error: "Add a first name." };
  if (firstName.length > 80) return { ok: false, error: NAME_TOO_LONG_ERROR };
  if (relationship && relationship.length > 160) {
    return { ok: false, error: NOTE_TOO_LONG_ERROR };
  }
  if (!isValidPhone(phone)) return { ok: false, error: PHONE_ERROR };
  if (!isContactKind(input.kind)) return { ok: false, error: "Choose the kind of entry." };
  const kind = input.kind;

  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_ERROR };

  if (id === null) {
    const { data: existing, error: existingError } = await me.supabase
      .from("emergency_contacts")
      .select("alert_order");
    if (existingError) {
      logSupabaseError("saveEmergencyContact alert_order read", existingError);
      return { ok: false, error: contactErrorMessage(existingError, SAVE_ERROR) };
    }
    const alertOrder = nextAlertOrder(
      ((existing as { alert_order: number }[] | null) ?? []).map((row) => ({
        alertOrder: Number(row.alert_order) || 0,
      })),
    );
    const payload = buildContactInsertPayload(me.personId, {
      firstName,
      phone,
      relationship,
      kind,
      alertOrder,
    });
    const { data, error } = await me.supabase
      .from("emergency_contacts")
      .insert({
        ...payload,
        first_name: encryptText(payload.first_name),
        phone: encryptText(payload.phone),
        relationship: encryptNullableText(payload.relationship),
      })
      .select(COLUMNS)
      .single();
    if (error) {
      logSupabaseError("saveEmergencyContact insert", error);
      return { ok: false, error: contactErrorMessage(error, SAVE_ERROR) };
    }
    if (!data) return { ok: false, error: SAVE_ERROR };
    await recordSecurityEvent(me.supabase, me.personId, contactAddedEvent(firstName));
    revalidateContacts();
    return { ok: true, contact: contactFromRow(data as ContactRow) };
  }

  const { data, error } = await me.supabase
    .from("emergency_contacts")
    .update({
      first_name: encryptText(firstName),
      phone: encryptText(phone),
      relationship: encryptNullableText(relationship),
      kind,
    })
    .eq("id", id)
    .select(COLUMNS)
    .maybeSingle();
  if (error) {
    logSupabaseError("saveEmergencyContact update", error);
    return { ok: false, error: contactErrorMessage(error, SAVE_ERROR) };
  }
  if (!data) return { ok: false, error: SAVE_ERROR };
  revalidateContacts();
  return { ok: true, contact: contactFromRow(data as ContactRow) };
}

export async function deleteEmergencyContact(id: string): Promise<ContactActionResult> {
  if (typeof id !== "string" || !UUID_RE.test(id)) {
    return { ok: false, error: DELETE_ERROR };
  }
  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_ERROR };

  const { data: settingsChanged, error: settingsError } = await me.supabase
    .from("person_settings")
    .update({ show_contact_on_card: false })
    .eq("card_contact_id", id)
    .select("person_id")
    .maybeSingle();
  if (settingsError) logSupabaseError("deleteEmergencyContact card setting", settingsError);
  if (settingsChanged) {
    await recordSecurityEvent(me.supabase, me.personId, cardContactChangedEvent(false));
  }

  const { data, error } = await me.supabase
    .from("emergency_contacts")
    .delete()
    .eq("id", id)
    .select("id, first_name")
    .maybeSingle();
  if (error) {
    logSupabaseError("deleteEmergencyContact delete", error);
    return { ok: false, error: contactErrorMessage(error, DELETE_ERROR) };
  }
  if (!data) return { ok: false, error: DELETE_ERROR };

  const removedFirstName =
    typeof data.first_name === "string" && data.first_name ? decryptText(data.first_name) : null;
  await recordSecurityEvent(
    me.supabase,
    me.personId,
    contactRemovedEvent(removedFirstName),
  );
  revalidateContacts();
  return { ok: true };
}

export async function reorderEmergencyContacts(ids: string[]): Promise<ContactActionResult> {
  if (!Array.isArray(ids) || ids.some((id) => typeof id !== "string" || !UUID_RE.test(id))) {
    return { ok: false, error: ORDER_ERROR };
  }
  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_ERROR };

  const { data: existing, error: readError } = await me.supabase
    .from("emergency_contacts")
    .select("id, kind");
  if (readError) {
    logSupabaseError("reorderEmergencyContacts read", readError);
    return { ok: false, error: contactErrorMessage(readError, ORDER_ERROR) };
  }
  const ownIds = new Set(
    ((existing as { id: string; kind: string }[] | null) ?? [])
      .filter((row) => row.kind === "contact")
      .map((row) => row.id),
  );
  if (ids.some((id) => !ownIds.has(id))) {
    return { ok: false, error: ORDER_ERROR };
  }

  const updates = await Promise.all(
    ids.map((id, index) =>
      me.supabase.from("emergency_contacts").update({ alert_order: index }).eq("id", id),
    ),
  );
  const failedUpdate = updates.find((result) => result.error)?.error;
  if (failedUpdate) {
    logSupabaseError("reorderEmergencyContacts update", failedUpdate);
    return { ok: false, error: contactErrorMessage(failedUpdate, ORDER_ERROR) };
  }

  revalidateContacts();
  return { ok: true };
}
