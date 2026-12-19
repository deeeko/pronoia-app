"use server";

import { revalidatePath } from "next/cache";
import {
  isDoctorToken,
  normaliseDoctorCode,
  type DoctorRecord,
} from "@/engine/doctor";
import { decryptDoctorRecord } from "@/lib/crypto/records";
import { createClient } from "@/lib/supabase/server";

export type RedeemDoctorCodeResult =
  | { ok: true; status: "ok"; record: DoctorRecord }
  | { ok: true; status: "wrong"; remaining: number }
  | { ok: true; status: "locked" | "expired" | "used" }
  | { ok: false; error: string };

const CHECK_ERROR = "The code couldn't be checked. Check your connection and try again.";
const REQUEST_ERROR = "Your request wasn't sent. Check your connection and try again.";

export async function redeemDoctorCode(
  token: string,
  code: string,
): Promise<RedeemDoctorCodeResult> {
  const cleanToken = typeof token === "string" ? token.trim().toLowerCase() : "";
  if (!isDoctorToken(cleanToken)) return { ok: true, status: "expired" };
  const clean = normaliseDoctorCode(typeof code === "string" ? code : "");
  if (clean.length !== 6) return { ok: true, status: "wrong", remaining: 5 };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("redeem_doctor_code", {
    p_token: cleanToken,
    p_code: clean,
  });
  if (error || !data || typeof data !== "object") return { ok: false, error: CHECK_ERROR };

  const row = data as { status?: unknown; record?: unknown; remaining?: unknown };
  if (row.status === "ok" && row.record && typeof row.record === "object") {
    revalidatePath("/app/timeline");
    return {
      ok: true,
      status: "ok",
      record: decryptDoctorRecord(row.record as DoctorRecord),
    };
  }
  if (row.status === "wrong") {
    const remaining =
      typeof row.remaining === "number" && Number.isFinite(row.remaining)
        ? Math.max(0, Math.floor(row.remaining))
        : 4;
    return { ok: true, status: "wrong", remaining };
  }
  if (row.status === "locked" || row.status === "expired" || row.status === "used") {
    return { ok: true, status: row.status };
  }
  return { ok: false, error: CHECK_ERROR };
}

export type SendDoctorRequestInput = {
  doctorName: string;
  clinic: string;
  email: string;
  message: string;
  ownerToken?: string | null;
};

export type SendDoctorRequestResult = { ok: true } | { ok: false; error: string };

export async function sendDoctorRequest(
  input: SendDoctorRequestInput,
): Promise<SendDoctorRequestResult> {
  if (!input || typeof input !== "object") return { ok: false, error: REQUEST_ERROR };
  const doctorName = typeof input.doctorName === "string" ? input.doctorName.trim() : "";
  const clinic = typeof input.clinic === "string" ? input.clinic.trim() : "";
  const email = typeof input.email === "string" ? input.email.trim() : "";
  const message = typeof input.message === "string" ? input.message.trim() : "";
  const ownerToken =
    typeof input.ownerToken === "string" && input.ownerToken.trim()
      ? input.ownerToken.trim().toLowerCase()
      : null;

  if (!doctorName) return { ok: false, error: "Add your name." };
  if (doctorName.length > 120) {
    return { ok: false, error: "Keep the doctor name to 120 characters or fewer." };
  }
  if (clinic.length > 160) {
    return { ok: false, error: "Keep the clinic to 160 characters or fewer." };
  }
  if (!email || email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return { ok: false, error: "Add a valid email." };
  }
  if (message.length > 2000) {
    return { ok: false, error: "Keep the message to 2000 characters or fewer." };
  }
  if (
    ownerToken &&
    !/^(?:[0-9a-f]{64}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test(
      ownerToken,
    )
  ) {
    return { ok: false, error: "Open this page from the owner's link." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("request_record", {
    p_doctor_name: doctorName,
    p_clinic: clinic,
    p_email: email,
    p_message: message,
    p_owner_token: ownerToken,
  });
  if (error || !data || typeof data !== "object") return { ok: false, error: REQUEST_ERROR };

  const row = data as { status?: unknown; field?: unknown };
  if (row.status === "ok") return { ok: true };
  if (row.status === "rate_limited") {
    return { ok: false, error: "Too many requests. Try again later." };
  }
  if (row.status === "invalid") {
    if (row.field === "owner") {
      return { ok: false, error: "Open this page from the owner's link." };
    }
    if (row.field === "doctor_name") return { ok: false, error: "Add your name." };
    if (row.field === "email") return { ok: false, error: "Add a valid email." };
  }
  return { ok: false, error: REQUEST_ERROR };
}
