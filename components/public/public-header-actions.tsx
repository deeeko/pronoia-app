"use client";

import { usePathname } from "next/navigation";

/*
 * Header actions for the public pages: both Sign in and Emergency help, leaving
 * out only the button for the page the visitor is already on.
 */
export function PublicHeaderActions() {
  const pathname = usePathname() ?? "/";
  const onSignIn = pathname.startsWith("/signin");
  const onHelp = pathname.startsWith("/help");
  return (
    <div className="flex shrink-0 items-center gap-2 max-[520px]:gap-1.5">
      {!onSignIn ? (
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
