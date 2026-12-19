"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Image as ImageIcon, Printer } from "lucide-react";
import { CardBackFace, CardFrontFace } from "@/components/card/card-faces";
import { drawLockScreen, saveLockScreen } from "@/components/card/lock-screen";
import { buttonVariants } from "@/components/ui/button";
import type { CardFront } from "@/lib/card";
import { cn } from "@/lib/utils";
import { ErrorText } from "./save-status";

/*
 * "Your card is ready" (DESIGN-SCREENS 2.6): the card full size, tap it or
 * "Turn the card over" for the paramedic side, then Print it, Make it your lock
 * screen and Go to Home. Printing shows the card only (both sides, wallet size).
 */
export function CardReady({ front, qrText, printed }: { front: CardFront; qrText: string; printed: string }) {
  const [back, setBack] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  const foot = `Printed ${printed} · Scan for first aid`;

  /* Safe with any font, even a fallback: a long label wraps inside its button
     (which grows taller) instead of running out of it. The buttons use the
     body face (Nunito Sans) like the card's text. */
  const wrapSafe = "h-auto min-h-12 min-w-0 whitespace-normal py-2.5 text-center leading-[1.2] font-bold";
  const bodyFace = { fontFamily: "var(--fb)" } as const;

  const lockScreen = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const canvas = await drawLockScreen(front, qrText, foot);
      await saveLockScreen(canvas, "pronoia-lock-screen.png");
    } catch {
      setError("The picture wasn't made. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div
        className="wallet app-card mx-0 mt-7 cursor-pointer"
        onClick={() => setBack((b) => !b)}
      >
        <div className={cn("flip", back && "back")}>
          <CardFrontFace front={front} qrText={qrText} foot={foot} hidden={back} />
          <CardBackFace hidden={!back} />
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {back ? "Showing the paramedic side." : "Showing the front of the card."}
      </p>

      <button
        type="button"
        aria-pressed={back}
        onClick={() => setBack((b) => !b)}
        style={bodyFace}
        className={cn(buttonVariants({ variant: "outline", size: "sm" }), wrapSafe, "mt-3.5 min-h-11")}
      >
        Turn the card over
      </button>

      <div className="mt-7 grid max-w-[520px] gap-3 min-[600px]:grid-cols-2">
        <button
          type="button"
          onClick={() => window.print()}
          style={bodyFace}
          className={cn(buttonVariants({ variant: "outline" }), wrapSafe)}
        >
          <Printer aria-hidden="true" />
          Print it
        </button>
        <button
          type="button"
          onClick={lockScreen}
          disabled={busy}
          style={bodyFace}
          className={cn(buttonVariants({ variant: "outline" }), wrapSafe)}
        >
          <ImageIcon aria-hidden="true" />
          {busy ? "Making the picture…" : "Make it your lock screen"}
        </button>
        <Link
          href="/app"
          style={bodyFace}
          className={cn(buttonVariants({ variant: "default" }), wrapSafe, "min-[600px]:col-span-2")}
        >
          Go to Home
        </Link>
      </div>
      <p className="mt-4 text-[length:var(--t-small)]" style={bodyFace}>
        <Link href="/app/card" className="legal-link text-[var(--primary)]">
          Open your card in the app
        </Link>
      </p>
      {error ? (
        <p className="mt-3 text-[length:var(--t-small)]">
          <ErrorText>{error}</ErrorText>
        </p>
      ) : null}

      {/* Print only: both sides at wallet size (85.6 × 54 mm), nothing else on the page. */}
      {mounted
        ? createPortal(
            <div className="card-print" aria-hidden="true">
              <div className="card-print-face">
                <CardFrontFace front={front} qrText={qrText} foot={foot} />
              </div>
              <div className="card-print-face">
                <CardBackFace />
              </div>
              <p className="card-print-note">Cut round the outside, then fold along the middle line.</p>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
