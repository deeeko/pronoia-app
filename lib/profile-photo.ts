/*
 * Profile photo rules, shared by the browser picker and the server action.
 * The browser crops to a centred square and saves a small JPEG data URL; the
 * server checks the same prefix and size before writing identities.photo_url.
 */

export const PROFILE_PHOTO_PREFIX = "data:image/jpeg;base64,";
export const PROFILE_PHOTO_SIZE = 256;
export const PROFILE_PHOTO_QUALITY = 0.82;
export const MAX_PROFILE_PHOTO_UPLOAD_BYTES = 10 * 1024 * 1024;
export const MAX_PROFILE_PHOTO_BYTES = 120 * 1024;

export const PROFILE_PHOTO_ERRORS = {
  upload: "Choose an image under 10 MB.",
  prefix: "That photo isn't a JPEG. Choose another image.",
  size: "The photo is over 120 KB. Choose a smaller image.",
  malformed: "That photo is damaged. Choose another image.",
  canvas: "That photo couldn't be prepared. Try another one.",
} as const;

export type ProfilePhotoResult =
  | { ok: true; photoUrl: string | null }
  | { ok: false; error: string };

export type PhotoDataUrlResult =
  | { ok: true; dataUrl: string; bytes: number }
  | { ok: false; error: string };

export type SquareCrop = { sx: number; sy: number; size: number };

/* The largest centred square inside an image of this width and height. */
export function centreSquareCrop(width: number, height: number): SquareCrop {
  const w = Number.isFinite(width) ? Math.max(0, Math.floor(width)) : 0;
  const h = Number.isFinite(height) ? Math.max(0, Math.floor(height)) : 0;
  const size = Math.min(w, h);
  if (size <= 0) return { sx: 0, sy: 0, size: 0 };
  return {
    sx: Math.floor((w - size) / 2),
    sy: Math.floor((h - size) / 2),
    size,
  };
}

/* The server-side guard for identities.photo_url. */
export function validateProfilePhotoDataUrl(value: unknown): PhotoDataUrlResult {
  if (typeof value !== "string" || !value.startsWith(PROFILE_PHOTO_PREFIX)) {
    return { ok: false, error: PROFILE_PHOTO_ERRORS.prefix };
  }

  const base64 = value.slice(PROFILE_PHOTO_PREFIX.length);
  if (!base64 || base64.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) {
    return { ok: false, error: PROFILE_PHOTO_ERRORS.malformed };
  }

  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  const bytes = (base64.length * 3) / 4 - padding;
  if (!Number.isInteger(bytes) || bytes < 1) {
    return { ok: false, error: PROFILE_PHOTO_ERRORS.malformed };
  }
  if (bytes >= MAX_PROFILE_PHOTO_BYTES) {
    return { ok: false, error: PROFILE_PHOTO_ERRORS.size };
  }

  return { ok: true, dataUrl: value, bytes };
}

/* The Google account photo kept in the sign-in metadata, used by Remove photo. */
export function googlePhotoFromMetadata(metadata: unknown): string | null {
  if (!metadata || typeof metadata !== "object") return null;
  const row = metadata as Record<string, unknown>;
  const raw =
    typeof row.avatar_url === "string"
      ? row.avatar_url
      : typeof row.picture === "string"
        ? row.picture
        : null;
  const url = raw?.trim();
  if (!url || !/^https?:\/\//i.test(url)) return null;
  return url;
}
