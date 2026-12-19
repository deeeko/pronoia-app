"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/*
 * Header actions for the public pages. A signed-in owner sees Open Pronoia
 * instead of Sign in, and keeps a way back when opening Help or Calculators.
 */
export function PublicHeaderActions() {
  const pathname = usePathname() ?? "/";
  const onSignIn = pathname.startsWith("/signin");
  const onHelp = pathname.startsWith("/help");
  const onCalculators = pathname.startsWith("/calculators");
  const [signedIn, setSignedIn] = React.useState(false);
  const [fromEmergency, setFromEmergency] = React.useState(false);

  React.useEffect(() => {
    setFromEmergency(new URLSearchParams(window.location.search).get("from") === "emergency");
  }, [pathname]);

  React.useEffect(() => {
    if (!isSupabaseConfigured()) return;
    let active = true;
    try {
      const supabase = createClient();
      void supabase.auth
        .getUser()
        .then(({ data }) => {
          if (active) setSignedIn(Boolean(data.user));
        })
        .catch(() => {});
      const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
        if (active) setSignedIn(Boolean(session?.user));
      });
      return () => {
        active = false;
        listener.subscription.unsubscribe();
      };
    } catch {
      return;
    }
  }, []);

  const showBack = signedIn && !onSignIn && (onHelp || onCalculators);
  const backHref = fromEmergency && onCalculators ? "/app/emergency" : "/app";
  const backLabel = backHref === "/app/emergency" ? "Back to Emergency" : "Back to Pronoia";

  return (
    <div className="flex flex-wrap items-center justify-end gap-2 max-[520px]:gap-1.5">
      {showBack ? (
        <a
          href={backHref}
          className="inline-flex min-h-11 items-center rounded-[var(--r-btn)] px-2 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline decoration-2 underline-offset-4 hover:decoration-[var(--health)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] max-[520px]:px-1"
        >
          {backLabel}
        </a>
      ) : null}
      {signedIn ? (
        <a href="/app" className="btn sm b-pri max-[520px]:px-2.5">
          Open Pronoia
        </a>
      ) : !onSignIn ? (
        <a href="/signin" className="btn sm b-pri max-[520px]:px-2.5">
          Sign in
        </a>
      ) : null}
      {!onHelp ? (
        <a href="/help" className="btn sm b-red max-[520px]:px-2.5">
          Emergency help
        </a>
      ) : null}
    </div>
  );
}
