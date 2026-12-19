"use client";

import * as React from "react";
import { createResponderCode } from "@/app/app/emergency/actions";
import { QrSvg } from "@/components/card/qr";
import { Notice } from "@/components/ui/notice";
import { Tag } from "@/components/ui/tag";
import {
  formatResponderCode,
  formatResponderCountdown,
  responderCodeExpiresAt,
  responderUrl,
} from "@/engine/responder";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]";
const bigButton = `flex min-h-16 w-full items-center justify-center rounded-[var(--r-btn)] px-4 font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold transition-transform hover:-translate-y-0.5 active:scale-[0.97] ${focusRing}`;
const primaryButton = `${bigButton} bg-[var(--primary)] text-[var(--surface)] disabled:pointer-events-none disabled:opacity-50`;
const outlineButton = `${bigButton} border-[1.5px] border-[var(--text)] bg-[var(--surface)] text-[var(--primary)]`;

export function ParamedicCodeCard({
  cardToken,
  sample = false,
}: {
  cardToken: string | null;
  sample?: boolean;
}) {
  const [code, setCode] = React.useState<string | null>(null);
  const [expiresAt, setExpiresAt] = React.useState<string | null>(null);
  const [now, setNow] = React.useState<number>(() => Date.now());
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!expiresAt) return;
    setNow(Date.now());
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [expiresAt]);

  const expiresMs = expiresAt ? new Date(expiresAt).getTime() : 0;
  const remainingMs = expiresAt ? Math.max(0, expiresMs - now) : 0;
  const expired = Boolean(expiresAt) && remainingMs <= 0;

  const showCode = async () => {
    setError(null);
    setBusy(true);
    try {
      if (sample) {
        const expiry = responderCodeExpiresAtForSample();
        setCode("482913");
        setExpiresAt(expiry);
        setNow(Date.now());
        return;
      }
      const result = await createResponderCode();
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setCode(result.code);
      setExpiresAt(result.expiresAt);
      setNow(Date.now());
    } catch {
      setError("The paramedic code wasn't made. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
  const qrText = code && cardToken ? responderUrl(origin, cardToken) : "";

  return (
    <section
      aria-labelledby="paramedicCodeHeading"
      className="rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="paramedicCodeHeading" className="text-[length:var(--t-card)]">
          For the paramedic
        </h2>
        {sample ? (
          <Tag tone="plain" className="border border-[var(--border)]">
            Sample
          </Tag>
        ) : null}
      </div>
      <p className="mt-1 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
        Show this code to the paramedic. It works once and expires in 30 minutes.
      </p>
      {!cardToken ? (
        <p className="mt-3 rounded-[var(--r-btn)] border-l-4 border-[var(--text)] bg-[var(--leaf-tint)] px-3 py-2 text-[length:var(--t-small)] font-bold text-[var(--primary)]">
          Make your emergency card first, then show the paramedic code.
        </p>
      ) : null}

      {code && !expired ? (
        <>
          <p
            aria-label="Paramedic code"
            className="num mt-4 text-center font-[family-name:var(--fm)] text-[length:var(--t-display)] leading-none font-medium [font-feature-settings:'tnum'_1] tabular-nums"
          >
            {formatResponderCode(code)}
          </p>
          <p className="mt-2 text-center text-[length:var(--t-small)] font-bold">
            Expires in{" "}
            <span className="num font-[family-name:var(--fm)] font-medium">
              {formatResponderCountdown(remainingMs)}
            </span>
          </p>
          <div className="mt-4 flex flex-col items-center gap-2">
            <div className="w-full max-w-[210px] rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--surface)] p-3">
              <QrSvg text={qrText} />
            </div>
            <p className="text-center text-[length:var(--t-small)] text-[var(--muted-foreground)]">
              The QR code opens the responder page. Type the code above on the responder&apos;s
              phone.
            </p>
          </div>
        </>
      ) : expired ? (
        <p className="mt-3 font-bold">Code expired. Show a new code.</p>
      ) : null}

      {error ? (
        <Notice kind="error" className="mt-3" role="alert">
          {error}
        </Notice>
      ) : null}

      <div className="mt-4">
        <button
          type="button"
          onClick={() => void showCode()}
          disabled={busy || !cardToken}
          className={code && !expired ? outlineButton : primaryButton}
        >
          {busy
            ? "Making a code..."
            : code && !expired
              ? "Show a new code"
              : "Show the paramedic code"}
        </button>
      </div>
    </section>
  );
}

function responderCodeExpiresAtForSample(): string {
  return new Date(responderCodeExpiresAt()).toISOString();
}
