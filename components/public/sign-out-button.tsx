import { LogOut } from "lucide-react";
import { cn } from "@/lib/utils";

/* Sign-out control: a POST to /auth/signout, so it works without JavaScript too. */
export function SignOutButton({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <form action="/auth/signout" method="post" className={cn("inline-flex", className)}>
      <button
        type="submit"
        aria-label={compact ? "Sign out" : undefined}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-[var(--r-btn)] font-[family-name:var(--fh)] font-extrabold text-[var(--primary)] transition-colors hover:bg-[var(--muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
          compact ? "size-11" : "min-h-11 px-3 text-[length:var(--t-small)]",
        )}
      >
        <LogOut aria-hidden="true" className="size-5" />
        {compact ? null : "Sign out"}
      </button>
    </form>
  );
}
