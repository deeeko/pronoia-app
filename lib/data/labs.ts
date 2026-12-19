import { isLabMarkerKey, type LabMarkerKey } from "@/engine/labs";
import { createClient } from "@/lib/supabase/server";

/*
 * Reads for the owner's own lab results. Row-level security limits every query
 * to the signed-in person's rows, so no owner filter is needed here.
 */
export type LabResultEntry = {
  id: string;
  marker: LabMarkerKey;
  value: number;
  unit: string;
  takenOn: string;
  createdAt: string;
  updatedAt: string;
};

export type LabResultRow = {
  id: string;
  marker: string;
  value: number | string;
  unit: string;
  taken_on: string;
  created_at: string;
  updated_at: string;
};

export const LAB_RESULT_COLUMNS = "id, marker, value, unit, taken_on, created_at, updated_at";

export function mapLabResultRow(row: LabResultRow): LabResultEntry | null {
  if (!isLabMarkerKey(row.marker)) return null;
  const value = typeof row.value === "number" ? row.value : Number(row.value);
  if (!Number.isFinite(value)) return null;
  return {
    id: row.id,
    marker: row.marker,
    value,
    unit: row.unit,
    takenOn: row.taken_on,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function getMyLabResults(): Promise<LabResultEntry[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("lab_results")
    .select(LAB_RESULT_COLUMNS)
    .order("taken_on", { ascending: false })
    .order("created_at", { ascending: false });
  return ((data as LabResultRow[] | null) ?? [])
    .map(mapLabResultRow)
    .filter((row): row is LabResultEntry => row !== null);
}
