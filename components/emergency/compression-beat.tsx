"use client";

import * as React from "react";
import { feedbackCompressionBeat } from "@/lib/feedback";

export function CompressionBeat({ active, muted }: { active: boolean; muted: boolean }) {
  const [beat, setBeat] = React.useState(false);

  React.useEffect(() => {
    if (!active) return;
    const interval = window.setInterval(() => {
      setBeat((prev) => !prev);
      feedbackCompressionBeat(muted);
    }, 545);
    return () => window.clearInterval(interval);
  }, [active, muted]);

  if (!active) return null;

  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden="true"
        className={`size-4 rounded-full bg-[var(--emergency)] transition-transform duration-100 motion-reduce:transform-none ${
          beat ? "scale-125" : "scale-100"
        }`}
      />
      <p className="text-[length:var(--t-small)] font-bold text-[var(--primary)]">110 a minute</p>
    </div>
  );
}
