"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { respondToTeamInvite } from "@/app/team/actions";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { Tag } from "@/components/ui/tag";

export function TeamInviteRespond({
  token,
  ownerFirstName,
  contactFirstName,
}: {
  token: string;
  ownerFirstName: string | null;
  contactFirstName: string | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState<"confirmed" | "removed" | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const whose = ownerFirstName ? `${ownerFirstName}'s` : "their";

  const respond = async (response: "confirmed" | "removed") => {
    setError(null);
    setBusy(response);
    try {
      const result = await respondToTeamInvite(token, response);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    } catch {
      setError("The invite couldn't be updated. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex min-h-svh items-center justify-center bg-[var(--bg)] px-4 py-8 text-[var(--primary)]">
      <main className="w-full max-w-[480px] rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-6">
        <Tag tone="plain" className="border border-[var(--border)]">
          Response team
        </Tag>
        <h1 className="mt-3 text-[length:var(--t-section)] leading-tight">
          Join the response team?
        </h1>
        <p className="mt-3 text-[var(--muted-foreground)]">
          {contactFirstName ? `This invite is for ${contactFirstName}. ` : ""}
          If you join, this link opens {whose} emergency card with medical details.
        </p>
        <p className="mt-2 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
          You can remove yourself with the second button.
        </p>
        {error ? (
          <Notice kind="error" className="mt-3" role="alert">
            {error}
          </Notice>
        ) : null}
        <div className="mt-5 grid gap-2">
          <Button
            type="button"
            size="lg"
            onClick={() => void respond("confirmed")}
            disabled={busy !== null}
          >
            {busy === "confirmed" ? "Joining..." : "Join response team"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => void respond("removed")}
            disabled={busy !== null}
          >
            {busy === "removed" ? "Removing..." : "Remove me"}
          </Button>
        </div>
      </main>
    </div>
  );
}
