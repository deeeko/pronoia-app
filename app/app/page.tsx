import Link from "next/link";
import { EssentialsSummary } from "@/components/app/essentials-summary";
import { SignOutButton } from "@/components/public/sign-out-button";
import {
  EMPTY_ESSENTIALS,
  firstName,
  getEssentialCounts,
  getMyIdentity,
  getMyProfile,
} from "@/lib/data/profile";

export default async function AppHomePage() {
  const [identity, profile, counts] = await Promise.all([
    getMyIdentity(),
    getMyProfile(),
    getEssentialCounts(),
  ]);
  const name = firstName(identity?.full_name);

  return (
    <div className="grid gap-5">
      <div className="grid gap-1">
        <h2 className="text-[length:var(--t-section)]">
          {name ? `Hello, ${name}.` : "Hello."}
        </h2>
        <p className="text-[var(--muted-foreground)]">
          This is your Pronoia home. Your record and your day live here.
        </p>
      </div>

      <section
        aria-labelledby="recordH"
        className="grid gap-3 rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 id="recordH" className="text-[length:var(--t-card)]">
            Your record
          </h3>
          <Link
            className="inline-flex min-h-11 items-center font-[var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline underline-offset-4"
            href="/app/record"
          >
            Open your record
          </Link>
        </div>
        <EssentialsSummary profile={profile ?? EMPTY_ESSENTIALS} counts={counts} />
      </section>

      <div className="flex justify-start lg:hidden">
        <SignOutButton className="border border-[var(--border)] bg-[var(--surface)]" />
      </div>
    </div>
  );
}
