import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Offline - Pronoia",
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <main className="flex min-h-svh items-center justify-center bg-[var(--bg)] px-4 py-10 text-[var(--primary)]">
      <section
        aria-labelledby="offlineHeading"
        className="w-full max-w-[480px] rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-5 text-center sm:p-6"
      >
        <h1 id="offlineHeading" className="text-[length:var(--t-section)] leading-tight">
          No signal.
        </h1>
        <p className="mt-2 text-[var(--muted-foreground)]">
          Emergency help and your card still work.
        </p>
        <div className="mt-5 grid gap-3">
          <a
            href="/app/emergency"
            className="flex min-h-12 items-center justify-center rounded-[var(--r-btn)] bg-[var(--emergency)] px-4 font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold text-[var(--emergency-foreground)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
          >
            Open Emergency
          </a>
          <a
            href="/app/card"
            className="flex min-h-12 items-center justify-center rounded-[var(--r-btn)] border-[1.5px] border-[var(--text)] bg-[var(--surface)] px-4 font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold text-[var(--primary)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
          >
            Open your card
          </a>
        </div>
      </section>
    </main>
  );
}
