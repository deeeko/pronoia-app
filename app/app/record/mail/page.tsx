import type { Metadata } from "next";
import Link from "next/link";
import { MailDoc } from "@/components/app/mail-doc";
import { handoverToPlainText } from "@/engine/mail";
import { getMyEmergencyContacts } from "@/lib/data/contacts";
import { getMyHandoverModel } from "@/lib/data/handover";
import { getMyIdentity } from "@/lib/data/profile";

export const metadata: Metadata = {
  title: "Send my record to my doctor · Pronoia",
};

const BACK_LINK =
  "inline-flex min-h-11 items-center rounded-[var(--r-btn)] font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline decoration-2 underline-offset-4 hover:decoration-[var(--health)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]";

export default async function MailMyDocPage() {
  const [model, contacts, identity] = await Promise.all([
    getMyHandoverModel(),
    getMyEmergencyContacts(),
    getMyIdentity(),
  ]);
  const summary = handoverToPlainText(model);
  const doctors = contacts
    .filter((contact) => contact.kind === "doctor")
    .map((contact) => ({
      id: contact.id,
      name: contact.firstName,
      note: contact.relationship,
    }));

  return (
    <div className="mx-auto grid w-full max-w-[760px] gap-4 sm:gap-5">
      <Link href="/app/record" className={BACK_LINK}>
        Back to your record
      </Link>

      <header>
        <h1 className="text-[length:var(--t-title)] leading-[1.12] [overflow-wrap:anywhere]">
          Send my record to my doctor
        </h1>
        <p className="mt-2 text-[var(--muted-foreground)]">
          Choose your doctor and send the handover summary from your own email app.
        </p>
      </header>

      <MailDoc summary={summary} ownerName={identity?.full_name ?? ""} doctors={doctors} />
    </div>
  );
}
