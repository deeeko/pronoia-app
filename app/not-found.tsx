import { Siren } from "lucide-react";
import { PublicShell } from "@/components/public/public-shell";

export default function NotFound() {
  return (
    <PublicShell>
      <div className="mx-auto grid w-full max-w-[520px] justify-items-center gap-5 pt-10 text-center sm:pt-20">
        <h1 className="text-[length:var(--t-title)] text-[var(--primary)]">
          This page does not exist.
        </h1>
        <a className="btn b-pri" href="/">
          Back to the home page
        </a>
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
      </div>
    </PublicShell>
  );
}
