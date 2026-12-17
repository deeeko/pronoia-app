import { EssentialsSummary } from "@/components/app/essentials-summary";
import { EMPTY_ESSENTIALS, getEssentialCounts, getMyProfile } from "@/lib/data/profile";

export default async function RecordPage() {
  const [profile, counts] = await Promise.all([getMyProfile(), getEssentialCounts()]);

  return (
    <div className="grid gap-5">
      <section
        aria-labelledby="essH"
        className="grid gap-3 rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
      >
        <h2 id="essH" className="text-[length:var(--t-card)]">
          Emergency essentials
        </h2>
        <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
          What a responder needs first. A skipped answer reads &ldquo;Not answered&rdquo;, never a
          blank.
        </p>
        <EssentialsSummary profile={profile ?? EMPTY_ESSENTIALS} counts={counts} />
      </section>
    </div>
  );
}
