import data from "@/content/medicines/generic-names.json";

/*
 * The bundled list of generic medicine names (content/medicines/generic-names.json).
 * A name on the list is recognised; anything else is kept exactly as typed and
 * shown as "Could not be checked against the medicine list".
 */
export const GENERIC_NAMES: readonly string[] = data.names;
export const MEDICINE_LIST_SOURCE: string = data.source;

function normalise(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

const NAME_SET = new Set(GENERIC_NAMES.map(normalise));

export function isRecognisedMedicine(name: string): boolean {
  return NAME_SET.has(normalise(name));
}

/* Names to offer while typing: those that start with the text first, then those that contain it. */
export function suggestMedicines(query: string, limit = 8): string[] {
  const q = normalise(query);
  if (!q) return GENERIC_NAMES.slice(0, limit);
  const starts: string[] = [];
  const contains: string[] = [];
  for (const name of GENERIC_NAMES) {
    const n = normalise(name);
    if (n.startsWith(q)) starts.push(name);
    else if (n.includes(q)) contains.push(name);
  }
  return [...starts, ...contains].slice(0, limit);
}
