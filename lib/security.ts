/*
 * Security helpers shared by the Security screens and the tests: recovery-code
 * generation and salted hashing, device-local PIN hashing, and idle-lock time
 * helpers. Pure apart from the Web Crypto calls, and nothing here touches the
 * network.
 */
const RECOVERY_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

export const RECOVERY_CODE_COUNT = 8;
export const RECOVERY_CODE_LENGTH = 10;

export const IDLE_LOCK_MIN = 1;
export const IDLE_LOCK_MAX = 120;
export const DEFAULT_IDLE_LOCK_MINUTES = 5;
export const IDLE_PIN_STORAGE_KEY = "pronoia.idle.pin";
export const IDLE_WEBAUTHN_STORAGE_KEY = "pronoia.idle.webauthn";
export const PIN_HASH_VERSION = "v2";
export const PIN_PBKDF2_ITERATIONS = 210000;

function toHex(bytes: Uint8Array): string {
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function fromHex(hex: string): Uint8Array | null {
  if (!/^[0-9a-f]+$/i.test(hex) || hex.length % 2 !== 0) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function randomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  return bytes;
}

/* Ten characters in two groups of five, using a 32-character alphabet. */
export function recoveryCodeFromBytes(bytes: Uint8Array): string {
  let chars = "";
  for (let i = 0; i < RECOVERY_CODE_LENGTH; i += 1) {
    chars += RECOVERY_ALPHABET[(bytes[i] ?? 0) & 31];
  }
  return `${chars.slice(0, 5)}-${chars.slice(5)}`;
}

export function generateRecoveryCode(
  bytes: () => Uint8Array = () => randomBytes(RECOVERY_CODE_LENGTH),
): string {
  return recoveryCodeFromBytes(bytes());
}

export function normaliseRecoveryCode(input: string): string {
  return input.toUpperCase().replace(/[^0-9A-Z]/g, "");
}

export function formatRecoveryCode(input: string): string {
  const code = normaliseRecoveryCode(input);
  if (code.length <= 5) return code;
  return `${code.slice(0, 5)}-${code.slice(5)}`;
}

async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", data);
  return toHex(new Uint8Array(digest));
}

function equalStrings(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function hashSecret(
  secret: string,
  saltHex?: string,
): Promise<{ salt: string; hash: string; stored: string }> {
  const salt = saltHex && fromHex(saltHex) ? saltHex : toHex(randomBytes(16));
  const normalized = normaliseRecoveryCode(secret);
  const hash = await sha256Hex(`v1:${salt}:${normalized}`);
  return { salt, hash, stored: `v1$${salt}$${hash}` };
}

export async function verifySecret(secret: string, stored: string): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "v1") return false;
  const [, salt, expected] = parts;
  if (!salt || !expected) return false;
  const normalized = normaliseRecoveryCode(secret);
  const hash = await sha256Hex(`v1:${salt}:${normalized}`);
  return equalStrings(hash, expected);
}

export async function hashRecoveryCode(code: string, saltHex?: string) {
  return hashSecret(code, saltHex);
}

export async function verifyRecoveryCode(code: string, stored: string): Promise<boolean> {
  return verifySecret(code, stored);
}

export async function generateRecoveryCodes(count = RECOVERY_CODE_COUNT): Promise<{
  codes: string[];
  hashes: string[];
}> {
  const codes: string[] = [];
  const hashes: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const code = generateRecoveryCode();
    const hashed = await hashRecoveryCode(code);
    codes.push(code);
    hashes.push(hashed.stored);
  }
  return { codes, hashes };
}

/* ---------- idle lock ---------- */

export function clampIdleMinutes(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_IDLE_LOCK_MINUTES;
  return Math.min(IDLE_LOCK_MAX, Math.max(IDLE_LOCK_MIN, Math.round(value)));
}

export function idleExpired(lastActivityMs: number, nowMs: number, minutes: number): boolean {
  if (!Number.isFinite(lastActivityMs) || !Number.isFinite(nowMs)) return false;
  return nowMs - lastActivityMs >= clampIdleMinutes(minutes) * 60_000;
}

export function formatIdleMinutes(minutes: number): string {
  const value = clampIdleMinutes(minutes);
  return `${value} minute${value === 1 ? "" : "s"}`;
}

export function isValidPin(pin: string): boolean {
  return /^\d{4,6}$/.test(pin);
}

function normalisePin(pin: string): string {
  return (pin ?? "").replace(/\D/g, "");
}

async function pbkdf2PinHex(
  pin: string,
  saltHex: string,
  iterations: number,
): Promise<string | null> {
  const salt = fromHex(saltHex);
  if (!salt || salt.length === 0) return null;
  const key = await globalThis.crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(normalisePin(pin)),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await globalThis.crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: salt as unknown as BufferSource,
      iterations,
      hash: "SHA-256",
    },
    key,
    256,
  );
  return toHex(new Uint8Array(bits));
}

export async function hashPin(pin: string, saltHex?: string) {
  const salt =
    saltHex && fromHex(saltHex)
      ? saltHex.toLowerCase()
      : toHex(randomBytes(16));
  const iterations = PIN_PBKDF2_ITERATIONS;
  const hash = await pbkdf2PinHex(pin, salt, iterations);
  if (!hash) throw new Error("Invalid PIN salt");
  return {
    salt,
    hash,
    stored: `${PIN_HASH_VERSION}$${salt}$${iterations}$${hash}`,
  };
}

export async function verifyPin(pin: string, stored: string): Promise<boolean> {
  if (!stored || typeof stored !== "string") return false;
  const parts = stored.split("$");
  if (parts.length === 4 && parts[0] === PIN_HASH_VERSION) {
    const [, salt, iterationsText, expected] = parts;
    const iterations = Number(iterationsText);
    if (
      !salt ||
      !expected ||
      !Number.isInteger(iterations) ||
      iterations < 1 ||
      iterations > 2_000_000
    ) {
      return false;
    }
    const hash = await pbkdf2PinHex(pin, salt, iterations);
    return hash ? equalStrings(hash, expected) : false;
  }
  // Older v1 SHA-256 PIN hashes still verify; callers upgrade them on success.
  return verifySecret(pin, stored);
}

export async function verifyPinWithUpgrade(
  pin: string,
  stored: string,
): Promise<{ ok: boolean; upgraded: string | null }> {
  const ok = await verifyPin(pin, stored);
  if (!ok) return { ok: false, upgraded: null };
  if (stored.startsWith(`${PIN_HASH_VERSION}$`)) return { ok: true, upgraded: null };
  const hashed = await hashPin(pin);
  return { ok: true, upgraded: hashed.stored };
}

export const SECURITY_EVENT_KINDS = [
  "sign_in",
  "sign_out",
  "two_step_on",
  "two_step_off",
  "recovery_used",
  "device_removed",
  "security_change",
] as const;
export type SecurityEventKind = (typeof SECURITY_EVENT_KINDS)[number];

export const SECURITY_EVENT_LABELS: Record<SecurityEventKind, string> = {
  sign_in: "Signed in",
  sign_out: "Signed out",
  two_step_on: "Two-step verification turned on",
  two_step_off: "Two-step verification turned off",
  recovery_used: "Recovery code used",
  device_removed: "A device was signed out",
  security_change: "Security setting changed",
};

export type SecurityEventDraft = {
  kind: SecurityEventKind;
  detail: string;
};

function securityChange(detail: string): SecurityEventDraft {
  return { kind: "security_change", detail };
}

function cleanEventName(name: string | null | undefined): string {
  return (name ?? "").trim();
}

export function cardMadeEvent(): SecurityEventDraft {
  return securityChange("Card made");
}

export function cardReplacedEvent(): SecurityEventDraft {
  return securityChange("Card code replaced");
}

export function sharingChangedEvent(label: string, on: boolean): SecurityEventDraft {
  const name = cleanEventName(label) || "Sharing";
  return securityChange(`${name} ${on ? "shown on your card" : "hidden from your card"}`);
}

export function cardContactChangedEvent(on: boolean): SecurityEventDraft {
  return securityChange(on ? "Card contact shown" : "Card contact hidden");
}

export function downloadEverythingEvent(): SecurityEventDraft {
  return securityChange("Your data was downloaded");
}

export function deleteAccountRequestedEvent(): SecurityEventDraft {
  return securityChange("Account deletion requested");
}

export function recoveryCodesReplacedEvent(): SecurityEventDraft {
  return securityChange("Recovery codes replaced");
}

export function contactAddedEvent(name?: string | null): SecurityEventDraft {
  const clean = cleanEventName(name);
  return securityChange(clean ? `Contact added: ${clean}` : "Contact added");
}

export function contactRemovedEvent(name?: string | null): SecurityEventDraft {
  const clean = cleanEventName(name);
  return securityChange(clean ? `Contact removed: ${clean}` : "Contact removed");
}

export function twoStepOnEvent(friendlyName?: string | null): SecurityEventDraft {
  const clean = cleanEventName(friendlyName);
  return {
    kind: "two_step_on",
    detail: clean || "Two-step verification turned on",
  };
}

export function twoStepOffEvent(): SecurityEventDraft {
  return { kind: "two_step_off", detail: "Two-step verification turned off" };
}

export function recoveryCodeUsedEvent(): SecurityEventDraft {
  return { kind: "recovery_used", detail: "Recovery code used at two-step sign-in" };
}

export function signedOutEverywhereEvent(): SecurityEventDraft {
  return securityChange("Signed out everywhere");
}

export function signedInEvent(): SecurityEventDraft {
  return { kind: "sign_in", detail: "Signed in with Google" };
}

export function signedOutOnDeviceEvent(): SecurityEventDraft {
  return { kind: "sign_out", detail: "Signed out on this device" };
}

/* A plain device label from the browser's user-agent string. */
export function deviceNameFromUserAgent(userAgent: string): string {
  if (!userAgent) return "This device";
  const browser = /Edg\//.test(userAgent)
    ? "Edge"
    : /Chrome\//.test(userAgent)
      ? "Chrome"
      : /Firefox\//.test(userAgent)
        ? "Firefox"
        : /Safari\//.test(userAgent)
          ? "Safari"
          : "Browser";
  const system = /Windows/.test(userAgent)
    ? "Windows"
    : /Android/.test(userAgent)
      ? "Android"
      : /iPhone|iPad/.test(userAgent)
        ? "iOS"
        : /Macintosh|Mac OS X/.test(userAgent)
          ? "Mac"
          : /Linux/.test(userAgent)
            ? "Linux"
            : "";
  return system ? `${browser} on ${system}` : browser;
}
