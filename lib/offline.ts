export type CachedCardFront = {
  bloodGroup: string | null;
  lines: string[];
};

export type CachedCard = {
  front: CachedCardFront;
  qrText: string;
  printed: string;
};

export type CachedRegionNumbers = {
  main: string;
  ambulance: string;
  police: string;
  fire: string;
  medical: string;
};

export type CachedCrisisLine = {
  name: string;
  number: string;
};

export type CachedRegionPack = {
  code: string;
  country: string;
  language: string;
  units: string;
  handover: string;
  verified: string | null;
  complete: boolean;
  numbers: CachedRegionNumbers;
  crisis?: CachedCrisisLine[];
};

export type OfflineCache = {
  version: 1;
  pack: CachedRegionPack;
  card: CachedCard | null;
  savedAt: string;
};

export const OFFLINE_STORAGE_KEY = "pronoia.offline.v1";
export const KEEP_CARD_STORAGE_KEY = "pronoia.keep-card.v1";

export function readKeepCardOnPhone(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(KEEP_CARD_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export function writeKeepCardOnPhone(keep: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (keep) window.localStorage.setItem(KEEP_CARD_STORAGE_KEY, "true");
    else window.localStorage.removeItem(KEEP_CARD_STORAGE_KEY);
  } catch {
    return;
  }
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function sanitiseNumbers(value: unknown): CachedRegionNumbers | null {
  if (!value || typeof value !== "object") return null;
  const n = value as Record<string, unknown>;
  if (
    !isString(n.main) ||
    !isString(n.ambulance) ||
    !isString(n.police) ||
    !isString(n.fire) ||
    !isString(n.medical)
  ) {
    return null;
  }
  return {
    main: n.main,
    ambulance: n.ambulance,
    police: n.police,
    fire: n.fire,
    medical: n.medical,
  };
}

function sanitiseCrisisLines(value: unknown): CachedCrisisLine[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const lines: CachedCrisisLine[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const line = item as Record<string, unknown>;
    if (isString(line.name) && isString(line.number)) {
      lines.push({ name: line.name, number: line.number });
    }
  }
  return lines.length > 0 ? lines : undefined;
}

export function sanitisePack(value: unknown): CachedRegionPack | null {
  if (!value || typeof value !== "object") return null;
  const p = value as Record<string, unknown>;
  const numbers = sanitiseNumbers(p.numbers);
  if (
    !numbers ||
    !isString(p.code) ||
    !isString(p.country) ||
    !isString(p.language) ||
    !isString(p.units) ||
    !isString(p.handover) ||
    !(typeof p.verified === "string" || p.verified === null) ||
    typeof p.complete !== "boolean"
  ) {
    return null;
  }
  const crisis = sanitiseCrisisLines(p.crisis);
  return {
    code: p.code,
    country: p.country,
    language: p.language,
    units: p.units,
    handover: p.handover,
    verified: p.verified,
    complete: p.complete,
    numbers,
    ...(crisis ? { crisis } : {}),
  };
}

export function sanitiseCard(value: unknown): CachedCard | null {
  if (!value || typeof value !== "object") return null;
  const c = value as Record<string, unknown>;
  if (!isString(c.qrText) || !isString(c.printed)) return null;
  if (!c.front || typeof c.front !== "object") return null;
  const f = c.front as Record<string, unknown>;
  if (!(typeof f.bloodGroup === "string" || f.bloodGroup === null)) return null;
  if (!Array.isArray(f.lines) || !f.lines.every(isString)) return null;
  return {
    front: { bloodGroup: f.bloodGroup, lines: [...f.lines] },
    qrText: c.qrText,
    printed: c.printed,
  };
}

export function buildOfflineCache(
  pack: CachedRegionPack,
  card: CachedCard | null,
  savedAt: string = new Date().toISOString(),
  keepCard = false,
): OfflineCache {
  const cleanPack = sanitisePack(pack);
  if (!cleanPack) throw new Error("Invalid region pack");
  return {
    version: 1,
    pack: cleanPack,
    card: keepCard && card ? sanitiseCard(card) : null,
    savedAt,
  };
}

export function parseOfflineCache(raw: string | null): OfflineCache | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (parsed.version !== 1) return null;
    const pack = sanitisePack(parsed.pack);
    if (!pack) return null;
    const card = parsed.card === null ? null : sanitiseCard(parsed.card);
    if (parsed.card !== null && !card) return null;
    return {
      version: 1,
      pack,
      card,
      savedAt: isString(parsed.savedAt) ? parsed.savedAt : new Date(0).toISOString(),
    };
  } catch {
    return null;
  }
}

export function readOfflineCache(): OfflineCache | null {
  if (typeof window === "undefined") return null;
  try {
    const cache = parseOfflineCache(window.localStorage.getItem(OFFLINE_STORAGE_KEY));
    if (!cache) return null;
    return readKeepCardOnPhone() ? cache : { ...cache, card: null };
  } catch {
    return null;
  }
}

export function writeOfflineCache(
  pack: CachedRegionPack,
  card: CachedCard | null,
  keepCard: boolean = readKeepCardOnPhone(),
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      OFFLINE_STORAGE_KEY,
      JSON.stringify(buildOfflineCache(pack, card, new Date().toISOString(), keepCard)),
    );
  } catch {
    return;
  }
}
