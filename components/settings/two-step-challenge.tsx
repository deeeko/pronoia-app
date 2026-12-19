"use client";

import * as React from "react";
import { turnOffTwoStep, useRecoveryCode } from "@/app/app/settings/security-actions";
import { SignOutButton } from "@/components/public/sign-out-button";
import { Button } from "@/components/ui/button";
import { CodeEntry } from "@/components/ui/code-entry";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { createClient } from "@/lib/supabase/client";

export function TwoStepChallenge({
  factorId,
  friendlyName,
}: {
  factorId: string;
  friendlyName: string;
}) {
  const [mode, setMode] = React.useState<"authenticator" | "recovery">("authenticator");
  const [code, setCode] = React.useState("");
  const [recovery, setRecovery] = React.useState("");
  const [recoveryAccepted, setRecoveryAccepted] = React.useState(false);
  const [offCode, setOffCode] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [offError, setOffError] = React.useState<string | null>(null);

  const verifyTotp = async (value: string) => {
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const supabase = createClient();
      const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({
        factorId,
        code: value,
      });
      if (verifyError) {
        setError("That code didn't work. Check the code and try again.");
        setCode("");
        return;
      }
      window.location.assign("/app");
    } catch {
      setError("That code couldn't be checked. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const submitRecovery = async () => {
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const result = await useRecoveryCode(recovery);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setRecoveryAccepted(true);
    } catch {
      setError("That recovery code couldn't be checked. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const turnOffAndContinue = async () => {
    if (busy) return;
    setOffError(null);
    if (offCode.length !== 6) {
      setOffError("Enter the six-digit code from your authenticator app.");
      return;
    }
    setBusy(true);
    try {
      const result = await turnOffTwoStep(offCode);
      if (!result.ok) {
        setOffError(result.error);
        return;
      }
      window.location.assign("/app");
    } catch {
      setOffError("Two-step couldn't be turned off. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mx-auto grid w-full max-w-[480px] gap-4 rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-5">
      <div>
        <h2 className="font-[family-name:var(--fh)] text-[length:var(--t-section)] font-extrabold">
          Finish two-step sign-in
        </h2>
        <p className="mt-2 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
          Use {friendlyName} to finish signing in.
        </p>
      </div>

      {recoveryAccepted ? (
        <div className="grid gap-4">
          <Notice kind="warning">
            Recovery code accepted and marked used. Supabase MFA cannot finish sign-in from a
            recovery code, so this browser is still at the first step. Turn two-step off with a
            fresh six-digit code from your authenticator, or sign out.
          </Notice>
          <CodeEntry
            label="Fresh six-digit code"
            hint="Enter a current code from your authenticator app to turn two-step off."
            value={offCode}
            onChange={(value) => {
              setOffCode(value);
              if (offError) setOffError(null);
            }}
            error={offError ?? undefined}
            disabled={busy}
            autoFocus
          />
          <div className="grid gap-2">
            <Button
              type="button"
              variant="destructive"
              onClick={() => void turnOffAndContinue()}
              disabled={busy || offCode.length !== 6}
            >
              {busy ? "Checking..." : "Turn off two-step and continue"}
            </Button>
            <SignOutButton fullWidth className="border border-[var(--border)] bg-[var(--surface)]" />
          </div>
        </div>
      ) : mode === "authenticator" ? (
        <div className="grid gap-4">
          <CodeEntry
            label="Six-digit code"
            hint="Enter the code from your authenticator app."
            value={code}
            onChange={(value) => {
              setCode(value);
              if (error) setError(null);
            }}
            onComplete={(value) => void verifyTotp(value)}
            error={error ?? undefined}
            disabled={busy}
            autoFocus
          />
          <Button
            type="button"
            onClick={() => void verifyTotp(code)}
            disabled={busy || code.length !== 6}
          >
            {busy ? "Checking..." : "Continue"}
          </Button>
          <button
            type="button"
            onClick={() => {
              setMode("recovery");
              setError(null);
            }}
            className="min-h-11 rounded-[var(--r-btn)] font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline decoration-2 underline-offset-4 hover:decoration-[var(--health)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
          >
            Use a recovery code instead
          </button>
        </div>
      ) : (
        <div className="grid gap-4">
          <div className="grid gap-1.5">
            <label
              htmlFor="recoveryCode"
              className="font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold"
            >
              Recovery code
            </label>
            <Input
              id="recoveryCode"
              value={recovery}
              onChange={(event) => {
                setRecovery(event.target.value);
                if (error) setError(null);
              }}
              placeholder="ABCDE-12345"
              autoComplete="off"
              autoFocus
            />
          </div>
          {error ? (
            <Notice kind="error">{error}</Notice>
          ) : null}
          <div className="grid gap-2">
            <Button
              type="button"
              onClick={() => void submitRecovery()}
              disabled={busy || recovery.trim().length < 6}
            >
              {busy ? "Checking..." : "Use recovery code"}
            </Button>
            <button
              type="button"
              onClick={() => {
                setMode("authenticator");
                setError(null);
              }}
              className="min-h-11 rounded-[var(--r-btn)] font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline decoration-2 underline-offset-4 hover:decoration-[var(--health)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
            >
              Use an authenticator code instead
            </button>
          </div>
        </div>
      )}

      {error && mode === "authenticator" ? <Notice kind="error">{error}</Notice> : null}
    </section>
  );
}
