import { Phone } from "lucide-react";
import { DEFAULT_PACK } from "@/lib/regions";

export default function EmergencyPage() {
  const number = DEFAULT_PACK.numbers.main;
  return (
    <div className="mx-auto grid w-full max-w-[560px] gap-4">
      <div className="rounded-[var(--r-card)] bg-[var(--emergency)] px-4 py-4 text-[var(--emergency-foreground)]">
        <h2 className="text-[length:var(--t-section)]">Emergency</h2>
        <p className="text-[length:var(--t-small)]">It happened to me</p>
      </div>
      <p className="text-[var(--muted-foreground)]">Emergency number in {DEFAULT_PACK.country}</p>
      <p className="font-[family-name:var(--fm)] text-[length:var(--t-display)] leading-none font-medium [font-feature-settings:'tnum'_1] tabular-nums">
        {number}
      </p>
      <a
        className="flex min-h-16 w-full items-center justify-center gap-2.5 rounded-[var(--r-btn)] bg-[var(--emergency)] px-6 font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold text-[var(--emergency-foreground)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
        href={`tel:${number}`}
      >
        <Phone aria-hidden="true" className="size-6" />
        Call {number}
      </a>
      <p className="font-bold">Put the call on speaker.</p>
      <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
        The call-taker&apos;s instructions come first.
      </p>
    </div>
  );
}
