"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { ErrorText } from "@/components/join/save-status";
import {
  centreSquareCrop,
  MAX_PROFILE_PHOTO_UPLOAD_BYTES,
  PROFILE_PHOTO_ERRORS,
  PROFILE_PHOTO_PREFIX,
  PROFILE_PHOTO_QUALITY,
  PROFILE_PHOTO_SIZE,
  type ProfilePhotoResult,
} from "@/lib/profile-photo";
import { cn } from "@/lib/utils";

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]";

const AVATAR_SIZES = {
  sm: "size-12 text-[length:var(--t-card)]",
  md: "size-20 text-[length:var(--t-section)]",
  lg: "size-24 text-[length:var(--t-title)]",
} as const;

function initialForName(name: string | null | undefined): string {
  const first = (name ?? "").trim().split(/\s+/)[0] ?? "";
  return first ? first.charAt(0).toUpperCase() : "?";
}

export function ProfilePhotoAvatar({
  photoUrl,
  name,
  alt = "",
  size = "md",
  className,
}: {
  photoUrl: string | null | undefined;
  name?: string | null;
  alt?: string;
  size?: keyof typeof AVATAR_SIZES;
  className?: string;
}) {
  const url = photoUrl?.trim() || null;
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[var(--border)] bg-[var(--sea-tint)] text-[var(--primary)]",
        AVATAR_SIZES[size],
        className,
      )}
    >
      {url ? (
        // The photo is the only colour outside the palette.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt={alt}
          width={PROFILE_PHOTO_SIZE}
          height={PROFILE_PHOTO_SIZE}
          referrerPolicy="no-referrer"
          className="size-full object-cover"
        />
      ) : (
        <span aria-hidden="true" className="font-[family-name:var(--fh)] leading-none font-extrabold">
          {initialForName(name)}
        </span>
      )}
    </span>
  );
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("image"));
    image.src = src;
  });
}

async function preparePhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const image = await loadImage(url);
    const crop = centreSquareCrop(image.naturalWidth, image.naturalHeight);
    if (crop.size <= 0) throw new Error("crop");
    const canvas = document.createElement("canvas");
    canvas.width = PROFILE_PHOTO_SIZE;
    canvas.height = PROFILE_PHOTO_SIZE;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas");
    ctx.drawImage(
      image,
      crop.sx,
      crop.sy,
      crop.size,
      crop.size,
      0,
      0,
      PROFILE_PHOTO_SIZE,
      PROFILE_PHOTO_SIZE,
    );
    const dataUrl = canvas.toDataURL("image/jpeg", PROFILE_PHOTO_QUALITY);
    if (!dataUrl.startsWith(PROFILE_PHOTO_PREFIX)) throw new Error("jpeg");
    return dataUrl;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function ProfilePhotoPicker({
  photoUrl,
  name,
  helper,
  savePhoto,
  removePhoto,
  previewPhotoUrl = null,
  className,
}: {
  photoUrl: string | null;
  name?: string | null;
  helper?: string;
  savePhoto: (dataUrl: string) => Promise<ProfilePhotoResult>;
  removePhoto: () => Promise<ProfilePhotoResult>;
  /** Preview-only initial preview state; not used on real screens. */
  previewPhotoUrl?: string | null;
  className?: string;
}) {
  const [current, setCurrent] = React.useState<string | null>(photoUrl);
  const [pending, setPending] = React.useState<string | null>(previewPhotoUrl);
  const [busy, setBusy] = React.useState<"choose" | "save" | "remove" | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const shown = pending ?? current;
  const hasCustomPhoto = Boolean(current?.startsWith(PROFILE_PHOTO_PREFIX));

  const chooseFile = () => {
    if (busy) return;
    setError(null);
    inputRef.current?.click();
  };

  const handleFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError(null);
    if (!file.type.startsWith("image/") || file.size > MAX_PROFILE_PHOTO_UPLOAD_BYTES) {
      setError(PROFILE_PHOTO_ERRORS.upload);
      return;
    }
    setBusy("choose");
    try {
      const dataUrl = await preparePhoto(file);
      setPending(dataUrl);
    } catch {
      setError(PROFILE_PHOTO_ERRORS.canvas);
    } finally {
      setBusy(null);
    }
  };

  const save = async () => {
    if (!pending || busy) return;
    setBusy("save");
    setError(null);
    try {
      const result = await savePhoto(pending);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setCurrent(result.photoUrl ?? pending);
      setPending(null);
    } catch {
      setError("That wasn't saved. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  };

  const cancel = () => {
    setPending(null);
    setError(null);
  };

  const remove = async () => {
    if (busy) return;
    setBusy("remove");
    setError(null);
    try {
      const result = await removePhoto();
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setCurrent(result.photoUrl);
      setPending(null);
    } catch {
      setError("That wasn't saved. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className={cn("grid gap-2", className)}>
      <div className="flex flex-wrap items-center gap-4">
        <div className="relative shrink-0">
          <ProfilePhotoAvatar
            photoUrl={shown}
            name={name}
            alt={shown ? "Your photo" : ""}
            size="md"
          />
          <button
            type="button"
            onClick={chooseFile}
            disabled={busy !== null}
            aria-label={shown ? "Change photo" : "Add a photo"}
            aria-busy={busy === "choose" || undefined}
            className={cn(
              "absolute -right-1 -bottom-1 flex size-12 items-center justify-center rounded-full bg-[var(--primary)] text-[var(--surface)] ring-2 ring-[var(--surface)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100 disabled:opacity-60",
              FOCUS,
            )}
          >
            <Plus aria-hidden="true" className="size-5" strokeWidth={3} />
          </button>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            tabIndex={-1}
            aria-hidden="true"
            className="sr-only"
            onChange={(event) => void handleFile(event)}
          />
        </div>
        {helper ? (
          <p className="min-w-0 flex-1 text-[length:var(--t-small)] leading-[1.4] text-[var(--muted-foreground)]">
            {helper}
          </p>
        ) : null}
      </div>

      {pending ? (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void save()}
            disabled={busy !== null}
            className={cn(
              "inline-flex min-h-11 items-center justify-center rounded-[var(--r-btn)] bg-[var(--primary)] px-4 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--surface)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100 disabled:opacity-60",
              FOCUS,
            )}
          >
            {busy === "save" ? "Saving…" : "Save photo"}
          </button>
          <button
            type="button"
            onClick={cancel}
            disabled={busy !== null}
            className={cn(
              "inline-flex min-h-11 items-center justify-center rounded-[var(--r-btn)] border-[1.5px] border-[var(--input)] bg-[var(--surface)] px-4 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100 disabled:opacity-60",
              FOCUS,
            )}
          >
            Cancel
          </button>
        </div>
      ) : hasCustomPhoto ? (
        <button
          type="button"
          onClick={() => void remove()}
          disabled={busy !== null}
          className={cn(
            "inline-flex min-h-11 items-center justify-self-start font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline decoration-2 underline-offset-4 hover:decoration-[var(--health)] disabled:opacity-60",
            FOCUS,
          )}
        >
          {busy === "remove" ? "Removing…" : "Remove photo"}
        </button>
      ) : null}

      {error ? (
        <p role="alert" className="text-[length:var(--t-small)]">
          <ErrorText>{error}</ErrorText>
        </p>
      ) : null}
    </div>
  );
}
