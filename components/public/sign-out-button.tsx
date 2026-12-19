"use client";

import * as React from "react";
import { LogOut } from "lucide-react";
import { clearPrivateOfflineData } from "@/lib/private-data";
import { cn } from "@/lib/utils";

/* Sign-out control: clears this device's private cache, then POSTs to /auth/signout. */
export function SignOutButton({
  className,
  compact = false,
  fullWidth = false,
}: {
  className?: string;
  compact?: boolean;
  fullWidth?: boolean;
}) {
  const [busy, setBusy] = React.useState(false);
  const label = "Sign out on this device";

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    const form = event.currentTarget;
    await clearPrivateOfflineData();
    HTMLFormElement.prototype.submit.call(form);
  };

  return (
    <form
      action="/auth/signout"
      method="post"
      onSubmit={(event) => void handleSubmit(event)}
      className={cn("inline-flex", fullWidth && "w-full", className)}
    >
      <button
        type="submit"
        disabled={busy}
        aria-label={compact ? label : undefined}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-[var(--r-btn)] font-[family-name:var(--fh)] font-extrabold text-[var(--primary)] transition-colors hover:bg-[var(--muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] disabled:pointer-events-none disabled:opacity-50",
          compact ? "size-11" : "min-h-11 px-3 text-[length:var(--t-small)]",
          fullWidth && "w-full",
        )}
      >
        <LogOut aria-hidden="true" className="size-5" />
        {compact ? null : busy ? "Signing out..." : label}
      </button>
    </form>
  );
}
