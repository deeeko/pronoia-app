"use client";

import * as React from "react";
import { signOutEverywhere } from "@/app/app/settings/security-actions";
import { SignOutButton } from "@/components/public/sign-out-button";
import { BackToSettings, SettingsCard } from "@/components/settings/ui";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { Notice } from "@/components/ui/notice";
import type { SecurityEventEntry } from "@/lib/data/security";
import { clearPrivateOfflineData } from "@/lib/private-data";
import { SECURITY_EVENT_LABELS } from "@/lib/security";
import { cn } from "@/lib/utils";

function formatDateTime(iso: string, timeZone?: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    ...(timeZone ? { timeZone } : {}),
  });
}

export function SecurityActivity({
  deviceName,
  userAgent,
  lastSignInAt,
  events,
  sample = false,
}: {
  deviceName: string;
  userAgent: string;
  lastSignInAt: string | null;
  events: SecurityEventEntry[];
  sample?: boolean;
}) {
  const [mounted, setMounted] = React.useState(false);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<{ kind: "saved" | "error"; message: string } | null>(
    null,
  );

  React.useEffect(() => setMounted(true), []);

  const timeZone = mounted ? undefined : "UTC";

  const handleSignOutEverywhere = async () => {
    setError(null);
    if (sample) {
      setDialogOpen(false);
      setNotice({ kind: "saved", message: "Sample preview. Nothing was signed out." });
      return;
    }
    setBusy(true);
    try {
      const result = await signOutEverywhere();
      if (!result.ok) {
        setError(result.error);
        return;
      }
      await clearPrivateOfflineData();
      window.location.assign("/signin");
    } catch {
      setError("Couldn't sign out everywhere. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto grid w-full max-w-[720px] gap-4 lg:gap-5">
      <BackToSettings />

      <SettingsCard title="Devices" sample={sample}>
        <div className="rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--bg)] p-4">
          <p className="text-[length:var(--t-small)] font-bold text-[var(--muted-foreground)]">
            This device
          </p>
          <p className="mt-1 font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold">
            {deviceName}
          </p>
          {userAgent ? (
            <p className="mt-1 break-words text-[length:var(--t-small)] text-[var(--muted-foreground)]">
              {userAgent}
            </p>
          ) : null}
          {lastSignInAt ? (
            <p className="mt-2 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
              Last sign-in: <span className="num">{formatDateTime(lastSignInAt, timeZone)}</span>
            </p>
          ) : null}
        </div>
        <p className="mt-3 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
          Pronoia can only show the device you are using now. Supabase Auth does not give this app a
          list of other sessions here. Signing out everywhere ends all of them, including this one.
        </p>
        <div className="mt-3 flex flex-wrap gap-2.5">
          <SignOutButton className="border border-[var(--border)] bg-[var(--surface)]" />
          <Button
            type="button"
            variant="destructive"
            onClick={() => {
              setError(null);
              setDialogOpen(true);
            }}
          >
            Sign out everywhere
          </Button>
        </div>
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

      <SettingsCard title="Security activity" sample={sample}>
        {events.length === 0 ? (
          <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
            No security activity yet.
          </p>
        ) : (
          <ul>
            {events.map((event) => (
              <li
                key={event.id}
                className="border-b border-[var(--border)] py-3 last:border-b-0"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <b className="font-[family-name:var(--fh)] font-extrabold">
                    {SECURITY_EVENT_LABELS[event.kind] ?? event.kind}
                  </b>
                  <time
                    dateTime={event.createdAt}
                    className="num text-[length:var(--t-small)] text-[var(--muted-foreground)]"
                  >
                    {formatDateTime(event.createdAt, timeZone)}
                  </time>
                </div>
                {event.detail ? (
                  <p className="mt-1 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                    {event.detail}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </SettingsCard>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogPopup>
          <div className="sheet-box">
            <DialogTitle className="text-[length:var(--t-section)]">
              Sign out everywhere?
            </DialogTitle>
            <DialogDescription>
              This signs you out on every device, including this one. You will need to sign in
              again.
            </DialogDescription>
            {error ? (
              <Notice kind="error" className="mt-3">
                {error}
              </Notice>
            ) : null}
            <div className="mt-4 grid gap-2 min-[420px]:grid-cols-2">
              <Button
                type="button"
                variant="destructive"
                onClick={() => void handleSignOutEverywhere()}
                disabled={busy}
              >
                {busy ? "Signing out..." : "Sign out everywhere"}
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
