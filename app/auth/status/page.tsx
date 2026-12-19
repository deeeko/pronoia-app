import type { Metadata } from "next";
import { cookies } from "next/headers";
import { PublicShell } from "@/components/public/public-shell";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  STAY_SIGNED_IN_COOKIE,
  readAuthCookieSession,
  type SessionCookie,
} from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign-in status · Pronoia",
  robots: { index: false, follow: false },
};

function cookiePreview(value: string): string {
  if (!value) return "—";
  return value.length > 6 ? `${value.slice(0, 6)}…` : value;
}

export default async function AuthStatusPage() {
  const cookieStore = await cookies();
  const allCookies: SessionCookie[] = cookieStore.getAll();
  const relevant = allCookies
    .filter(
      ({ name }) => name.startsWith("sb-") || name === STAY_SIGNED_IN_COOKIE,
    )
    .sort((a, b) => a.name.localeCompare(b.name));
  const stayRaw = cookieStore.get(STAY_SIGNED_IN_COOKIE)?.value;
  const stayValue =
    stayRaw === "1" ? "1" : stayRaw === "0" ? "0" : "missing = on";
  const sessionInfo = readAuthCookieSession(allCookies);
  const cookieSignedIn = Boolean(sessionInfo?.accessToken);

  let userReturned = false;
  let consentResult: "yes" | "no" | "error" = "no";
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data } = await supabase.auth.getUser();
      userReturned = Boolean(data.user);
      const { data: consented, error: consentError } = await supabase.rpc("has_consented");
      if (consentError) consentResult = "error";
      else consentResult = consented === true ? "yes" : "no";
    } catch {
      userReturned = false;
      consentResult = "error";
    }
  }

  const expiry =
    sessionInfo?.expiresAt !== null && sessionInfo?.expiresAt !== undefined
      ? new Date(sessionInfo.expiresAt * 1000).toISOString()
      : null;

  return (
    <PublicShell>
      <div className="mx-auto grid w-full max-w-[760px] gap-4">
        <h1 className="text-[length:var(--t-section)]">Sign-in status</h1>
        <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
          A plain check of this browser&apos;s sign-in cookies. Token values are never shown.
        </p>

        <section
          aria-labelledby="authStatusSummary"
          className="rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
        >
          <h2 id="authStatusSummary" className="text-[length:var(--t-card)]">
            Summary
          </h2>
          <dl className="mt-2">
            <div className="flex min-h-11 flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border)] py-2">
              <dt className="font-bold text-[var(--muted-foreground)]">Signed in</dt>
              <dd className="font-bold">{cookieSignedIn ? "yes" : "no"}</dd>
            </div>
            <div className="flex min-h-11 flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border)] py-2">
              <dt className="font-bold text-[var(--muted-foreground)]">
                Session user returned by supabase.auth.getUser()
              </dt>
              <dd className="font-bold">{userReturned ? "yes" : "no"}</dd>
            </div>
            <div className="flex min-h-11 flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border)] py-2">
              <dt className="font-bold text-[var(--muted-foreground)]">What /app does</dt>
              <dd className="font-bold">
                getUser -&gt; {userReturned ? "yes" : "no"}, has_consented -&gt;{" "}
                {consentResult}
              </dd>
            </div>
            <div className="flex min-h-11 flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border)] py-2">
              <dt className="font-bold text-[var(--muted-foreground)]">Session expiry</dt>
              <dd className="num font-medium">{expiry ?? "—"}</dd>
            </div>
            <div className="flex min-h-11 flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border)] py-2">
              <dt className="font-bold text-[var(--muted-foreground)]">Stay signed in</dt>
              <dd className="num font-medium">{stayValue}</dd>
            </div>
            <div className="flex min-h-11 flex-wrap items-baseline justify-between gap-2 py-2">
              <dt className="font-bold text-[var(--muted-foreground)]">Checked at</dt>
              <dd className="num font-medium">{new Date().toISOString()}</dd>
            </div>
          </dl>
        </section>

        <section
          aria-labelledby="authStatusCookies"
          className="rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
        >
          <h2 id="authStatusCookies" className="text-[length:var(--t-card)]">
            Cookies sent by this browser
          </h2>
          {relevant.length === 0 ? (
            <p className="mt-2 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
              No sb- or stay-signed-in cookies were sent.
            </p>
          ) : (
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-[length:var(--t-small)]">
                <thead>
                  <tr className="border-b border-[var(--border)]">
                    <th className="py-2 pr-3 font-bold">Name</th>
                    <th className="py-2 pr-3 font-bold">Has value</th>
                    <th className="py-2 pr-3 font-bold">Sent</th>
                    <th className="py-2 pr-3 font-bold">First 6</th>
                    <th className="py-2 font-bold">Length</th>
                  </tr>
                </thead>
                <tbody>
                  {relevant.map((cookie) => (
                    <tr
                      key={cookie.name}
                      className="border-b border-[var(--border)] last:border-b-0"
                    >
                      <td className="break-all py-2 pr-3 font-bold">{cookie.name}</td>
                      <td className="py-2 pr-3">{cookie.value ? "yes" : "no"}</td>
                      <td className="py-2 pr-3">yes</td>
                      <td className="num py-2 pr-3 font-medium">
                        {cookiePreview(cookie.value)}
                      </td>
                      <td className="num py-2 font-medium">{cookie.value.length}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section
          aria-labelledby="authStatusSettings"
          className="rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
        >
          <h2 id="authStatusSettings" className="text-[length:var(--t-card)]">
            Supabase settings to confirm
          </h2>
          <ul className="mt-2 grid list-disc gap-1.5 pl-5 text-[length:var(--t-small)]">
            <li>
              Authentication → Sessions → JWT expiry: set to <b>3600</b> seconds.
            </li>
            <li>Refresh token rotation: <b>on</b>.</li>
            <li>
              Refresh token reuse interval: <b>60 seconds</b> recommended.
            </li>
            <li>
              Time-box user sessions: <b>off</b>.
            </li>
          </ul>
        </section>
      </div>
    </PublicShell>
  );
}
