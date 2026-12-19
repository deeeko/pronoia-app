import * as React from "react";
import { BrandDefs } from "@/components/landing/brand-defs";
import { Wordmark } from "@/components/landing/wordmark";
import { PublicHeaderActions } from "./public-header-actions";

/*
 * The shared header and footer for every public page: the logo and wordmark, a
 * way back home, both Sign in and Emergency help (leaving out the button for
 * the page you are on), and the landing page's dark teal footer in a compact
 * form. No menu, no sign-in wall.
 */
export function PublicShell({
  children,
  title,
}: {
  children: React.ReactNode;
  title?: string;
}) {
  return (
    <div className="flex min-h-svh flex-col bg-[var(--bg)] text-[var(--primary)]">
      <BrandDefs />
      <a className="skip" href="#main">
        Skip to the content
      </a>
      <header className="shrink-0 pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex w-full max-w-[960px] items-center justify-between gap-3 px-4 py-4 sm:gap-4 sm:px-6">
          <a
            href="/"
            className="flex min-h-11 min-w-11 items-center justify-center gap-2.5"
            aria-label="Pronoia, back to the home page"
          >
            <svg viewBox="0 0 1024 1024" aria-hidden="true" className="size-9 shrink-0">
              <use href="#logo" />
            </svg>
            <Wordmark overlap={0.13} className="w-[118px] max-[520px]:w-[90px] max-[380px]:hidden" />
          </a>
          <PublicHeaderActions />
        </div>
      </header>
      <main
        id="main"
        className="mx-auto w-full max-w-[960px] flex-1 px-4 pt-4 pb-16 sm:px-6"
      >
        {title ? <h1 className="text-[length:var(--t-title)]">{title}</h1> : null}
        {children}
      </main>
      <footer
        className="dark mt-auto text-[var(--on-dark)]"
        style={{ background: "var(--band)" }}
      >
        <div className="mx-auto flex w-full max-w-[960px] flex-col gap-3 px-4 py-6 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-x-8 sm:px-6">
          <p className="max-w-[46ch] text-[length:var(--t-small)] leading-snug font-bold">
            Pronoia gives first-aid guidance and estimates, not a diagnosis.
          </p>
          <nav aria-label="Legal" className="flex flex-wrap items-center gap-x-5">
            <a
              className="inline-flex min-h-11 items-center text-[length:var(--t-small)] font-bold text-[var(--on-dark)] underline-offset-4 hover:underline"
              href="/privacy"
            >
              Privacy policy
            </a>
            <a
              className="inline-flex min-h-11 items-center text-[length:var(--t-small)] font-bold text-[var(--on-dark)] underline-offset-4 hover:underline"
              href="/terms"
            >
              Terms of use
            </a>
            <a
              className="inline-flex min-h-11 items-center text-[length:var(--t-small)] font-bold text-[var(--on-dark)] underline-offset-4 hover:underline"
              href="/cookies"
            >
              Cookies
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
