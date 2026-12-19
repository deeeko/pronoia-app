"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { CardBackFace, CardFrontFace } from "@/components/card/card-faces";
import { PrintButton } from "@/components/ui/print-button";
import type { CardFront } from "@/lib/card";

export function CardPrintView({
  front,
  qrText,
  foot,
  localNumber,
}: {
  front: CardFront;
  qrText: string;
  foot: string;
  localNumber: string;
}) {
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="card-print-page mx-auto w-full max-w-[820px]">
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/app/card"
          className="inline-flex min-h-11 items-center rounded-[var(--r-btn)] font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline decoration-2 underline-offset-4 hover:decoration-[var(--health)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
        >
          Back to your card
        </Link>
        <PrintButton />
      </div>

      <p className="no-print mb-4 text-[length:var(--t-small)] leading-[1.4] text-[var(--muted-foreground)]">
        Print at 100% on A4. Cut round the dashed lines and fold along the middle line. In an
        emergency call <span className="num">{localNumber}</span>.
      </p>

      <div className="no-print grid gap-4 sm:grid-cols-2">
        <div className="card-print-preview">
          <CardFrontFace front={front} qrText={qrText} foot={foot} />
        </div>
        <div className="card-print-preview">
          <CardBackFace />
        </div>
      </div>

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
    </div>
  );
}
