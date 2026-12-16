import Link from "next/link";
import { EmptyState } from "@/components/ui/states";

export default function AppHomePage() {
  return (
    <div className="grid gap-4">
      <EmptyState
        title="You're not signed in yet"
        line="Sign in with Google to open your dashboard, your record and your day."
        action={
          <Link className="btn b-pri" href="/signin">
            Continue with Google
          </Link>
        }
      />
      <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
        Someone hurt right now?{" "}
        <Link className="legal-link text-[var(--primary)]" href="/help">
          Get emergency help
        </Link>
        , no account needed.
      </p>
    </div>
  );
}
