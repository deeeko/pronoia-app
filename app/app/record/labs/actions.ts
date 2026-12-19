"use server";

import { revalidatePath } from "next/cache";
import { validateLabResultInput } from "@/engine/labs";
import { createClient } from "@/lib/supabase/server";
import {
  LAB_RESULT_COLUMNS,
  mapLabResultRow,
  type LabResultEntry,
  type LabResultRow,
} from "@/lib/data/labs";

export type LabActionResult =
  | { ok: true; result: LabResultEntry }
  | { ok: false; error: string };

export type LabDeleteResult = { ok: true } | { ok: false; error: string };

export type LabResultSaveInput = {
  id?: string | null;
  marker: string;
  value: number;
  unit: string;
  takenOn: string;
};

const SIGNED_OUT_ERROR = "You're signed out. Sign in again to save your labs.";
const SAVE_ERROR = "Your lab result wasn't saved. Check your connection and try again.";
const NOT_FOUND_ERROR = "That result could not be found. Reload the page and try again.";
const DELETE_ERROR = "That result wasn't deleted. Check your connection and try again.";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

function revalidateLabs() {
  revalidatePath("/app/record/labs");
  revalidatePath("/app/record");
  revalidatePath("/app/timeline");
}

export async function saveLabResult(input: LabResultSaveInput): Promise<LabActionResult> {
  if (!input || typeof input !== "object") return { ok: false, error: SAVE_ERROR };
  const checked = validateLabResultInput({
    marker: input.marker,
    value: input.value,
    unit: input.unit,
    takenOn: input.takenOn,
  });
  if (!checked.ok) return { ok: false, error: checked.error };

  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_ERROR };

  const id = typeof input.id === "string" && UUID_RE.test(input.id) ? input.id : null;
  if (input.id && !id) return { ok: false, error: NOT_FOUND_ERROR };

  const row = {
    marker: checked.marker,
    value: checked.canonicalValue,
    unit: checked.canonicalUnit,
    taken_on: checked.takenOn,
  };

  if (id) {
    const { data, error } = await me.supabase
      .from("lab_results")
      .update(row)
      .eq("id", id)
      .eq("owner_id", me.personId)
      .select(LAB_RESULT_COLUMNS)
      .maybeSingle();
    if (error) return { ok: false, error: SAVE_ERROR };
    if (!data) return { ok: false, error: NOT_FOUND_ERROR };
    const result = mapLabResultRow(data as LabResultRow);
    if (!result) return { ok: false, error: SAVE_ERROR };
    revalidateLabs();
    return { ok: true, result };
  }

  const { data, error } = await me.supabase
    .from("lab_results")
    .insert({ owner_id: me.personId, ...row })
    .select(LAB_RESULT_COLUMNS)
    .single();
  if (error || !data) return { ok: false, error: SAVE_ERROR };
  const result = mapLabResultRow(data as LabResultRow);
  if (!result) return { ok: false, error: SAVE_ERROR };
  revalidateLabs();
  return { ok: true, result };
}

export async function deleteLabResult(id: string): Promise<LabDeleteResult> {
  if (typeof id !== "string" || !UUID_RE.test(id)) return { ok: false, error: NOT_FOUND_ERROR };
  const me = await owner();
  if (!me) return { ok: false, error: SIGNED_OUT_ERROR };
  const { data, error } = await me.supabase
    .from("lab_results")
    .delete()
    .eq("id", id)
    .eq("owner_id", me.personId)
    .select("id")
    .maybeSingle();
  if (error) return { ok: false, error: DELETE_ERROR };
  if (!data) return { ok: false, error: NOT_FOUND_ERROR };
  revalidateLabs();
  return { ok: true };
}
