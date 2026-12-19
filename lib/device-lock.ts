import { IDLE_WEBAUTHN_STORAGE_KEY, randomBytes } from "./security";

/*
 * Device-local fingerprint or face check for the idle lock. The credential
 * stays in this browser's localStorage and is never sent anywhere; the browser
 * verifies the person with the platform authenticator.
 */
function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): Uint8Array {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function bufferSource(bytes: Uint8Array): BufferSource {
  return bytes as unknown as BufferSource;
}

export function deviceCheckSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.PublicKeyCredential !== "undefined" &&
    typeof navigator !== "undefined" &&
    Boolean(navigator.credentials)
  );
}

export function readDeviceCredentialId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(IDLE_WEBAUTHN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function removeDeviceCredential(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(IDLE_WEBAUTHN_STORAGE_KEY);
  } catch {
    // Storage blocked.
  }
}

export async function enrollDeviceCheck(): Promise<
  { ok: true } | { ok: false; error: string }
> {
  if (!deviceCheckSupported()) {
    return { ok: false, error: "This device cannot use fingerprint or face." };
  }
  try {
    const credential = (await navigator.credentials.create({
      publicKey: {
        challenge: bufferSource(randomBytes(32)),
        rp: { name: "Pronoia", id: window.location.hostname },
        user: {
          id: bufferSource(randomBytes(16)),
          name: "pronoia-device-lock",
          displayName: "Pronoia device lock",
        },
        pubKeyCredParams: [
          { type: "public-key", alg: -7 },
          { type: "public-key", alg: -257 },
        ],
        authenticatorSelection: {
          authenticatorAttachment: "platform",
          userVerification: "required",
          residentKey: "preferred",
        },
        timeout: 60000,
        attestation: "none",
      },
    })) as PublicKeyCredential | null;
    if (!credential) {
      return { ok: false, error: "Fingerprint or face was cancelled or refused." };
    }
    const id = toBase64Url(new Uint8Array(credential.rawId));
    window.localStorage.setItem(IDLE_WEBAUTHN_STORAGE_KEY, id);
    return { ok: true };
  } catch {
    return { ok: false, error: "Fingerprint or face was cancelled or refused." };
  }
}

export async function verifyDeviceCheck(): Promise<
  { ok: true } | { ok: false; error: string }
> {
  if (!deviceCheckSupported()) {
    return { ok: false, error: "This device cannot use fingerprint or face." };
  }
  const stored = readDeviceCredentialId();
  if (!stored) return { ok: false, error: "No fingerprint or face is set on this device." };
  try {
    const credential = await navigator.credentials.get({
      publicKey: {
        challenge: bufferSource(randomBytes(32)),
        allowCredentials: [{ id: bufferSource(fromBase64Url(stored)), type: "public-key" }],
        userVerification: "required",
        timeout: 60000,
      },
    });
    if (!credential) {
      return { ok: false, error: "Fingerprint or face was cancelled or refused." };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Fingerprint or face was cancelled or refused." };
  }
}
