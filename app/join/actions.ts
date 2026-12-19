"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { checkDob, cleanName, isSexValue } from "@/lib/identity";
import { BODY_LIMITS, isHeightUnit, isWeightUnit, roundMetric, type BodyPatch } from "@/lib/body";
import {
  cleanLine,
  ESSENTIAL_STATUS_COLUMNS,
  isBloodGroupValue,
  isEssentialList,
  isEssentialStatus,
  isPregnancyValue,
  isSeverity,
  LIMITS,
  MESSAGES,
  type EssentialDraft,
  type EssentialList,
  type EssentialStatus,
  type StoredEssentialItem,
} from "@/lib/essentials";
import { pathAfter, STEP_KEYS, type JoinStepNumber } from "@/lib/joining";
import { isRecognisedMedicine } from "@/lib/medicines";
import {
  googlePhotoFromMetadata,
  validateProfilePhotoDataUrl,
  type ProfilePhotoResult,
} from "@/lib/profile-photo";
import { isShareKey, SHARE_COLUMNS, SHARE_KEYS, SHARE_LABELS } from "@/lib/card";
import { encryptEssentialFields } from "@/lib/crypto/records";
import { recordSecurityEvent } from "@/lib/data/security";
import { cardMadeEvent, sharingChangedEvent } from "@/lib/security";

/*
 * Joining saves, one answer at a time (saved as you go). Row-level security keeps
 * every write to the signed-in owner's own rows; the filters below only name them.
 */
export type SaveResult = { ok: true } | { ok: false; error: string };

const SIGNED_OUT_MSG = "You're signed out. Sign in again to keep saving.";
const NOT_SAVED_MSG = "That wasn't saved. Check your connection and try again.";
const SIGNED_OUT: SaveResult = { ok: false, error: SIGNED_OUT_MSG };
const NOT_SAVED: SaveResult = { ok: false, error: NOT_SAVED_MSG };

async function owner() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("person_id, profile_steps_completed")
    .maybeSingle();
  if (!profile?.person_id) return null;
  return {
    supabase,
    user,
    userId: user.id,
    personId: profile.person_id as string,
    steps: (profile.profile_steps_completed as string[] | null) ?? [],
  };
}

export async function saveFullName(raw: string): Promise<SaveResult> {
  if (typeof raw !== "string") return NOT_SAVED;
  const me = await owner();
  if (!me) return SIGNED_OUT;
  const name = cleanName(raw);
  const { error } = await me.supabase
    .from("identities")
    .update({ full_name: name || null })
    .eq("user_id", me.userId);
  return error ? NOT_SAVED : { ok: true };
}

export async function saveMyPhoto(dataUrl: string): Promise<ProfilePhotoResult> {
  const checked = validateProfilePhotoDataUrl(dataUrl);
  if (!checked.ok) return checked;
  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_MSG };
  const { error } = await me.supabase
    .from("identities")
    .update({ photo_url: checked.dataUrl })
    .eq("user_id", me.userId);
  if (error) return { ok: false, error: NOT_SAVED_MSG };
  return { ok: true, photoUrl: checked.dataUrl };
}

export async function removeMyPhoto(): Promise<ProfilePhotoResult> {
  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_MSG };
  const photoUrl = googlePhotoFromMetadata(me.user.user_metadata);
  const { error } = await me.supabase
    .from("identities")
    .update({ photo_url: photoUrl })
    .eq("user_id", me.userId);
  if (error) return { ok: false, error: NOT_SAVED_MSG };
  return { ok: true, photoUrl };
}

export async function saveDateOfBirth(day: string, month: string, year: string): Promise<SaveResult> {
  if ([day, month, year].some((v) => typeof v !== "string")) return NOT_SAVED;
  const dob = checkDob(day, month, year);
  if (dob.kind === "partial") return { ok: false, error: "Add the day, the month and the year." };
  if (dob.kind === "invalid") return { ok: false, error: dob.message };
  const me = await owner();
  if (!me) return SIGNED_OUT;

  const ok = dob.kind === "ok";
  const [identity, profile] = await Promise.all([
    me.supabase
      .from("identities")
      .update({ date_of_birth: ok ? dob.iso : null })
      .eq("user_id", me.userId),
    me.supabase
      .from("profiles")
      .update({ birth_month: ok ? dob.month : null, birth_year: ok ? dob.year : null })
      .eq("person_id", me.personId),
  ]);
  return identity.error || profile.error ? NOT_SAVED : { ok: true };
}

export async function saveSex(value: string): Promise<SaveResult> {
  if (!isSexValue(value)) return NOT_SAVED;
  const me = await owner();
  if (!me) return SIGNED_OUT;
  const { error } = await me.supabase
    .from("profiles")
    .update({ sex: value })
    .eq("person_id", me.personId);
  return error ? NOT_SAVED : { ok: true };
}

/*
 * Step 2, Your body. Values always arrive in metric (the screen converts before
 * saving); the chosen units are stored only for showing the numbers back.
 * Only the fields present in the patch are written, so switching a unit never
 * touches the stored measurements.
 */
function bodyValue(v: unknown, limit: { min: number; max: number }): number | null | "bad" {
  if (v === null) return null;
  if (typeof v !== "number" || !Number.isFinite(v)) return "bad";
  const rounded = roundMetric(v);
  if (rounded < limit.min || rounded > limit.max) return "bad";
  return rounded;
}

export async function saveBody(patch: BodyPatch): Promise<SaveResult> {
  if (!patch || typeof patch !== "object") return NOT_SAVED;
  const update: Record<string, number | string | null> = {};

  if ("heightCm" in patch) {
    const v = bodyValue(patch.heightCm, BODY_LIMITS.heightCm);
    if (v === "bad") return { ok: false, error: "Enter a height between 50 and 280 cm." };
    update.height_cm = v;
  }
  if ("weightKg" in patch) {
    const v = bodyValue(patch.weightKg, BODY_LIMITS.weightKg);
    if (v === "bad") return { ok: false, error: "Enter a weight between 10 and 500 kg." };
    update.weight_kg = v;
  }
  if ("waistCm" in patch) {
    const v = bodyValue(patch.waistCm, BODY_LIMITS.waistCm);
    if (v === "bad") return { ok: false, error: "Enter a waist between 30 and 300 cm." };
    update.waist_cm = v;
  }
  if ("heightUnit" in patch) {
    if (!isHeightUnit(patch.heightUnit)) return NOT_SAVED;
    update.height_unit = patch.heightUnit;
  }
  if ("weightUnit" in patch) {
    if (!isWeightUnit(patch.weightUnit)) return NOT_SAVED;
    update.weight_unit = patch.weightUnit;
  }
  if (Object.keys(update).length === 0) return { ok: true };

  const me = await owner();
  if (!me) return SIGNED_OUT;
  // The row is made with the profile (migration 0002); upsert covers a row that is missing.
  const { error } = await me.supabase
    .from("body_metrics")
    .upsert({ person_id: me.personId, ...update }, { onConflict: "person_id" });
  return error ? NOT_SAVED : { ok: true };
}

/* ---------- Step 3, Emergency essentials ---------- */

export async function saveBloodGroup(value: string): Promise<SaveResult> {
  if (!isBloodGroupValue(value)) return NOT_SAVED;
  const me = await owner();
  if (!me) return SIGNED_OUT;
  const { error } = await me.supabase
    .from("profiles")
    .update({ blood_group: value })
    .eq("person_id", me.personId);
  return error ? NOT_SAVED : { ok: true };
}

export async function savePregnancy(value: string): Promise<SaveResult> {
  if (!isPregnancyValue(value)) return NOT_SAVED;
  const me = await owner();
  if (!me) return SIGNED_OUT;
  const { error } = await me.supabase
    .from("profiles")
    .update({ pregnancy: value })
    .eq("person_id", me.personId);
  return error ? NOT_SAVED : { ok: true };
}

/* None / I have some / Not answered for one of the four lists. Rows are never deleted here. */
export async function saveEssentialStatus(list: string, status: string): Promise<SaveResult> {
  if (!isEssentialList(list) || !isEssentialStatus(status)) return NOT_SAVED;
  const me = await owner();
  if (!me) return SIGNED_OUT;
  const { error } = await me.supabase
    .from("profiles")
    .update({ [ESSENTIAL_STATUS_COLUMNS[list]]: status })
    .eq("person_id", me.personId);
  return error ? NOT_SAVED : { ok: true };
}

export type SaveItemResult =
  | { ok: true; item: StoredEssentialItem; status: "listed" }
  | { ok: false; error: string };

export type RemoveItemResult = { ok: true; status: EssentialStatus } | { ok: false; error: string };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NOT_FOUND_ERROR = "That entry could not be found. Reload the page and try again.";
const NOT_FOUND: SaveItemResult = { ok: false, error: NOT_FOUND_ERROR };

type Owner = NonNullable<Awaited<ReturnType<typeof owner>>>;

async function writeItem(
  me: Owner,
  table: EssentialList,
  id: string | null,
  row: Record<string, unknown>,
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  if (id) {
    const { data, error } = await me.supabase
      .from(table)
      .update(row)
      .eq("id", id)
      .eq("owner_id", me.personId)
      .select("id")
      .maybeSingle();
    if (error) return { ok: false, error: NOT_SAVED_MSG };
    if (!data) return { ok: false, error: NOT_FOUND_ERROR };
    return { ok: true, id: data.id as string };
  }
  const { data, error } = await me.supabase
    .from(table)
    .insert({ owner_id: me.personId, ...row })
    .select("id")
    .single();
  if (error || !data) return { ok: false, error: NOT_SAVED_MSG };
  return { ok: true, id: data.id as string };
}

/* Add or edit one allergy, medicine, condition or implant/device. Adding sets its list to "listed". */
export async function saveEssentialItem(id: string | null, draft: EssentialDraft): Promise<SaveItemResult> {
  if (id !== null && (typeof id !== "string" || !UUID_RE.test(id))) return NOT_FOUND;
  if (!draft || typeof draft !== "object" || !isEssentialList(draft.list)) {
    return { ok: false, error: NOT_SAVED_MSG };
  }
  if (!draft.fields || typeof draft.fields !== "object") return { ok: false, error: NOT_SAVED_MSG };

  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_MSG };

  let row: Record<string, unknown>;
  let build: (savedId: string) => StoredEssentialItem;

  if (draft.list === "allergies") {
    const f = draft.fields;
    const substance = cleanLine(f.substance, LIMITS.substance);
    if (!substance) return { ok: false, error: MESSAGES.substance };
    const reaction = cleanLine(f.reaction, LIMITS.reaction);
    if (!isSeverity(f.severity)) return { ok: false, error: MESSAGES.severity };
    const severity = f.severity;
    row = { substance, reaction: reaction || null, severity };
    build = (savedId) => ({ list: "allergies", id: savedId, substance, reaction, severity });
  } else if (draft.list === "medications") {
    const f = draft.fields;
    const genericName = cleanLine(f.genericName, LIMITS.genericName);
    if (!genericName) return { ok: false, error: MESSAGES.genericName };
    const dose = cleanLine(f.dose, LIMITS.dose);
    const asNeeded = f.asNeeded === true;
    const frequency = asNeeded ? "" : cleanLine(f.frequency, LIMITS.frequency);
    const recognised = isRecognisedMedicine(genericName);
    row = {
      generic_name: genericName,
      dose: dose || null,
      frequency: frequency || null,
      as_needed: asNeeded,
      recognised,
    };
    build = (savedId) => ({
      list: "medications",
      id: savedId,
      genericName,
      dose,
      frequency,
      asNeeded,
      recognised,
    });
  } else if (draft.list === "conditions") {
    const name = cleanLine(draft.fields.name, LIMITS.condition);
    if (!name) return { ok: false, error: MESSAGES.condition };
    row = { name };
    build = (savedId) => ({ list: "conditions", id: savedId, name });
  } else {
    const kind = cleanLine(draft.fields.kind, LIMITS.device);
    if (!kind) return { ok: false, error: MESSAGES.device };
    row = { kind };
    build = (savedId) => ({ list: "devices", id: savedId, kind });
  }

  const written = await writeItem(me, draft.list, id, encryptEssentialFields(draft.list, row));
  if (!written.ok) return written;

  /* Having an entry listed means "I have some": keep the status in step with the list. */
  const { error: statusError } = await me.supabase
    .from("profiles")
    .update({ [ESSENTIAL_STATUS_COLUMNS[draft.list]]: "listed" })
    .eq("person_id", me.personId);
  if (statusError) return { ok: false, error: NOT_SAVED_MSG };

  return { ok: true, item: build(written.id), status: "listed" };
}

/* Remove one entry. When the last one goes, its list goes back to "Not answered". */
export async function removeEssentialItem(list: string, id: string): Promise<RemoveItemResult> {
  if (!isEssentialList(list) || typeof id !== "string" || !UUID_RE.test(id)) {
    return { ok: false, error: NOT_SAVED_MSG };
  }
  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_MSG };

  const { error } = await me.supabase.from(list).delete().eq("id", id).eq("owner_id", me.personId);
  if (error) return { ok: false, error: NOT_SAVED_MSG };

  const { count, error: countError } = await me.supabase
    .from(list)
    .select("id", { count: "exact", head: true })
    .eq("owner_id", me.personId);
  if (countError) return { ok: false, error: NOT_SAVED_MSG };

  const nextStatus: EssentialStatus = (count ?? 0) === 0 ? "not_answered" : "listed";
  const { error: statusError } = await me.supabase
    .from("profiles")
    .update({ [ESSENTIAL_STATUS_COLUMNS[list]]: nextStatus })
    .eq("person_id", me.personId);
  if (statusError) return { ok: false, error: NOT_SAVED_MSG };
  return { ok: true, status: nextStatus };
}

/* ---------- Step 8, What a stranger sees ---------- */

/* One tick, saved as it changes. Every tick starts false (migration 0002). */
export async function saveSharing(key: string, on: boolean): Promise<SaveResult> {
  if (!isShareKey(key) || typeof on !== "boolean") return NOT_SAVED;
  const me = await owner();
  if (!me) return SIGNED_OUT;
  const { error } = await me.supabase
    .from("sharing_choices")
    .upsert({ person_id: me.personId, [SHARE_COLUMNS[key]]: on }, { onConflict: "person_id" });
  if (error) return NOT_SAVED;
  await recordSecurityEvent(
    me.supabase,
    me.personId,
    sharingChangedEvent(SHARE_LABELS[key], on),
  );
  return { ok: true };
}

/*
 * "Make my card": write all six ticks as they are on screen (so a tick still
 * saving can't be lost), make the emergency_cards row if there is no active
 * card yet, mark step 8 done and show "Your card is ready". The token and dates
 * always come from the database defaults.
 */
export async function makeCard(formData: FormData): Promise<void> {
  const me = await owner();
  if (!me) redirect("/signin");

  const chosen = new Set(formData instanceof FormData ? formData.getAll("share") : []);
  const row: Record<string, unknown> = { person_id: me.personId };
  for (const key of SHARE_KEYS) row[SHARE_COLUMNS[key]] = chosen.has(key);
  const { error: sharingError } = await me.supabase
    .from("sharing_choices")
    .upsert(row, { onConflict: "person_id" });
  if (sharingError) redirect("/join/8?error=card");

  const { data: active, error: readError } = await me.supabase
    .from("emergency_cards")
    .select("id")
    .is("revoked_at", null)
    .maybeSingle();
  if (readError) redirect("/join/8?error=card");
  if (!active) {
    const { error } = await me.supabase.from("emergency_cards").insert({ owner_id: me.personId });
    if (error) redirect("/join/8?error=card");
    await recordSecurityEvent(me.supabase, me.personId, cardMadeEvent());
  }

  const key = STEP_KEYS[8];
  if (!me.steps.includes(key)) {
    const { error } = await me.supabase
      .from("profiles")
      .update({ profile_steps_completed: [...me.steps, key] })
      .eq("person_id", me.personId);
    if (error) redirect("/join/8?error=card");
  }
  revalidatePath("/app/timeline");
  redirect("/join/ready");
}

/* Next: mark the step done (the timeline trigger records it) and go on. */
export async function completeStep(step: JoinStepNumber): Promise<void> {
  // Bound arguments come from the browser: accept only a real step number.
  if (!Object.hasOwn(STEP_KEYS, step)) redirect("/join");
  const me = await owner();
  if (!me) redirect("/signin");
  const key = STEP_KEYS[step];
  if (key && !me.steps.includes(key)) {
    const { error } = await me.supabase
      .from("profiles")
      .update({ profile_steps_completed: [...me.steps, key] })
      .eq("person_id", me.personId);
    if (!error) revalidatePath("/app/timeline");
  }
  redirect(pathAfter(step));
}
