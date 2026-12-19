import type { Metadata } from "next";
import { BystanderView } from "@/components/public/bystander-view";
import { TeamInviteRespond } from "@/components/public/team-invite-respond";
import { getTeamCard, getTeamInvite } from "@/lib/data/team";
import { isTeamInviteToken } from "@/lib/team";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Response team · Pronoia",
  robots: { index: false, follow: false },
};

function TeamNotice({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex min-h-svh items-center justify-center bg-[var(--bg)] px-4 text-[var(--primary)]">
      <main className="w-full max-w-[480px] rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-6 text-center">
        <h1 className="text-[length:var(--t-section)]">{title}</h1>
        <p className="mt-3 text-[var(--muted-foreground)]">{body}</p>
        <a
          className="mt-5 flex min-h-12 w-full items-center justify-center rounded-[var(--r-btn)] bg-[var(--primary)] px-4 font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold text-[var(--surface)] transition-transform hover:-translate-y-0.5 active:scale-[0.97]"
          href="/help"
        >
          Emergency help without an account
        </a>
      </main>
    </div>
  );
}

export default async function TeamInvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const clean = token.trim().toLowerCase();

  if (!isTeamInviteToken(clean)) {
    return (
      <TeamNotice
        title="This invite link is not active."
        body="Ask the person for a new invite link."
      />
    );
  }

  const invite = await getTeamInvite(clean);
  if (!invite) {
    return (
      <TeamNotice
        title="This invite link is not active."
        body="Ask the person for a new invite link."
      />
    );
  }

  if (invite.status === "removed") {
    return (
      <TeamNotice
        title="This invite was removed."
        body="Ask the person for a new invite link if you want to join again."
      />
    );
  }

  if (invite.status === "invited") {
    return (
      <TeamInviteRespond
        token={clean}
        ownerFirstName={invite.ownerFirstName}
        contactFirstName={invite.contactFirstName}
      />
    );
  }

  const card = await getTeamCard(clean);
  if (!card) {
    return (
      <TeamNotice
        title="This card is not active."
        body="The emergency card may have been replaced or turned off."
      />
    );
  }

  return <BystanderView card={card} team />;
}
