import { buildHandover, type HandoverModel } from "@/engine/handover";
import { getMyEmergencyContacts } from "@/lib/data/contacts";
import { getMyEssentials } from "@/lib/data/essentials";
import { getMyBody, getMyIdentity, getMyProfile } from "@/lib/data/profile";
import { packByCode } from "@/lib/regions";

function numberOrNull(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? number : null;
}

/* Build the handover from the current record at the moment it is requested. */
export async function getMyHandoverModel(printedAt = new Date()): Promise<HandoverModel> {
  const [identity, profile, essentials, body, contacts] = await Promise.all([
    getMyIdentity(),
    getMyProfile(),
    getMyEssentials(),
    getMyBody(),
    getMyEmergencyContacts(),
  ]);
  const pack = packByCode(profile?.home_country ?? "");
  return buildHandover({
    identity: {
      fullName: identity?.full_name ?? null,
      dateOfBirth: identity?.date_of_birth ?? null,
      sex: profile?.sex ?? null,
    },
    bloodGroup: profile?.blood_group ?? null,
    pregnancy: profile?.pregnancy ?? null,
    statuses: {
      allergies: profile?.allergies_status ?? null,
      medications: profile?.medications_status ?? null,
      conditions: profile?.conditions_status ?? null,
      devices: profile?.devices_status ?? null,
    },
    allergies: essentials.items.allergies.map((item) => ({
      substance: item.substance,
      reaction: item.reaction,
      severity: item.severity,
    })),
    medications: essentials.items.medications.map((item) => ({
      genericName: item.genericName,
      dose: item.dose,
      frequency: item.frequency,
      asNeeded: item.asNeeded,
    })),
    conditions: essentials.items.conditions.map((item) => ({ name: item.name })),
    devices: essentials.items.devices.map((item) => ({ kind: item.kind })),
    body: {
      heightCm: numberOrNull(body?.height_cm),
      weightKg: numberOrNull(body?.weight_kg),
      waistCm: numberOrNull(body?.waist_cm),
    },
    contacts,
    homeCountry: profile?.home_country ?? "",
    localNumber: pack.numbers.main,
    handoverFormat: pack.handover,
    printedAt,
    timeZone: "UTC",
  });
}
