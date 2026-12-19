import type { Metadata } from "next";
import { decryptPublicCard } from "@/lib/crypto/records";
import { createClient } from "@/lib/supabase/server";
import { BystanderView, type PublicCard } from "@/components/public/bystander-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Emergency help · Pronoia",
  robots: { index: false, follow: false },
};

export default async function PublicCardPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_public_card", { p_token: token });
  const card = data ? decryptPublicCard(data as unknown as PublicCard) : null;

  if (!card) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-[var(--bg)] px-4 text-[var(--primary)]">
        <main className="w-full max-w-[480px] rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-6 text-center">
          <h1 className="text-[length:var(--t-section)]">This card is not active.</h1>
          <p className="mt-3 text-[var(--muted-foreground)]">
            It may have been replaced or turned off.
          </p>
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

  return <BystanderView card={card} cardToken={token} />;
}
