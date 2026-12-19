import Link from "next/link";
import { CardPrintView } from "@/components/card/card-print-view";
import { cardFront, cardUrl, printedMonth } from "@/lib/card";
import { getMyActiveCard, getMySharing } from "@/lib/data/card";
import { getMyEssentials } from "@/lib/data/essentials";
import { getMyProfile } from "@/lib/data/profile";
import { packByCode } from "@/lib/regions";
import { siteUrl } from "@/lib/site";

export const metadata = {
  title: "Print your emergency card — Pronoia",
};

export default async function CardPrintPage() {
  const [profile, essentials, sharing, card] = await Promise.all([
    getMyProfile(),
    getMyEssentials(),
    getMySharing(),
    getMyActiveCard(),
  ]);
  const pack = packByCode(profile?.home_country ?? "");

  if (!card) {
    return (
      <div className="mx-auto grid w-full max-w-[640px] gap-4">
        <section className="rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-5">
          <h1 className="text-[length:var(--t-section)]">No card to print yet</h1>
          <p className="mt-2 text-[var(--muted-foreground)]">
            Make your emergency card first, then print it for your wallet or fridge.
          </p>
          <Link
            href="/app/card"
            className="mt-4 inline-flex min-h-12 items-center justify-center rounded-[var(--r-btn)] bg-[var(--primary)] px-4 font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold text-[var(--surface)] transition-transform hover:-translate-y-0.5 active:scale-[0.97]"
          >
            Open your emergency card
          </Link>
        </section>
      </div>
    );
  }

  const front = cardFront(essentials, sharing);
  const qrText = cardUrl(siteUrl(), card.publicToken);
  const foot = `Printed ${printedMonth(card.createdAt)} - Scan for first aid`;

  return (
    <CardPrintView
      front={front}
      qrText={qrText}
      foot={foot}
      localNumber={pack.numbers.main}
    />
  );
}
