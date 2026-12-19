import { isDoctorToken, type DoctorLinkStatus } from "@/engine/doctor";
import { createClient } from "@/lib/supabase/server";

export type DoctorLinkEntry = {
  id: string;
  token: string;
  label: string | null;
  expiresAt: string;
  createdAt: string;
};

export type DoctorRequestEntry = {
  id: string;
  doctorName: string | null;
  clinic: string | null;
  email: string | null;
  message: string | null;
  createdAt: string;
};

type DoctorLinkRow = {
  id: string;
  token: string;
  label: string | null;
  expires_at: string;
  created_at: string;
};

type DoctorRequestRow = {
  id: string;
  doctor_name: string | null;
  clinic: string | null;
  email: string | null;
  message: string | null;
  created_at: string;
};

export async function getMyDoctorLinks(): Promise<DoctorLinkEntry[]> {
  const supabase = await createClient();
  const now = new Date().toISOString();
  const { data } = await supabase
    .from("doctor_links")
    .select("id, token, label, expires_at, created_at")
    .is("used_at", null)
    .is("revoked_at", null)
    .gt("expires_at", now)
    .order("created_at", { ascending: false });
  return ((data as DoctorLinkRow[] | null) ?? []).map((row) => ({
    id: row.id,
    token: row.token,
    label: row.label?.trim() ? row.label.trim() : null,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
  }));
}

export async function getMyDoctorRequests(limit = 50): Promise<DoctorRequestEntry[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("doctor_requests")
    .select("id, doctor_name, clinic, email, message, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);
  return ((data as DoctorRequestRow[] | null) ?? []).map((row) => ({
    id: row.id,
    doctorName: row.doctor_name?.trim() ? row.doctor_name.trim() : null,
    clinic: row.clinic?.trim() ? row.clinic.trim() : null,
    email: row.email?.trim() ? row.email.trim() : null,
    message: row.message?.trim() ? row.message.trim() : null,
    createdAt: row.created_at,
  }));
}

export async function getDoctorLinkStatus(token: string): Promise<DoctorLinkStatus> {
  const clean = typeof token === "string" ? token.trim().toLowerCase() : "";
  if (!isDoctorToken(clean)) return "expired";
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_doctor_link_status", { p_token: clean });
  if (error || !data || typeof data !== "object") return "expired";
  const row = data as { status?: unknown };
  if (
    row.status === "active" ||
    row.status === "expired" ||
    row.status === "used" ||
    row.status === "locked"
  ) {
    return row.status;
  }
  return "expired";
}
