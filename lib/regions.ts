import data from "@/content/regions/packs.json";

export type RegionNumbers = {
  main: string;
  ambulance: string;
  police: string;
  fire: string;
  medical: string;
};

export type RegionPack = {
  code: string;
  country: string;
  language: string;
  units: string;
  handover: string;
  verified: string | null;
  complete: boolean;
  numbers: RegionNumbers;
};

export const PACKS: RegionPack[] = data.packs as RegionPack[];
export const GLOBAL_PACK: RegionPack = data.global as RegionPack;
export const DEFAULT_PACK: RegionPack = PACKS[0];

export function packByCode(code: string): RegionPack {
  const upper = code.toUpperCase();
  return PACKS.find((p) => p.code === upper) ?? GLOBAL_PACK;
}

/* Fallback when location is off: the phone's time zone and language settings
   (PRODUCT.md section 10). A web app cannot read the mobile network's country. */
const TIMEZONE_HINTS: [RegExp, string][] = [
  [/^Africa\/Lagos$/i, "NG"],
  [/^Africa\/Johannesburg$/i, "ZA"],
  [/^Africa\/Abuja$/i, "NG"],
  [/^Europe\/London$|^Europe\/Belfast$|^Europe\/Guernsey$|^Europe\/Isle_of_Man$|^Europe\/Jersey$/i, "GB"],
  [/^America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Honolulu|Detroit|Boise|Indiana|Kentucky|Menominee|North_Dakota|Sitka|Juneau|Nome|Adak|Metlakatla|Yakutat)/i, "US"],
  [/^Europe\/Rome$|^Europe\/Vatican$/i, "IT"],
  [/^Europe\/Paris$/i, "FR"],
  [/^Asia\/(Kolkata|Calcutta)$/i, "IN"],
  [/^Australia\//i, "AU"],
];

export function packFromTimezone(timeZone: string | undefined, language: string | undefined): RegionPack {
  if (timeZone) {
    for (const [re, code] of TIMEZONE_HINTS) {
      if (re.test(timeZone)) return packByCode(code);
    }
  }
  const lang = (language ?? "").toLowerCase();
  if (lang.startsWith("it")) return packByCode("IT");
  if (lang.startsWith("fr")) return packByCode("FR");
  if (lang.startsWith("en-gb")) return packByCode("GB");
  if (lang.startsWith("en-au")) return packByCode("AU");
  if (lang.startsWith("en-za")) return packByCode("ZA");
  if (lang.startsWith("en-in")) return packByCode("IN");
  if (lang.startsWith("en-us")) return packByCode("US");
  return DEFAULT_PACK;
}

/* Country from a position, through OpenStreetMap's Nominatim (open data, no key). */
export async function countryCodeFromPosition(lat: number, lon: number): Promise<string | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=3&addressdetails=1&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`;
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) return null;
    const json = (await res.json()) as { address?: { country_code?: string } };
    return json.address?.country_code?.toUpperCase() ?? null;
  } catch {
    return null;
  }
}
