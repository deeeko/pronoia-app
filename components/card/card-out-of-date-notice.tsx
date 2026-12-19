import Link from "next/link";
import { Notice } from "@/components/ui/notice";
import { cn } from "@/lib/utils";

export function CardOutOfDateNotice({ className }: { className?: string }) {
  return (
    <Notice kind="warning" className={cn("mt-3", className)}>
      <span className="font-[family-name:var(--fh)] font-extrabold">
        Your card is out of date. Print or save a new one.
      </span>{" "}
      <Link
        href="/app/card"
        className="font-bold underline decoration-2 underline-offset-4 hover:decoration-[var(--health)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
      >
        Open your card
      </Link>
    </Notice>
  );
}
