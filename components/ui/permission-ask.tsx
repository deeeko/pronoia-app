"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/*
 * Permission asks (UI-BRIEF 1.4): explain why before the browser asks, and keep
 * working if refused. The caller supplies the browser request and what happens
 * when it is refused.
 */
export function PermissionAsk({
  title,
  why,
  allowLabel = "Allow",
  declineLabel = "Not now",
  onAllow,
  onDecline,
  className,
}: {
  title: string;
  why: string;
  allowLabel?: string;
  declineLabel?: string;
  onAllow: () => void | Promise<void>;
  onDecline: () => void;
  className?: string;
}) {
  const [busy, setBusy] = React.useState(false);
  return (
    <div
      className={cn(
        "grid gap-3 rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4",
        className,
      )}
    >
      <div>
        <h3 className="text-[length:var(--t-card)]">{title}</h3>
        <p className="mt-1 text-[length:var(--t-small)] text-[var(--muted-foreground)]">{why}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await onAllow();
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Asking…" : allowLabel}
        </Button>
        <Button size="sm" variant="outline" onClick={onDecline}>
          {declineLabel}
        </Button>
      </div>
    </div>
  );
}
