"use client";

import * as React from "react";
import { Switch } from "@/components/ui/switch";
import {
  STAY_SIGNED_IN_MAX_AGE_SECONDS,
  stayPreferenceCookieValue,
} from "@/lib/session";

function rewriteAuthCookies(staySignedIn: boolean, secure: boolean) {
  const suffix = secure ? "; Secure" : "";
  for (const part of document.cookie.split(";")) {
    const pair = part.trim();
    const eq = pair.indexOf("=");
    if (eq < 0) continue;
    const name = pair.slice(0, eq);
    const value = pair.slice(eq + 1);
    if (!/^sb-.*-auth-token(\.\d+)?$/.test(name)) continue;
    const base = `${name}=${value}; Path=/; SameSite=Lax${suffix}`;
    document.cookie = staySignedIn
      ? `${base}; Max-Age=${STAY_SIGNED_IN_MAX_AGE_SECONDS}`
      : base;
  }
}

export function StaySignedInToggle({ initial }: { initial: boolean }) {
  const id = React.useId();
  const [on, setOn] = React.useState(initial);

  const update = (next: boolean) => {
    setOn(next);
    const secure = window.location.protocol === "https:";
    document.cookie = stayPreferenceCookieValue(next, secure);
    rewriteAuthCookies(next, secure);
  };

  return (
    <div className="flex w-full max-w-[360px] items-center justify-between gap-4 rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-left">
      <label htmlFor={id} className="min-w-0 cursor-pointer">
        <span className="block font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold text-[var(--primary)]">
          Stay signed in on this device
        </span>
        <span className="mt-0.5 block text-[length:var(--t-small)] leading-[1.4] text-[var(--muted-foreground)]">
          On keeps you signed in for 30 days. Off signs you out when you close the browser.
        </span>
      </label>
      <Switch id={id} checked={on} onCheckedChange={update} />
    </div>
  );
}
