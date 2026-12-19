/*
 * One-off, re-runnable backfill for SEC4 field encryption.
 * Run with:
 *   node scripts/backfill-field-encryption.mjs
 *
 * Needs NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and
 * PRONOIA_FIELD_KEY in the shell environment. It never prints keys.
 * Rows already starting with enc:v1: are skipped, so it is safe to run again.
 */
import { createCipheriv, randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const PREFIX = "enc:v1:";
const ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;
const TAG_BYTES = 16;

const keyRaw = process.env.PRONOIA_FIELD_KEY;
if (!keyRaw) {
  console.error("PRONOIA_FIELD_KEY is not set. Nothing was changed.");
  process.exit(1);
}
const key = Buffer.from(keyRaw.trim(), "base64");
if (key.length !== 32) {
  console.error("PRONOIA_FIELD_KEY must be 32 bytes, base64. Nothing was changed.");
  process.exit(1);
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceRoleKey) {
  console.error("Supabase server environment is not set. Nothing was changed.");
  process.exit(1);
}

const supabase = createClient(url, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function encryptText(plain) {
  if (typeof plain !== "string" || plain.length === 0 || plain.startsWith(PREFIX)) return plain;
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, key, iv, { authTagLength: TAG_BYTES });
  const ciphertext = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${PREFIX}${iv.toString("base64")}:${tag.toString("base64")}:${ciphertext.toString("base64")}`;
}

const TABLES = [
  { table: "allergies", fields: ["substance", "reaction"] },
  { table: "medications", fields: ["generic_name", "dose", "frequency"] },
  { table: "conditions", fields: ["name"] },
  { table: "devices", fields: ["kind"] },
  { table: "emergency_contacts", fields: ["first_name", "phone", "relationship"] },
];

let changedRows = 0;
let failed = false;
const PAGE = 500;

for (const { table, fields } of TABLES) {
  let from = 0;
  while (true) {
    const { data, error } = await supabase
      .from(table)
      .select(`id,${fields.join(",")}`)
      .order("id", { ascending: true })
      .range(from, from + PAGE - 1);
    if (error) {
      console.error(`Could not read ${table}: ${error.message}`);
      failed = true;
      break;
    }
    if (!data || data.length === 0) break;

    for (const row of data) {
      const patch = {};
      for (const field of fields) {
        const value = row[field];
        if (typeof value === "string" && value.length > 0 && !value.startsWith(PREFIX)) {
          patch[field] = encryptText(value);
        }
      }
      if (Object.keys(patch).length === 0) continue;
      const { error: updateError } = await supabase.from(table).update(patch).eq("id", row.id);
      if (updateError) {
        console.error(`Could not update ${table} ${row.id}: ${updateError.message}`);
        failed = true;
      } else {
        changedRows += 1;
      }
    }

    if (data.length < PAGE) break;
    from += PAGE;
  }
}

console.log(`Encrypted fields in ${changedRows} rows.`);
if (failed) process.exitCode = 1;
