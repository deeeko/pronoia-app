export type GeoCoords = {
  lat: number;
  lon: number;
  accuracy: number;
};

export type PlaceKind = "hospital" | "pharmacy";

export type NearestPlace = {
  name: string;
  lat: number;
  lon: number;
  distanceMeters: number;
  durationSeconds: number | null;
};

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const earthRadius = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * earthRadius * Math.asin(Math.sqrt(a));
}

type OverpassElement = {
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

type OverpassResponse = {
  elements?: OverpassElement[];
};

type OsrmResponse = {
  routes?: { distance?: number; duration?: number }[];
};

async function osrmRoute(
  from: { lat: number; lon: number },
  to: { lat: number; lon: number },
): Promise<{ distance: number | null; duration: number | null }> {
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${from.lon},${from.lat};${to.lon},${to.lat}?overview=false&alternatives=false&steps=false`;
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) return { distance: null, duration: null };
    const json = (await res.json()) as OsrmResponse;
    const route = json.routes?.[0];
    return {
      distance: typeof route?.distance === "number" ? route.distance : null,
      duration: typeof route?.duration === "number" ? route.duration : null,
    };
  } catch {
    return { distance: null, duration: null };
  }
}

export const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.osm.ch/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
] as const;

const OVERPASS_TIMEOUT_MS = 8000;

/* The next Overpass endpoint to try, or null when all have been tried. */
export function nextOverpassEndpoint(attempt: number): string | null {
  return OVERPASS_ENDPOINTS[attempt] ?? null;
}

/* Overpass returns an elements array on success and HTML on many errors. */
export function overpassElements(value: unknown): OverpassElement[] | null {
  if (!value || typeof value !== "object") return null;
  const elements = (value as OverpassResponse).elements;
  return Array.isArray(elements) ? elements : null;
}

async function fetchOverpass(query: string): Promise<OverpassElement[]> {
  let attempt = 0;
  let endpoint = nextOverpassEndpoint(attempt);
  while (endpoint) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), OVERPASS_TIMEOUT_MS);
    try {
      const res = await fetch(`${endpoint}?data=${encodeURIComponent(query)}`, {
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });
      if (res.ok) {
        const json: unknown = await res.json();
        const elements = overpassElements(json);
        if (elements) return elements;
      }
    } catch {
      // A timeout, network error, non-JSON or HTML error: try the next endpoint.
    } finally {
      clearTimeout(timer);
    }
    attempt += 1;
    endpoint = nextOverpassEndpoint(attempt);
  }
  throw new Error("Overpass request failed");
}

export async function findNearestPlaces({
  lat,
  lon,
  kind,
  limit = 2,
}: {
  lat: number;
  lon: number;
  kind: PlaceKind;
  limit?: number;
}): Promise<NearestPlace[]> {
  const query = `[out:json][timeout:12];(node["amenity"="${kind}"](around:15000,${lat},${lon});way["amenity"="${kind}"](around:15000,${lat},${lon});relation["amenity"="${kind}"](around:15000,${lat},${lon}););out center tags 16;`;
  const elements = await fetchOverpass(query);

  const candidates: Omit<NearestPlace, "durationSeconds">[] = [];
  for (const element of elements) {
    const name = element.tags?.name ?? element.tags?.["name:en"];
    const placeLat = element.center?.lat ?? element.lat;
    const placeLon = element.center?.lon ?? element.lon;
    if (!name || typeof placeLat !== "number" || typeof placeLon !== "number") continue;
    candidates.push({
      name,
      lat: placeLat,
      lon: placeLon,
      distanceMeters: haversineMeters(lat, lon, placeLat, placeLon),
    });
  }

  candidates.sort((a, b) => a.distanceMeters - b.distanceMeters);
  const nearest = candidates.slice(0, limit);

  return Promise.all(
    nearest.map(async (place) => {
      const route = await osrmRoute({ lat, lon }, { lat: place.lat, lon: place.lon });
      return {
        ...place,
        distanceMeters: route.distance ?? place.distanceMeters,
        durationSeconds: route.duration,
      };
    }),
  );
}

export function mapsLinkAt(lat: number, lon: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`;
}

export function mapsSearchLink(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function routeLink(from: { lat: number; lon: number }, to: { lat: number; lon: number }): string {
  return `https://www.google.com/maps/dir/?api=1&origin=${from.lat},${from.lon}&destination=${to.lat},${to.lon}`;
}
