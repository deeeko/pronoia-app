/*
 * Card access helpers shared by the bystander card, the team card and the
 * settings screen. Pure: no network and no database.
 */
export const CARD_VISIBILITY_VALUES = ["protected", "open"] as const;
export type CardVisibility = (typeof CARD_VISIBILITY_VALUES)[number];

export function isCardVisibility(value: unknown): value is CardVisibility {
  return typeof value === "string" && (CARD_VISIBILITY_VALUES as readonly string[]).includes(value);
}

export type ListedKey = "allergies" | "medications" | "conditions" | "devices";

export type PublicCardEssential =
  | { key: "blood_group"; value: string }
  | { key: "pregnancy"; value: string }
  | { key: ListedKey; status: string; names: string[] };

export type OpenPublicCard = {
  first_name: string | null;
  country: string;
  card_created_at: string;
  essentials: PublicCardEssential[];
  contact?: { first_name: string; phone: string } | null;
  protected?: false;
};

export type ProtectedPublicCard = {
  first_name: null;
  country: string;
  card_created_at: string;
  essentials: [];
  protected: true;
  has_essentials: boolean;
};

export type PublicCard = OpenPublicCard | ProtectedPublicCard;

export function isProtectedPublicCard(card: PublicCard): card is ProtectedPublicCard {
  return card.protected === true;
}

export function protectedCardPayload(input: {
  country: string;
  card_created_at: string;
  has_essentials: boolean;
}): ProtectedPublicCard {
  return {
    first_name: null,
    country: input.country,
    card_created_at: input.card_created_at,
    essentials: [],
    protected: true,
    has_essentials: input.has_essentials,
  };
}

export type ResponderEssentialsInput = {
  blood_group: string | null;
  pregnancy: string | null;
  allergies_status: string | null;
  medications_status: string | null;
  conditions_status: string | null;
  devices_status: string | null;
  allergies: readonly { substance: string }[];
  medications: readonly { generic_name: string }[];
  conditions: readonly { name: string }[];
  devices: readonly { kind: string }[];
};

export function publicEssentialsFromRecord(
  record: ResponderEssentialsInput,
): PublicCardEssential[] {
  return [
    { key: "blood_group", value: record.blood_group ?? "not_answered" },
    {
      key: "allergies",
      status: record.allergies_status ?? "not_answered",
      names: record.allergies.map((item) => item.substance),
    },
    {
      key: "medications",
      status: record.medications_status ?? "not_answered",
      names: record.medications.map((item) => item.generic_name),
    },
    {
      key: "conditions",
      status: record.conditions_status ?? "not_answered",
      names: record.conditions.map((item) => item.name),
    },
    {
      key: "devices",
      status: record.devices_status ?? "not_answered",
      names: record.devices.map((item) => item.kind),
    },
    { key: "pregnancy", value: record.pregnancy ?? "not_answered" },
  ];
}
