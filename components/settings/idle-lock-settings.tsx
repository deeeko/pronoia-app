"use client";

import * as React from "react";
import { saveSettings } from "@/app/app/settings/actions";
import { useSaveStatus } from "@/components/join/save-status";
import { SettingsDeepLink } from "@/components/settings/settings-deep-link";
import { BackToSettings, SettingsCard, ToggleRow } from "@/components/settings/ui";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import {
  deviceCheckSupported,
  enrollDeviceCheck,
  readDeviceCredentialId,
  removeDeviceCredential,
} from "@/lib/device-lock";
import {
  IDLE_LOCK_MAX,
  IDLE_LOCK_MIN,
  IDLE_PIN_STORAGE_KEY,
  hashPin,
  isValidPin,
  verifyPin,
} from "@/lib/security";
import { cn } from "@/lib/utils";

type NoticeState = { kind: "saved" | "error"; message: string } | null;

const LABEL = "font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold";
const HINT = "text-[length:var(--t-small)] leading-[1.4] text-[var(--muted-foreground)]";

export function IdleLockSettings({
  initial,
  sample = false,
}: {
  initial: { idleLock: boolean; idleLockMinutes: number };
  sample?: boolean;
}) {
  const [enabled, setEnabled] = React.useState(initial.idleLock);
  const [minutes, setMinutes] = React.useState(String(initial.idleLockMinutes));
  const [savedMinutes, setSavedMinutes] = React.useState(initial.idleLockMinutes);
  const [hasPin, setHasPin] = React.useState(false);
  const [hasCredential, setHasCredential] = React.useState(false);
  const [supported, setSupported] = React.useState(false);
  const [notice, setNotice] = React.useState<NoticeState>(null);
  const [pinFormOpen, setPinFormOpen] = React.useState(false);
  const [currentPin, setCurrentPin] = React.useState("");
  const [newPin, setNewPin] = React.useState("");
  const [confirmPin, setConfirmPin] = React.useState("");
  const [pinError, setPinError] = React.useState<string | null>(null);
  const [offOpen, setOffOpen] = React.useState(false);
  const [offPin, setOffPin] = React.useState("");
  const [offError, setOffError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const { state, run } = useSaveStatus();

  React.useEffect(() => {
    if (sample) {
      setHasPin(true);
      setSupported(true);
      return;
    }
    try {
      setHasPin(Boolean(window.localStorage.getItem(IDLE_PIN_STORAGE_KEY)));
    } catch {
      setHasPin(false);
    }
    setHasCredential(Boolean(readDeviceCredentialId()));
    setSupported(deviceCheckSupported());
  }, [sample]);

  const savePatch = async (patch: Parameters<typeof saveSettings>[0]) =>
    run(() => (sample ? Promise.resolve({ ok: true as const }) : saveSettings(patch)));

  const changeEnabled = async (next: boolean) => {
    setNotice(null);
    if (!next) {
      setOffPin("");
      setOffError(null);
      setOffOpen(true);
      return;
    }
    if (!hasPin) {
      setNotice({ kind: "error", message: "Set a PIN first." });
      return;
    }
    setEnabled(true);
    const result = await savePatch({ idleLock: true });
    if (!result.ok) setEnabled(false);
  };

  const commitMinutes = async () => {
    setNotice(null);
    const value = Number(minutes.trim());
    if (!Number.isFinite(value) || value < IDLE_LOCK_MIN || value > IDLE_LOCK_MAX) {
      setNotice({ kind: "error", message: "Enter minutes from 1 to 120." });
      setMinutes(String(savedMinutes));
      return;
    }
    const rounded = Math.round(value);
    setMinutes(String(rounded));
    if (rounded === savedMinutes) return;
    const result = await savePatch({ idleLockMinutes: rounded });
    if (result.ok) setSavedMinutes(rounded);
    else setMinutes(String(savedMinutes));
  };

  const savePin = async () => {
    setPinError(null);
    if (!isValidPin(newPin)) {
      setPinError("Use 4 to 6 digits.");
      return;
    }
    if (newPin !== confirmPin) {
      setPinError("The two PINs do not match.");
      return;
    }
    if (sample) {
      setHasPin(true);
      setPinFormOpen(false);
      setCurrentPin("");
      setNewPin("");
      setConfirmPin("");
      void run(() => Promise.resolve({ ok: true as const }));
      return;
    }
    if (hasPin) {
      let stored: string | null = null;
      try {
        stored = window.localStorage.getItem(IDLE_PIN_STORAGE_KEY);
      } catch {
        stored = null;
      }
      if (!stored || !(await verifyPin(currentPin, stored))) {
        setPinError("That current PIN didn't work.");
        return;
      }
    }
    try {
      const hashed = await hashPin(newPin);
      window.localStorage.setItem(IDLE_PIN_STORAGE_KEY, hashed.stored);
      setHasPin(true);
      setPinFormOpen(false);
      setCurrentPin("");
      setNewPin("");
      setConfirmPin("");
      void run(() => Promise.resolve({ ok: true as const }));
    } catch {
      setPinError("The PIN couldn't be saved on this device.");
    }
  };

  const changeDeviceCheck = async (next: boolean) => {
    setNotice(null);
    if (sample) {
      setHasCredential(next);
      void run(() => Promise.resolve({ ok: true as const }));
      return;
    }
    if (!next) {
      removeDeviceCredential();
      setHasCredential(false);
      void run(() => Promise.resolve({ ok: true as const }));
      return;
    }
    setBusy(true);
    const result = await run(() => enrollDeviceCheck());
    setBusy(false);
    if (!result.ok) return;
    setHasCredential(true);
  };

  const turnOff = async () => {
    setOffError(null);
    if (!/^\d{4,6}$/.test(offPin)) {
      setOffError("Enter your PIN.");
      return;
    }
    if (sample) {
      setOffOpen(false);
      setEnabled(false);
      void run(() => Promise.resolve({ ok: true as const }));
      return;
    }
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(IDLE_PIN_STORAGE_KEY);
    } catch {
      stored = null;
    }
    if (!stored || !(await verifyPin(offPin, stored))) {
      setOffError("That PIN didn't work. Try again.");
      setOffPin("");
      return;
    }
    setBusy(true);
    const result = await savePatch({ idleLock: false });
    setBusy(false);
    if (!result.ok) {
      setOffError(result.error);
      return;
    }
    setOffOpen(false);
    setOffPin("");
    setEnabled(false);
  };

  return (
    <div className="mx-auto grid w-full max-w-[720px] gap-4 lg:gap-5">
      <BackToSettings />
      <SettingsDeepLink />
      <SettingsCard title="Idle lock" sample={sample} status={state}>
        <p className={HINT}>
          The idle lock is on this device only. Your PIN is stored as a salted hash on this device
          and is never sent anywhere.
        </p>

        <div id="switch" className="scroll-mt-24 mt-3">
          <ToggleRow
            label="Idle lock"
            hint={hasPin ? "Locks the app after the time below." : "Set a PIN below first."}
            checked={enabled}
            onChange={(next) => void changeEnabled(next)}
            disabled={!hasPin && !enabled}
          />
        </div>

        <div id="time" className="scroll-mt-24 mt-4 grid max-w-[240px] gap-1.5">
          <label htmlFor="idleMinutes" className={LABEL}>
            Lock after (minutes)
          </label>
          <Input
            id="idleMinutes"
            type="number"
            inputMode="numeric"
            min={IDLE_LOCK_MIN}
            max={IDLE_LOCK_MAX}
            value={minutes}
            onChange={(event) => setMinutes(event.target.value)}
            onBlur={() => void commitMinutes()}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void commitMinutes();
              }
            }}
          />
          <p className={HINT}>1 to 120 minutes. Default 5.</p>
        </div>

        <div id="pin" className="scroll-mt-24 mt-5 border-t border-[var(--border)] pt-4">
          <h3 className={LABEL}>PIN</h3>
          {hasPin && !pinFormOpen ? (
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <p className={HINT}>A PIN is set on this device.</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setPinError(null);
                  setPinFormOpen(true);
                }}
              >
                Change PIN
              </Button>
            </div>
          ) : (
            <div className="mt-2 grid gap-3">
              {hasPin ? (
                <div className="grid gap-1.5">
                  <label htmlFor="currentPin" className={HINT}>
                    Current PIN
                  </label>
                  <Input
                    id="currentPin"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={currentPin}
                    onChange={(event) =>
                      setCurrentPin(event.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                  />
                </div>
              ) : null}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="grid gap-1.5">
                  <label htmlFor="newPin" className={HINT}>
                    New PIN (4 to 6 digits)
                  </label>
                  <Input
                    id="newPin"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={newPin}
                    onChange={(event) =>
                      setNewPin(event.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                  />
                </div>
                <div className="grid gap-1.5">
                  <label htmlFor="confirmPin" className={HINT}>
                    Confirm new PIN
                  </label>
                  <Input
                    id="confirmPin"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={confirmPin}
                    onChange={(event) =>
                      setConfirmPin(event.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                  />
                </div>
              </div>
              {pinError ? <Notice kind="error">{pinError}</Notice> : null}
              <div className="flex flex-wrap gap-2.5">
                <Button type="button" onClick={() => void savePin()}>
                  {hasPin ? "Save new PIN" : "Set PIN"}
                </Button>
                {hasPin ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setPinFormOpen(false);
                      setPinError(null);
                      setCurrentPin("");
                      setNewPin("");
                      setConfirmPin("");
                    }}
                  >
                    Cancel
                  </Button>
                ) : null}
              </div>
            </div>
          )}
        </div>

        {supported || sample ? (
          <div className="mt-5 border-t border-[var(--border)] pt-4">
            <ToggleRow
              label="Use fingerprint or face on this device"
              hint="Uses your device's own check. It stays on this device."
              checked={hasCredential}
              onChange={(next) => void changeDeviceCheck(next)}
              disabled={busy}
            />
          </div>
        ) : null}

        {notice ? (
          <Notice
            kind={notice.kind}
            className="mt-3"
            role={notice.kind === "error" ? "alert" : "status"}
          >
            {notice.message}
          </Notice>
        ) : null}
      </SettingsCard>

      <Dialog open={offOpen} onOpenChange={setOffOpen}>
        <DialogPopup>
          <div className="sheet-box">
            <DialogTitle className="text-[length:var(--t-section)]">
              Turn off the idle lock?
            </DialogTitle>
            <DialogDescription>Enter your PIN first.</DialogDescription>
            <div className="mt-3 grid gap-1.5">
              <label htmlFor="offPin" className={HINT}>
                PIN
              </label>
              <Input
                id="offPin"
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={offPin}
                onChange={(event) => {
                  setOffPin(event.target.value.replace(/\D/g, "").slice(0, 6));
                  if (offError) setOffError(null);
                }}
                autoFocus
              />
            </div>
            {offError ? (
              <Notice kind="error" className="mt-3">
                {offError}
              </Notice>
            ) : null}
            <div className="mt-4 grid gap-2 min-[420px]:grid-cols-2">
              <Button
                type="button"
                variant="destructive"
                onClick={() => void turnOff()}
                disabled={busy}
              >
                {busy ? "Turning off..." : "Turn off"}
              </Button>
              <DialogClose className={cn(buttonVariants({ variant: "outline" }), "w-full")}>
                Cancel
              </DialogClose>
            </div>
          </div>
        </DialogPopup>
      </Dialog>
    </div>
  );
}
