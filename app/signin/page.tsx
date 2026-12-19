import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Siren } from "lucide-react";
import { GoogleButton } from "@/components/landing/google-button";
import { Wordmark } from "@/components/landing/wordmark";
import { PublicShell } from "@/components/public/public-shell";
import { StaySignedInToggle } from "@/components/public/stay-signed-in-toggle";
import { Dock } from "@/components/ui/dock";
import { Notice } from "@/components/ui/notice";
import { STAY_SIGNED_IN_COOKIE, staySignedInFromCookie } from "@/lib/session";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Sign in · Pronoia",
  description: "Sign in to Pronoia with Google. No health data is ever sent to Google.",
};

type Problem = "cancelled" | "failed" | "under18";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ problem?: string; reason?: string }>;
}) {
  const params = await searchParams;
  const cookieStore = await cookies();
  const staySignedIn = staySignedInFromCookie(
    cookieStore.get(STAY_SIGNED_IN_COOKIE)?.value,
  );
  const problem: Problem | null =
    params.problem === "cancelled" || params.problem === "failed" || params.problem === "under18"
      ? params.problem
      : null;

  if (!problem && isSupabaseConfigured()) {
    let signedIn = false;
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      signedIn = Boolean(user);
    } catch {
      signedIn = false;
    }
    if (signedIn) redirect("/app");
  }

  return (
    <PublicShell>
      <div className="grid items-stretch gap-6 pt-2 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1fr)] lg:gap-8 lg:pt-6">
        {/* Dark teal panel: the logo's own depth and the wordmark. On laptops only the
          wordmark shows (it carries its own spark), so the spark never appears twice. */}
        <section
          className="dark overflow-hidden rounded-[var(--r-card)] p-5 text-[var(--on-dark)] sm:p-6 lg:flex lg:min-h-[540px] lg:flex-col lg:justify-between lg:p-10"
          style={{
            background: "var(--sheen), var(--tile)",
            boxShadow: "0 24px 48px -24px var(--lift)",
          }}
          aria-label="Pronoia: Health with foresight"
        >
          <div className="flex flex-col">
            <Link
              href="/"
              aria-label="Back to the home page"
              title="Back to home"
              className="inline-flex min-h-11 min-w-11 items-center justify-center self-start rounded-full border border-[color-mix(in_srgb,var(--on-dark)_18%,transparent)] bg-[color-mix(in_srgb,var(--on-dark)_12%,transparent)] text-[var(--on-dark)] transition-[transform,background-color,border-color] duration-150 ease-[var(--ease)] hover:bg-[color-mix(in_srgb,var(--on-dark)_20%,transparent)] active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--highlight)]"
            >
              <ArrowLeft aria-hidden="true" className="size-5 shrink-0" />
            </Link>
            <div className="mt-4 flex min-w-0 items-center gap-4 sm:mt-5 lg:items-start">
              <svg
                viewBox="250 180 600 600"
                aria-hidden="true"
                className="size-14 shrink-0 lg:hidden"
                style={{
                  filter:
                    "drop-shadow(6px 10px 8px color-mix(in srgb, var(--logo-deep) 70%, transparent))",
                }}
              >
                <use
                  href="#spk"
                  x="250"
                  y="180"
                  width="600"
                  height="600"
                  style={{ ["--sc" as string]: "#FBFEFC", ["--lc" as string]: "#7AE582" }}
                />
              </svg>
              <div className="min-w-0 flex-1 lg:w-full">
                <Wordmark
                  tone="light"
                  overlap={0.11}
                  label="Pronoia"
                  className="block w-full max-w-[230px] lg:max-w-[400px]"
                />
                <p className="mt-1.5 font-[family-name:var(--fh)] text-[length:var(--t-card)] leading-tight font-extrabold lg:mt-5 lg:text-[length:var(--t-title)]">
                  Health with foresight.
                </p>
              </div>
            </div>
          </div>
          <p className="mt-6 hidden max-w-[36ch] text-[length:var(--t-small)] text-[var(--on-dark)] lg:block">
            Your medical record, your day and step-by-step emergency help, in one app. Ready before
            you need it, wherever you are.
          </p>
        </section>

        {/* Sign in */}
        <section
          aria-labelledby="signinH"
          className="grid content-center justify-items-center gap-5 text-center"
        >
          <h1 id="signinH" className="text-[length:var(--t-title)]">
            Sign in to Pronoia
          </h1>

          {problem === "cancelled" ? (
            <Notice className="w-full text-left">
              You closed Google&apos;s window. Try again when ready.
            </Notice>
          ) : null}
          {problem === "failed" ? (
            <Notice kind="error" className="w-full text-left">
              {params.reason === "not-ready"
                ? "Google sign-in isn't switched on yet. Nothing was saved."
                : "Google sign-in didn't finish. Nothing was saved. Check your connection and try again."}
            </Notice>
          ) : null}
          {problem === "under18" ? (
            <Notice className="w-full text-left">
              Pronoia accounts are for adults. Emergency help works without one.
            </Notice>
          ) : null}

          {problem === "under18" ? (
            <a className="btn b-red cta-narrow w-full" href="/help">
              Get emergency help
            </a>
          ) : (
            <Dock>
              <GoogleButton
                href="/auth/google"
                label={problem === "failed" ? "Try again" : "Continue with Google"}
              />
            </Dock>
          )}

          <StaySignedInToggle initial={staySignedIn} />

          <p className="text-[var(--muted-foreground)]">No health data is ever sent to Google.</p>

          <p className="text-[length:var(--t-small)]">
            <a
              className="inline-flex min-h-11 items-center px-1 font-bold text-[var(--primary)] underline underline-offset-4"
              href="/privacy"
            >
              Privacy policy
            </a>
            <span aria-hidden="true" className="text-[var(--muted-foreground)]">
              ·
            </span>
            <a
              className="inline-flex min-h-11 items-center px-1 font-bold text-[var(--primary)] underline underline-offset-4"
              href="/terms"
            >
              Terms of use
            </a>
          </p>

          <hr className="my-1 w-full border-[var(--border)]" />

          <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
            Someone hurt right now?{" "}
            <a className="legal-link text-[var(--primary)]" href="/help">
              <Siren
                aria-hidden="true"
                className="mr-1 inline size-4 align-[-3px] text-[var(--emergency)]"
              />
              Get emergency help
            </a>
          </p>
        </section>
      </div>
    </PublicShell>
  );
}
