"use client";

import * as React from "react";
import {
  recordTwoStepOn,
  regenerateRecoveryCodes,
  turnOffTwoStep,
} from "@/app/app/settings/security-actions";
import { type SaveState } from "@/components/join/save-status";
import { SettingsDeepLink } from "@/components/settings/settings-deep-link";
import { BackToSettings, SettingsCard } from "@/components/settings/ui";
import { Button, buttonVariants } from "@/components/ui/button";
import { CodeEntry } from "@/components/ui/code-entry";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { Notice } from "@/components/ui/notice";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export type TwoStepInitial = {
  enabled: boolean;
  factor: { friendlyName: string; createdAt: string } | null;
  recoveryTotal: number;
  recoveryRemaining: number;
};

type EnrollState = {
  factorId: string;
  qrCode: string;
  secret: string;
};

type NoticeState = { kind: "saved" | "error"; message: string } | null;

function qrImageSrc(qr: string): string {
  if (qr.startsWith("data:")) return qr;
  const value = qr.trim().startsWith("<svg") ? encodeURIComponent(qr) : qr;
  return `data:image/svg+xml;utf-8,${value}`;
}

export function TwoStepSettings({
  initial,
  sample = false,
  sampleCodes,
}: {
  initial: TwoStepInitial;
  sample?: boolean;
  sampleCodes?: string[];
}) {
  const [enabled, setEnabled] = React.useState(initial.enabled);
  const [factor, setFactor] = React.useState(initial.factor);
  const [summary, setSummary] = React.useState({
    total: initial.recoveryTotal,
    remaining: initial.recoveryRemaining,
  });
  const [enroll, setEnroll] = React.useState<EnrollState | null>(null);
  const [code, setCode] = React.useState("");
  const [codes, setCodes] = React.useState<string[] | null>(sampleCodes ?? null);
  const [busy, setBusy] = React.useState(false);
  const [notice, setNotice] = React.useState<NoticeState>(null);
  const [regenOpen, setRegenOpen] = React.useState(false);
  const [regenBusy, setRegenBusy] = React.useState(false);
  const [regenError, setRegenError] = React.useState<string | null>(null);
  const [offOpen, setOffOpen] = React.useState(false);
  const [offCode, setOffCode] = React.useState("");
  const [offBusy, setOffBusy] = React.useState(false);
  const [offError, setOffError] = React.useState<string | null>(null);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => setMounted(true), []);

  const status: SaveState =
    busy || regenBusy || offBusy
      ? { kind: "saving" }
      : notice
        ? notice.kind === "saved"
          ? { kind: "saved" }
          : { kind: "error", message: notice.message }
        : { kind: "idle" };

  const factorDate = factor
    ? new Date(factor.createdAt).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
        ...(mounted ? {} : { timeZone: "UTC" }),
      })
    : "";

  const startEnroll = async () => {
    setNotice(null);
    if (sample) {
      setNotice({ kind: "saved", message: "Sample preview. Nothing was changed." });
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "Pronoia authenticator",
      });
      if (error || !data || !("totp" in data)) {
        setNotice({
          kind: "error",
          message: "Two-step couldn't start. Check your connection and try again.",
        });
        return;
      }
      setEnroll({
        factorId: data.id,
        qrCode: data.totp.qr_code,
        secret: data.totp.secret,
      });
      setCode("");
    } catch {
      setNotice({
        kind: "error",
        message: "Two-step couldn't start. Check your connection and try again.",
      });
    } finally {
      setBusy(false);
    }
  };

  const verifyEnroll = async (value: string) => {
    if (!enroll || busy) return;
    setNotice(null);
    if (sample) {
      setNotice({ kind: "saved", message: "Sample preview. Nothing was changed." });
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId: enroll.factorId,
        code: value,
      });
      if (error) {
        setNotice({
          kind: "error",
          message: "That code didn't work. Check the code and try again.",
        });
        setCode("");
        return;
      }
      const result = await recordTwoStepOn();
      if (!result.ok) {
        setNotice({ kind: "error", message: result.error });
        return;
      }
      setEnabled(true);
      setFactor({ friendlyName: "Pronoia authenticator", createdAt: new Date().toISOString() });
      setSummary({ total: result.codes.length, remaining: result.codes.length });
      setCodes(result.codes);
      setEnroll(null);
      setNotice({
        kind: "saved",
        message: "Two-step is on. Save your recovery codes now.",
      });
    } catch {
      setNotice({
        kind: "error",
        message: "Two-step couldn't be turned on. Check your connection and try again.",
      });
    } finally {
      setBusy(false);
    }
  };

  const downloadCodes = () => {
    if (!codes) return;
    const text = [
      "Pronoia recovery codes",
      "Each code works once. Store them somewhere safe.",
      "They will not be shown again.",
      "",
      ...codes,
      "",
    ].join("\n");
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "pronoia-recovery-codes.txt";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const handleRegenerate = async () => {
    setRegenError(null);
    if (sample) {
      setRegenOpen(false);
      setNotice({ kind: "saved", message: "Sample preview. Nothing was changed." });
      return;
    }
    setRegenBusy(true);
    try {
      const result = await regenerateRecoveryCodes();
      if (!result.ok) {
        setRegenError(result.error);
        return;
      }
      setRegenOpen(false);
      setSummary({ total: result.codes.length, remaining: result.codes.length });
      setCodes(result.codes);
      setNotice({
        kind: "saved",
        message: "New recovery codes made. Old codes no longer work.",
      });
    } catch {
      setRegenError("New recovery codes weren't made. Check your connection and try again.");
    } finally {
      setRegenBusy(false);
    }
  };

  const handleTurnOff = async () => {
    setOffError(null);
    if (offCode.length !== 6) {
      setOffError("Enter the six-digit code from your authenticator app.");
      return;
    }
    if (sample) {
      setOffOpen(false);
      setNotice({ kind: "saved", message: "Sample preview. Nothing was changed." });
      return;
    }
    setOffBusy(true);
    try {
      const result = await turnOffTwoStep(offCode);
      if (!result.ok) {
        setOffError(result.error);
        return;
      }
      setOffOpen(false);
      setOffCode("");
      setEnabled(false);
      setFactor(null);
      setCodes(null);
      setSummary({ total: 0, remaining: 0 });
      setNotice({ kind: "saved", message: "Two-step is off." });
    } catch {
      setOffError("Two-step couldn't be turned off. Check your connection and try again.");
    } finally {
      setOffBusy(false);
    }
  };

  return (
    <div className="mx-auto grid w-full max-w-[720px] gap-4 lg:gap-5">
      <BackToSettings />
      <SettingsDeepLink />
      <SettingsCard title="Two-step verification" sample={sample} status={status}>
        {!enabled ? (
          <div id="turn-on" className="scroll-mt-24">
            {enroll ? (
              <div className="grid gap-4">
                <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                  Scan this QR code with an authenticator app, or type the secret in. Then enter the
                  six-digit code it shows.
                </p>
                <div className="flex justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={qrImageSrc(enroll.qrCode)}
                    alt="QR code for your authenticator app"
                    className="size-48 rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--surface)] p-2"
                  />
                </div>
                <div className="grid gap-1.5">
                  <span className="font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold">
                    Secret key
                  </span>
                  <code className="num block break-all rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[length:var(--base)] font-medium">
                    {enroll.secret}
                  </code>
                </div>
                <CodeEntry
                  label="Six-digit code"
                  hint="Enter the code from your authenticator app."
                  value={code}
                  onChange={(value) => {
                    setCode(value);
                    if (notice?.kind === "error") setNotice(null);
                  }}
                  onComplete={(value) => void verifyEnroll(value)}
                  disabled={busy}
                  autoFocus
                />
                <div className="flex flex-wrap gap-2.5">
                  <Button
                    type="button"
                    onClick={() => void verifyEnroll(code)}
                    disabled={busy || code.length !== 6}
                  >
                    {busy ? "Checking..." : "Turn on two-step"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setEnroll(null);
                      setCode("");
                    }}
                    disabled={busy}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div className="grid gap-3">
                <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                  Two-step adds a six-digit code from an authenticator app when you sign in.
                </p>
                <div>
                  <Button type="button" onClick={() => void startEnroll()} disabled={busy}>
                    {busy ? "Starting..." : "Turn on two-step"}
                  </Button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="grid gap-4">
            <div
              id="turn-on"
              className="scroll-mt-24 rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--bg)] p-4"
            >
              <p className="font-[family-name:var(--fh)] font-extrabold">Two-step is on</p>
              {factor ? (
                <p className="mt-1 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                  {factor.friendlyName} · added {factorDate}
                </p>
              ) : null}
              <p className="mt-2 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                Recovery codes: <span className="num">{summary.remaining}</span> of{" "}
                <span className="num">{summary.total}</span> unused.
              </p>
            </div>

            <div id="recovery-codes" className="scroll-mt-24 grid gap-3">
              {codes ? (
                <div className="rounded-[var(--r-btn)] border-l-4 border-[var(--text)] bg-[var(--leaf-tint)] p-4">
                  <p className="font-[family-name:var(--fh)] font-extrabold">
                    Save these recovery codes now
                  </p>
                  <p className="mt-1 text-[length:var(--t-small)] text-[var(--primary)]">
                    Each code works once. They will not be shown again.
                  </p>
                  <ul className="mt-3 grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
                    {codes.map((item) => (
                      <li key={item}>
                        <code className="num block rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[length:var(--base)] font-medium [font-feature-settings:'zero'_1]">
                          {item}
                        </code>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 flex flex-wrap gap-2.5">
                    <Button type="button" variant="outline" size="sm" onClick={downloadCodes}>
                      Download codes
                    </Button>
                    <Button
                      type="button"
                      variant="quiet"
                      size="sm"
                      onClick={() => setCodes(null)}
                    >
                      I have saved them
                    </Button>
                  </div>
                </div>
              ) : null}

              <div className="flex flex-wrap gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setRegenError(null);
                    setRegenOpen(true);
                  }}
                >
                  Make new recovery codes
                </Button>
                <div id="turn-off" className="scroll-mt-24">
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => {
                      setOffCode("");
                      setOffError(null);
                      setOffOpen(true);
                    }}
                  >
                    Turn off two-step
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </SettingsCard>

      <Dialog open={regenOpen} onOpenChange={setRegenOpen}>
        <DialogPopup>
          <div className="sheet-box">
            <DialogTitle className="text-[length:var(--t-section)]">
              Make new recovery codes?
            </DialogTitle>
            <DialogDescription>
              Old recovery codes stop working. New codes are shown once, so save them before you
              leave.
            </DialogDescription>
            {regenError ? (
              <Notice kind="error" className="mt-3">
                {regenError}
              </Notice>
            ) : null}
            <div className="mt-4 grid gap-2 min-[420px]:grid-cols-2">
              <Button
                type="button"
                onClick={() => void handleRegenerate()}
                disabled={regenBusy}
              >
                {regenBusy ? "Making codes..." : "Make new codes"}
              </Button>
              <DialogClose className={cn(buttonVariants({ variant: "outline" }), "w-full")}>
                Cancel
              </DialogClose>
            </div>
          </div>
        </DialogPopup>
      </Dialog>

      <Dialog open={offOpen} onOpenChange={setOffOpen}>
        <DialogPopup>
          <div className="sheet-box">
            <DialogTitle className="text-[length:var(--t-section)]">
              Turn off two-step?
            </DialogTitle>
            <DialogDescription>
              Enter a current six-digit code from your authenticator app first. Recovery codes stop
              working too.
            </DialogDescription>
            <div className="mt-3">
              <CodeEntry
                label="Current six-digit code"
                value={offCode}
                onChange={(value) => {
                  setOffCode(value);
                  if (offError) setOffError(null);
                }}
                error={offError ?? undefined}
                disabled={offBusy}
                autoFocus
              />
            </div>
            <div className="mt-4 grid gap-2 min-[420px]:grid-cols-2">
              <Button
                type="button"
                variant="destructive"
                onClick={() => void handleTurnOff()}
                disabled={offBusy || offCode.length !== 6}
              >
                {offBusy ? "Turning off..." : "Turn off two-step"}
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
