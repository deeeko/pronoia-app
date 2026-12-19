import {
  isContactKind,
  orderContacts,
  type EmergencyContact,
} from "@/lib/contacts";
import { decryptNullableText } from "@/lib/crypto/records";
import { decryptText } from "@/lib/crypto/server";
import { createClient } from "@/lib/supabase/server";

type ContactRow = {
  id: string;
  first_name: string;
  phone: string;
  relationship: string | null;
  kind: string;
  alert_order: number;
  created_at: string;
};

export function contactFromRow(row: ContactRow): EmergencyContact {
  const firstName = decryptText(row.first_name);
  const phone = decryptText(row.phone);
  const relationship = decryptNullableText(row.relationship);
  return {
    id: row.id,
    firstName,
    phone,
    relationship: relationship?.trim() ? relationship.trim() : null,
    kind: isContactKind(row.kind) ? row.kind : "contact",
    alertOrder: Number.isFinite(Number(row.alert_order)) ? Number(row.alert_order) : 0,
    createdAt: row.created_at,
  };
}

export async function getMyEmergencyContacts(): Promise<EmergencyContact[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("emergency_contacts")
    .select("id, first_name, phone, relationship, kind, alert_order, created_at")
    .order("alert_order", { ascending: true })
    .order("created_at", { ascending: true });
  return orderContacts(((data as ContactRow[] | null) ?? []).map(contactFromRow));
}
