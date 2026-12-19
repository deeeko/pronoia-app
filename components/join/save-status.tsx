"use client";

import * as React from "react";
import { Check } from "lucide-react";
import type { SaveResult } from "@/app/join/actions";

/*
 * Saved as you go: each answer calls a save, and one quiet line says how the last
 * one went ("Saved just now", or what went wrong in words). Only the newest save
 * may change the line, so a slow older answer never overwrites a newer one.
 */
export type SaveState =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved" }
  | { kind: "error"; message: string };

export function useSaveStatus() {
  const [state, setState] = React.useState<SaveState>({ kind: "idle" });
  const latest = React.useRef(0);

  const run = React.useCallback(
    async <T extends SaveResult>(save: () => Promise<T>): Promise<T | { ok: false; error: string }> => {
      const id = ++latest.current;
      setState({ kind: "saving" });
      let result: T | { ok: false; error: string };
      try {
        result = await save();
      } catch {
        result = { ok: false, error: "Not saved. Check your connection." };
      }
      if (id === latest.current) {
        setState(result.ok ? { kind: "saved" } : { kind: "error", message: result.error });
      }
      return result;
    },
    [],
  );

  return { state, run };
}

export function SaveStatus({ state, className }: { state: SaveState; className?: string }) {
  const [shown, setShown] = React.useState(true);

  React.useEffect(() => {
    if (state.kind !== "saved") {
      setShown(true);
      return;
    }
    setShown(true);
    const timer = window.setTimeout(() => setShown(false), 2000);
    return () => window.clearTimeout(timer);
  }, [state]);

  const visible =
    state.kind === "saving" ||
    state.kind === "error" ||
    (state.kind === "saved" && shown);
  const errorText =
    state.kind === "error"
      ? /check your connection/i.test(state.message)
        ? "Not saved. Check your connection."
        : state.message
      : "";

  return (
    <p
      aria-live="polite"
      aria-atomic="true"
      className={`flex min-h-9 items-center ${className ?? ""}`}
    >
      {state.kind !== "idle" ? (
        <span
          className={`inline-flex min-h-6 max-w-full items-center gap-1.5 rounded-full border px-2 py-0.5 text-center text-[13px] leading-none font-bold transition-opacity duration-300 ${
            visible ? "opacity-100" : "opacity-0"
          } ${
            state.kind === "saved"
              ? "border-[var(--border)] bg-[var(--leaf-tint)] text-[var(--primary)]"
              : state.kind === "error"
                ? "border-[var(--border)] bg-[var(--red-tint)] text-[var(--primary)]"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted-foreground)]"
          }`}
        >
          {state.kind === "saved" ? (
            <Check
              aria-hidden="true"
              className="size-4 shrink-0 text-[var(--health)]"
              strokeWidth={3}
            />
          ) : null}
          {state.kind === "saved"
            ? "Saved"
            : state.kind === "saving"
              ? "Saving..."
              : errorText}
        </span>
      ) : null}
    </p>
  );
}

/* An error in words: --text, bold, with a red icon (red is never text on the page). */
export function ErrorText({ children, id }: { children: React.ReactNode; id?: string }) {
  return (
    <span id={id} className="inline-flex items-start gap-1.5 font-bold text-[var(--primary)]">
      <svg viewBox="0 0 20 20" aria-hidden="true" className="mt-[3px] size-4 shrink-0">
        <circle cx="10" cy="10" r="9" fill="var(--destructive)" />
        <path d="M10 5v6M10 14v.5" stroke="var(--emergency-foreground)" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <span>{children}</span>
    </span>
  );
}
