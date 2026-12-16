import Link from "next/link";
import { EmptyState } from "@/components/ui/states";

/* Temporary screen body for routes that are built in a later phase.
   Replaced by the real screen when its phase is built. */
export function PhasePlaceholder({ name }: { name: string }) {
  return (
    <EmptyState
      title={name}
      line="This screen is coming next."
      action={
        <Link className="btn" href="/app">
          Back to Home
        </Link>
      }
    />
  );
}
