import { createClient } from "@/lib/supabase/server";
import { packByCode } from "@/lib/regions";
import type { EssentialCounts, ProfileEssentials } from "@/components/app/essentials-summary";

/*
 * Reads for the owner's own record. Row-level security limits every query to
 * the signed-in person's rows, so no owner filter is needed here.
 */
export type ProfileRow = ProfileEssentials & {
  person_id: string;
  birth_month: number | null;
  birth_year: number | null;
  sex: string;
  home_country: string;
  units: string;
  language: string;
  profile_steps_completed: string[];
};

export type IdentityRow = {
  full_name: string | null;
  email: string | null;
  photo_url: string | null;
  date_of_birth: string | null;
};

export const EMPTY_ESSENTIALS: ProfileEssentials = {
  blood_group: "not_answered",
  pregnancy: "not_answered",
  allergies_status: "not_answered",
  medications_status: "not_answered",
  conditions_status: "not_answered",
  devices_status: "not_answered",
};

export async function getMyProfile(): Promise<ProfileRow | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("*").maybeSingle();
  return (data as ProfileRow | null) ?? null;
}

export type BodyMetricsRow = {
  height_cm: number | string | null;
  weight_kg: number | string | null;
  waist_cm: number | string | null;
  height_unit: string;
  weight_unit: string;
};

export async function getMyBody(): Promise<BodyMetricsRow | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("body_metrics")
    .select("height_cm, weight_kg, waist_cm, height_unit, weight_unit")
    .maybeSingle();
  return (data as BodyMetricsRow | null) ?? null;
}

export async function getMyIdentity(): Promise<IdentityRow | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("identities")
    .select("full_name, email, photo_url, date_of_birth")
    .maybeSingle();
  return (data as IdentityRow | null) ?? null;
}

export async function getEssentialCounts(): Promise<EssentialCounts> {
  const supabase = await createClient();
  const count = async (table: "allergies" | "medications" | "conditions" | "devices") => {
    const { count: n } = await supabase.from(table).select("id", { count: "exact", head: true });
    return n ?? 0;
  };
  const [allergies, medications, conditions, devices] = await Promise.all([
    count("allergies"),
    count("medications"),
    count("conditions"),
    count("devices"),
  ]);
  return { allergies, medications, conditions, devices };
}

/* How many of the owner's allergies are marked severe. */
export async function getSevereAllergyCount(): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase
    .from("allergies")
    .select("id", { count: "exact", head: true })
    .eq("severity", "severe");
  return count ?? 0;
}

/* The local emergency number from the owner's home country (region pack). */
export function localNumberFor(homeCountry: string | null | undefined): string {
  return packByCode(homeCountry ?? "").numbers.main;
}

export function firstName(fullName: string | null | undefined): string | null {
  const first = (fullName ?? "").trim().split(/\s+/)[0];
  return first || null;
}
