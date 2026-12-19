/*
 * Application-level field encryption for the most sensitive free-text health
 * fields. Node runtime only. The key is PRONOIA_FIELD_KEY: 32 bytes, base64,
 * server-side only. If it is missing or invalid the app stays in plain mode and
 * logs a warning; it never sends the key to the browser.
 */
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

export const ENCRYPTED_PREFIX = "enc:v1:";
const ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;
const TAG_BYTES = 16;

let warned = false;

function warnOnce(message: string) {
  if (warned) return;
  warned = true;
  console.warn(message);
}

function readKey(): Buffer | null {
  const raw = process.env.PRONOIA_FIELD_KEY;
  if (!raw) {
    warnOnce("PRONOIA_FIELD_KEY is not set; field encryption is off (plain mode).");
    return null;
  }
  try {
    const key = Buffer.from(raw.trim(), "base64");
    if (key.length !== 32) throw new Error("wrong length");
    return key;
  } catch {
    warnOnce("PRONOIA_FIELD_KEY is invalid; field encryption is off (plain mode).");
    return null;
  }
}

export function isFieldEncryptionEnabled(): boolean {
  return readKey() !== null;
}

export function isEncrypted(value: unknown): value is string {
  return typeof value === "string" && value.startsWith(ENCRYPTED_PREFIX);
}

export function encryptText(plain: string): string {
  if (typeof plain !== "string") return plain;
  const key = readKey();
  if (!key) return plain;

  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, key, iv, { authTagLength: TAG_BYTES });
  const ciphertext = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${ENCRYPTED_PREFIX}${iv.toString("base64")}:${tag.toString("base64")}:${ciphertext.toString("base64")}`;
}

export function decryptText(value: string): string {
  if (typeof value !== "string" || !isEncrypted(value)) return value;
  const key = readKey();
  if (!key) {
    throw new Error("PRONOIA_FIELD_KEY is not set; cannot decrypt encrypted fields.");
  }

  const parts = value.slice(ENCRYPTED_PREFIX.length).split(":");
  if (parts.length !== 3) throw new Error("Encrypted field has an invalid format.");
  const [ivB64, tagB64, ciphertextB64] = parts;
  const iv = Buffer.from(ivB64, "base64");
  const tag = Buffer.from(tagB64, "base64");
  const ciphertext = Buffer.from(ciphertextB64, "base64");
  if (iv.length !== IV_BYTES || tag.length !== TAG_BYTES) {
    throw new Error("Encrypted field has an invalid format.");
  }

  try {
    const decipher = createDecipheriv(ALGORITHM, key, iv, { authTagLength: TAG_BYTES });
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
  } catch {
    throw new Error("Encrypted field could not be verified.");
  }
}
