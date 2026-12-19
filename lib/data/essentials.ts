import { createClient } from "@/lib/supabase/server";
import { decryptEssentials } from "@/lib/crypto/records";
import {
  isBloodGroupValue,
  isEssentialStatus,
  isPregnancyValue,
  isSeverity,
  type EssentialsInitial,
  type EssentialStatus,
  type StoredItemOf,
} from "@/lib/essentials";

/*
 * The owner's emergency essentials for step 3: blood group, pregnancy and the
 * four lists with their statuses. Row-level security limits every query to the
 * signed-in person's rows, so no owner filter is needed here.
 */
export async function getMyEssentials(): Promise<EssentialsInitial> {
  const supabase = await createClient();
  const [profile, allergies, medications, conditions, devices] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "blood_group, pregnancy, allergies_status, medications_status, conditions_status, devices_status",
      )
      .maybeSingle(),
    supabase
      .from("allergies")
      .select("id, substance, reaction, severity")
      .order("created_at", { ascending: true }),
    supabase
      .from("medications")
      .select("id, generic_name, dose, frequency, as_needed, recognised")
      .order("created_at", { ascending: true }),
    supabase.from("conditions").select("id, name").order("created_at", { ascending: true }),
    supabase.from("devices").select("id, kind").order("created_at", { ascending: true }),
  ]);

  const p = (profile.data ?? {}) as Record<string, string | null | undefined>;
  const status = (v: string | null | undefined): EssentialStatus =>
    isEssentialStatus(v) ? v : "not_answered";

  const allergyItems: StoredItemOf<"allergies">[] = (allergies.data ?? []).map((r) => ({
    list: "allergies",
    id: r.id as string,
    substance: (r.substance as string) ?? "",
    reaction: (r.reaction as string) ?? "",
    severity: isSeverity(r.severity) ? r.severity : "unknown",
  }));

  const medicationItems: StoredItemOf<"medications">[] = (medications.data ?? []).map((r) => ({
    list: "medications",
    id: r.id as string,
    genericName: (r.generic_name as string) ?? "",
    dose: (r.dose as string) ?? "",
    frequency: (r.frequency as string) ?? "",
    asNeeded: r.as_needed === true,
    recognised: r.recognised === true,
  }));

  const conditionItems: StoredItemOf<"conditions">[] = (conditions.data ?? []).map((r) => ({
    list: "conditions",
    id: r.id as string,
    name: (r.name as string) ?? "",
  }));

  const deviceItems: StoredItemOf<"devices">[] = (devices.data ?? []).map((r) => ({
    list: "devices",
    id: r.id as string,
    kind: (r.kind as string) ?? "",
  }));

  return decryptEssentials({
    bloodGroup: isBloodGroupValue(p.blood_group) ? p.blood_group : "not_answered",
    pregnancy: isPregnancyValue(p.pregnancy) ? p.pregnancy : "not_answered",
    status: {
      allergies: status(p.allergies_status),
      medications: status(p.medications_status),
      conditions: status(p.conditions_status),
      devices: status(p.devices_status),
    },
    items: {
      allergies: allergyItems,
      medications: medicationItems,
      conditions: conditionItems,
      devices: deviceItems,
    },
  });
}
