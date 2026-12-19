import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { BrandDefs } from "@/components/landing/brand-defs";
import { AppShell } from "@/components/ui/app-shell";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getMyProfile, localNumberFor } from "@/lib/data/profile";
import { getMySettings } from "@/lib/data/settings";
import { getMyUnreadCounts } from "@/lib/data/unread";
import { AUTH_COOKIE_RE } from "@/lib/session";

export const metadata: Metadata = {
  title: "Pronoia",
  robots: { index: false, follow: false },
};

function SignInCheckRetry() {
  return (
    <div className="flex min-h-svh items-center justify-center bg-[var(--bg)] px-4 text-[var(--primary)]">
      <main className="w-full max-w-[420px] rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-6 text-center">
        <h1 className="text-[length:var(--t-section)] leading-tight">
          We couldn&apos;t check your sign-in.
        </h1>
        <p className="mt-2 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
          Try again.
        </p>
        <a
          href="/app"
          className="mt-5 flex min-h-12 w-full items-center justify-center rounded-[var(--r-btn)] bg-[var(--primary)] px-4 font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold text-[var(--surface)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
        >
          Reload
        </a>
      </main>
    </div>
  );
}

/*
 * Every /app page is protected: signed-out visitors go to /signin, and a
 * signed-in owner who has not yet agreed to the consent wording goes to /consent.
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured()) redirect("/signin");

  const cookieStore = await cookies();
  const hasAuthCookie = cookieStore
    .getAll()
    .some(({ name, value }) => AUTH_COOKIE_RE.test(name) && value !== "");
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    if (!hasAuthCookie) redirect("/signin");
    return <SignInCheckRetry />;
  }

  const { data: consented, error: consentError } = await supabase.rpc("has_consented");
  if (consentError) return <SignInCheckRetry />;
  if (consented !== true) redirect("/consent");

  const [profile, settings, unread] = await Promise.all([
    getMyProfile(),
    getMySettings(),
    getMyUnreadCounts(),
  ]);

  return (
    <>
      <BrandDefs />
      <AppShell
        localNumber={localNumberFor(profile?.home_country)}
        idleLock={{ enabled: settings.idleLock, minutes: settings.idleLockMinutes }}
        unreadTimeline={unread.timeline}
        unreadHome={unread.cardOpens}
      >
        {children}
      </AppShell>
    </>
  );
}
