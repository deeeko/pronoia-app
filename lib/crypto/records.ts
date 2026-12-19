import type { DoctorRecord } from "@/engine/doctor";
import type { ResponderRecord } from "@/engine/responder";
import type { OpenPublicCard, PublicCard, PublicCardEssential } from "@/lib/card-access";
import type { EssentialsInitial, EssentialList } from "@/lib/essentials";
import { decryptText, encryptText } from "./server";

export function encryptNullableText(value: string | null | undefined): string | null {
  if (value === null || value === undefined || value === "") return value ?? null;
  return encryptText(value);
}

export function decryptNullableText(value: string | null | undefined): string | null {
  if (value === null || value === undefined || value === "") return value ?? null;
  return decryptText(value);
}

export function encryptEssentialFields(
  list: EssentialList,
  input: Record<string, unknown>,
): Record<string, unknown> {
  const row = { ...input };
  if (list === "allergies") {
    row.substance = encryptText(String(row.substance ?? ""));
    row.reaction = encryptNullableText(row.reaction as string | null | undefined);
  } else if (list === "medications") {
    row.generic_name = encryptText(String(row.generic_name ?? ""));
    row.dose = encryptNullableText(row.dose as string | null | undefined);
    row.frequency = encryptNullableText(row.frequency as string | null | undefined);
  } else if (list === "conditions") {
    row.name = encryptText(String(row.name ?? ""));
  } else {
    row.kind = encryptText(String(row.kind ?? ""));
  }
  return row;
}

export function decryptEssentials(input: EssentialsInitial): EssentialsInitial {
  return {
    ...input,
    items: {
      allergies: input.items.allergies.map((item) => ({
        ...item,
        substance: decryptText(item.substance),
        reaction: decryptNullableText(item.reaction) ?? "",
      })),
      medications: input.items.medications.map((item) => ({
        ...item,
        genericName: decryptText(item.genericName),
        dose: decryptNullableText(item.dose) ?? "",
        frequency: decryptNullableText(item.frequency) ?? "",
      })),
      conditions: input.items.conditions.map((item) => ({
        ...item,
        name: decryptText(item.name),
      })),
      devices: input.items.devices.map((item) => ({
        ...item,
        kind: decryptText(item.kind),
      })),
    },
  };
}

export function decryptOpenPublicCard(card: OpenPublicCard): OpenPublicCard {
  const essentials = card.essentials.map((essential): PublicCardEssential => {
    if (essential.key === "blood_group" || essential.key === "pregnancy") return essential;
    return {
      ...essential,
      names: essential.names.map((name) => decryptText(name)),
    };
  });
  const contact = card.contact
    ? {
        first_name: decryptText(card.contact.first_name),
        phone: decryptText(card.contact.phone),
      }
    : card.contact;
  return { ...card, essentials, contact };
}

export function decryptPublicCard(card: PublicCard): PublicCard {
  if (card.protected === true) return card;
  return decryptOpenPublicCard(card);
}

export function decryptResponderRecord(record: ResponderRecord): ResponderRecord {
  const allergies = record.allergies.map((item) => ({
    ...item,
    substance: decryptText(item.substance),
    reaction: decryptNullableText(item.reaction),
  }));
  const medications = record.medications.map((item) => ({
    ...item,
    generic_name: decryptText(item.generic_name),
    dose: decryptNullableText(item.dose),
    frequency: decryptNullableText(item.frequency),
  }));
  const conditions = record.conditions.map((item) => ({
    ...item,
    name: decryptText(item.name),
  }));
  const devices = record.devices.map((item) => ({
    ...item,
    kind: decryptText(item.kind),
  }));
  const contacts = record.contacts.map((item) => ({
    ...item,
    first_name: decryptText(item.first_name),
    phone: decryptText(item.phone),
    relationship: decryptNullableText(item.relationship),
  }));

  return {
    ...record,
    allergies,
    medications,
    conditions,
    devices,
    contacts,
    sample: {
      ...record.sample,
      allergies: record.sample.allergies.map((item) => ({
        ...item,
        substance: decryptText(item.substance),
        reaction: decryptNullableText(item.reaction),
      })),
      medications: record.sample.medications.map((item) => ({
        ...item,
        generic_name: decryptText(item.generic_name),
        dose: decryptNullableText(item.dose),
        frequency: decryptNullableText(item.frequency),
      })),
      past_history: record.sample.past_history.map((item) => ({
        ...item,
        name: decryptText(item.name),
      })),
    },
  };
}

export function decryptDoctorRecord(record: DoctorRecord): DoctorRecord {
  return {
    ...record,
    allergies: record.allergies.map((item) => ({
      ...item,
      substance: decryptText(item.substance),
      reaction: decryptNullableText(item.reaction),
    })),
    medications: record.medications.map((item) => ({
      ...item,
      generic_name: decryptText(item.generic_name),
      dose: decryptNullableText(item.dose),
      frequency: decryptNullableText(item.frequency),
    })),
    conditions: record.conditions.map((item) => ({
      ...item,
      name: decryptText(item.name),
    })),
    devices: record.devices.map((item) => ({
      ...item,
      kind: decryptText(item.kind),
    })),
    contacts: record.contacts.map((item) => ({
      ...item,
      first_name: decryptText(item.first_name),
      phone: decryptText(item.phone),
      relationship: decryptNullableText(item.relationship),
    })),
  };
}
