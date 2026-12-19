import data from "../content/regions/packs.json";

export type RegionNumbers = {
  main: string;
  ambulance: string;
  police: string;
  fire: string;
  medical: string;
};

export type CrisisLine = {
  name: string;
  number: string;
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
  crisis?: CrisisLine[];
  sources?: string[];
  checked?: string;
};

export type PackCompleteness = {
  numbers: boolean;
  firstAid: boolean;
  helplines: boolean;
  score: number;
  max: number;
};

export type CallingCodeEntry = {
  code: string;
  country: string;
  callingCode: string;
  region: string;
};

export const PACKS: RegionPack[] = data.packs as RegionPack[];
export const GLOBAL_PACK: RegionPack = data.global as RegionPack;
export const DEFAULT_PACK: RegionPack = PACKS[0];
export const CALLING_CODES: CallingCodeEntry[] = data.callingCodes as CallingCodeEntry[];

export function packByCode(code: string): RegionPack {
  const upper = code.toUpperCase();
  return PACKS.find((p) => p.code === upper) ?? GLOBAL_PACK;
}

export function callingCodeForCountry(code: string): string | null {
  const upper = code.trim().toUpperCase();
  return CALLING_CODES.find((item) => item.code === upper)?.callingCode ?? null;
}

export function packCompleteness(pack: RegionPack): PackCompleteness {
  const numbers = [
    pack.numbers.main,
    pack.numbers.ambulance,
    pack.numbers.police,
    pack.numbers.fire,
    pack.numbers.medical,
  ].every((value) => typeof value === "string" && value.trim().length > 0);
  const firstAid = true;
  const helplines = Array.isArray(pack.crisis) && pack.crisis.length > 0;
  const score = (numbers ? 1 : 0) + (firstAid ? 1 : 0) + (helplines ? 1 : 0);
  return { numbers, firstAid, helplines, score, max: 3 };
}

/* Fallback when location is off: the phone's time zone and language settings
   (PRODUCT.md section 10). A web app cannot read the mobile network's country. */
const TIMEZONE_HINTS: [RegExp, string][] = [
  [/^Africa\/Lagos$/i, "NG"],
  [/^Africa\/Johannesburg$/i, "ZA"],
  [/^Africa\/Abuja$/i, "NG"],
  [/^Europe\/London$|^Europe\/Belfast$|^Europe\/Guernsey$|^Europe\/Isle_of_Man$|^Europe\/Jersey$/i, "GB"],
  [/^Europe\/Dublin$/i, "IE"],
  [/^America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Honolulu|Detroit|Boise|Indiana|Kentucky|Menominee|North_Dakota|Sitka|Juneau|Nome|Adak|Metlakatla|Yakutat)/i, "US"],
  [/^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Moncton|Whitehorse|Yellowknife|Iqaluit|Dawson|Rankin_Inlet|Resolute|Cambridge_Bay|Inuvik|Fort_Nelson|Creston|Dawson_Creek)/i, "CA"],
  [/^America\/(Mexico_City|Cancun|Monterrey|Chihuahua|Mazatlan|Hermosillo|Tijuana|Merida|Bahia_Banderas|Matamoros|Ojinaga|Ciudad_Juarez)/i, "MX"],
  [/^Europe\/Rome$|^Europe\/Vatican$/i, "IT"],
  [/^Europe\/Paris$/i, "FR"],
  [/^Europe\/Berlin$|^Europe\/Busingen$/i, "DE"],
  [/^Europe\/Madrid$|^Africa\/Ceuta$|^Atlantic\/Canary$/i, "ES"],
  [/^Europe\/Amsterdam$/i, "NL"],
  [/^Europe\/Stockholm$/i, "SE"],
  [/^Pacific\/Auckland$|^Pacific\/Chatham$/i, "NZ"],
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
  if (lang.startsWith("fr-ca")) return packByCode("CA");
  if (lang.startsWith("en-ca")) return packByCode("CA");
  if (lang.startsWith("en-nz")) return packByCode("NZ");
  if (lang.startsWith("en-ie")) return packByCode("IE");
  if (lang.startsWith("de")) return packByCode("DE");
  if (lang.startsWith("es")) return packByCode("ES");
  if (lang.startsWith("nl")) return packByCode("NL");
  if (lang.startsWith("sv")) return packByCode("SE");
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

/* Readable place name from a position, through the same free Nominatim service.
   Returns null when offline, refused or no name comes back; never guesses. */
export async function placeNameFromPosition(lat: number, lon: number): Promise<string | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`;
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) return null;
    const json = (await res.json()) as { display_name?: string; name?: string };
    const name = typeof json.display_name === "string" ? json.display_name : json.name;
    return typeof name === "string" && name.trim() ? name.trim() : null;
  } catch {
    return null;
  }
}
