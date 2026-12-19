"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { markCardOpensSeen } from "@/app/app/seen-actions";
import { Button } from "@/components/ui/button";

export function SeenButton() {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const markSeen = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await markCardOpensSeen();
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    } catch {
      setError("That wasn't marked seen. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="xs"
        onClick={() => void markSeen()}
        disabled={busy}
      >
        {busy ? "Marking..." : "Seen"}
      </Button>
      {error ? (
        <span role="alert" className="text-[length:var(--t-small)] font-bold text-[var(--primary)]">
          {error}
        </span>
      ) : null}
    </span>
  );
}
