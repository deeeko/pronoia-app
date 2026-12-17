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
        result = { ok: false, error: "That wasn't saved. Check your connection and try again." };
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
  return (
    <p
      aria-live="polite"
      className={`flex min-h-6 items-center gap-1.5 text-[length:var(--t-small)] ${className ?? ""}`}
    >
      {state.kind === "saved" ? (
        <>
          <Check aria-hidden="true" className="size-4 text-[var(--health)]" strokeWidth={3} />
          <span className="text-[var(--muted-foreground)]">Saved just now</span>
        </>
      ) : null}
      {state.kind === "saving" ? <span className="text-[var(--muted-foreground)]">Saving…</span> : null}
      {state.kind === "error" ? <ErrorText>{state.message}</ErrorText> : null}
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
