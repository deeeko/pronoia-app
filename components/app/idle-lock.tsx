"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { verifyDeviceCheck } from "@/lib/device-lock";
import {
  IDLE_PIN_STORAGE_KEY,
  IDLE_WEBAUTHN_STORAGE_KEY,
  idleExpired,
  verifyPinWithUpgrade,
} from "@/lib/security";

export function IdleLock({
  enabled,
  minutes,
  localNumber,
}: {
  enabled: boolean;
  minutes: number;
  localNumber: string;
}) {
  const pathname = usePathname() ?? "/app";
  const [locked, setLocked] = React.useState(false);
  const [pin, setPin] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [hasPin, setHasPin] = React.useState(false);
  const [hasCredential, setHasCredential] = React.useState(false);
  const lastActivityRef = React.useRef(Date.now());

  const exempt =
    pathname.startsWith("/app/emergency") ||
    pathname.startsWith("/app/two-step") ||
    pathname.startsWith("/app/card");

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      setHasPin(Boolean(window.localStorage.getItem(IDLE_PIN_STORAGE_KEY)));
      setHasCredential(Boolean(window.localStorage.getItem(IDLE_WEBAUTHN_STORAGE_KEY)));
    } catch {
      setHasPin(false);
      setHasCredential(false);
    }
  }, [enabled]);

  React.useEffect(() => {
    if (!enabled || exempt || (!hasPin && !hasCredential)) {
      setLocked(false);
      return;
    }
    lastActivityRef.current = Date.now();

    const touch = () => {
      lastActivityRef.current = Date.now();
    };
    const events: (keyof WindowEventMap)[] = [
      "pointerdown",
      "keydown",
      "touchstart",
      "scroll",
      "mousemove",
    ];
    events.forEach((event) => window.addEventListener(event, touch, { passive: true }));

    const check = () => {
      if (!locked && idleExpired(lastActivityRef.current, Date.now(), minutes)) {
        setLocked(true);
        setPin("");
        setError(null);
      }
    };
    const interval = window.setInterval(check, 5000);
    const onVisible = () => {
      if (document.visibilityState === "visible") check();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      events.forEach((event) => window.removeEventListener(event, touch));
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [enabled, exempt, hasPin, hasCredential, locked, minutes]);

  const unlockWithPin = async () => {
    setError(null);
    if (!/^\d{4,6}$/.test(pin)) {
      setError("Enter your 4 to 6 digit PIN.");
      return;
    }
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(IDLE_PIN_STORAGE_KEY);
    } catch {
      stored = null;
    }
    if (!stored) {
      setError("No PIN is set on this device.");
      return;
    }
    setBusy(true);
    const result = await verifyPinWithUpgrade(pin, stored);
    setBusy(false);
    if (!result.ok) {
      setError("That PIN didn't work. Try again.");
      setPin("");
      return;
    }
    if (result.upgraded) {
      try {
        window.localStorage.setItem(IDLE_PIN_STORAGE_KEY, result.upgraded);
      } catch {
        // The old hash still works; upgrade can try again next unlock.
      }
    }
    lastActivityRef.current = Date.now();
    setLocked(false);
    setPin("");
  };

  const unlockWithDevice = async () => {
    setError(null);
    setBusy(true);
    const result = await verifyDeviceCheck();
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    lastActivityRef.current = Date.now();
    setLocked(false);
  };

  if (!locked) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="idleLockTitle"
      className="fixed inset-0 z-[110] grid place-items-center bg-[var(--bg)] px-4 py-6 text-[var(--primary)]"
    >
      <div className="grid w-full max-w-[420px] gap-4 rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-5">
        <div>
          <h2
            id="idleLockTitle"
            className="font-[family-name:var(--fh)] text-[length:var(--t-section)] font-extrabold"
          >
            Locked
          </h2>
          <p className="mt-1 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
            Unlock to continue.
          </p>
        </div>

        {hasPin ? (
          <div className="grid gap-2">
            <label
              htmlFor="idleLockPin"
              className="font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold"
            >
              PIN
            </label>
            <Input
              id="idleLockPin"
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={pin}
              onChange={(event) => {
                setPin(event.target.value.replace(/\D/g, "").slice(0, 6));
                if (error) setError(null);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") void unlockWithPin();
              }}
              autoFocus
            />
            <Button type="button" onClick={() => void unlockWithPin()} disabled={busy}>
              {busy ? "Checking..." : "Unlock"}
            </Button>
          </div>
        ) : null}

        {hasCredential ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => void unlockWithDevice()}
            disabled={busy}
          >
            Use fingerprint or face
          </Button>
        ) : null}

        {error ? <Notice kind="error">{error}</Notice> : null}

        <Link
          href="/app/emergency"
          className="flex min-h-12 items-center justify-center gap-2 rounded-[var(--r-btn)] bg-[var(--emergency)] px-4 font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold text-[var(--emergency-foreground)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
        >
          Emergency
          <span className="num rounded-[6px] bg-[var(--emergency-pressed)] px-1.5 py-1 text-[13px] leading-none font-medium">
            {localNumber}
          </span>
        </Link>
      </div>
    </div>
  );
}
