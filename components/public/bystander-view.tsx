"use client";

import * as React from "react";
import Link from "next/link";
import { Lock, Phone } from "lucide-react";
import { redeemResponderCode } from "@/app/responder/actions";
import { CallBar, FirstAidFlow } from "@/components/public/first-aid";
import { CodeEntry } from "@/components/ui/code-entry";
import { Tag } from "@/components/ui/tag";
import { normaliseResponderCode } from "@/engine/responder";
import { SHARE_LABELS, printedMonth } from "@/lib/card";
import {
  isProtectedPublicCard,
  publicEssentialsFromRecord,
  type PublicCard,
  type PublicCardEssential,
} from "@/lib/card-access";
import { toE164 } from "@/lib/contacts";
import { bloodGroupLabel } from "@/lib/essentials";
import { GLOBAL_PACK, packByCode } from "@/lib/regions";

export type { PublicCard, PublicCardEssential } from "@/lib/card-access";

const NONE_LINES: Record<"allergies" | "medications" | "conditions" | "devices", string> = {
  allergies: "No known allergies",
  medications: "Takes no regular medicines",
  conditions: "No known conditions",
  devices: "No implants or devices",
};

const LISTED_LEAD: Record<"allergies" | "medications" | "conditions" | "devices", string> = {
  allergies: "Allergic to",
  medications: "Takes",
  conditions: "Lives with",
  devices: "Has",
};

function inSentence(name: string): string {
  const t = name.trim();
  if (t.length > 1 && t[1] === t[1].toUpperCase() && t[1] !== t[1].toLowerCase()) return t;
  return t.charAt(0).toLowerCase() + t.slice(1);
}

function essentialLine(essential: PublicCardEssential): {
  large?: string;
  text?: string;
  muted?: boolean;
} {
  if (essential.key === "blood_group") {
    if (essential.value === "not_answered") {
      return { text: "Blood group not answered", muted: true };
    }
    if (essential.value === "not_known") return { text: "Blood group not known" };
    return { large: bloodGroupLabel(essential.value) };
  }

  if (essential.key === "pregnancy") {
    if (essential.value === "yes") return { text: "Pregnant" };
    if (essential.value === "no") return { text: "Not pregnant" };
    return { text: "Pregnancy not answered", muted: true };
  }

  const names = Array.isArray(essential.names) ? essential.names : [];
  if (essential.status === "none") return { text: NONE_LINES[essential.key] };
  if (essential.status === "listed" && names.length > 0) {
    return {
      text: `${LISTED_LEAD[essential.key]} ${names.map(inSentence).join(", ")}`,
    };
  }
  return { text: `${SHARE_LABELS[essential.key]} not answered`, muted: true };
}

function EssentialsCard({
  heading,
  essentials,
  cardCreatedAt,
}: {
  heading: string;
  essentials: PublicCardEssential[];
  cardCreatedAt: string;
}) {
  return (
    <section
      aria-labelledby="essentialsHeading"
      className="mt-4 rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
    >
      <h2 id="essentialsHeading" className="text-[length:var(--t-card)]">
        {heading}
      </h2>
      {essentials.length === 0 ? (
        <p className="mt-3 text-[var(--muted-foreground)] italic">Nothing was shared on this card.</p>
      ) : (
        <ul className="mt-3 grid gap-3">
          {essentials.map((essential, index) => {
            const line = essentialLine(essential);
            return (
              <li key={`${essential.key}-${index}`}>
                {line.large ? (
                  <>
                    <p className="text-[length:var(--t-small)] font-bold text-[var(--muted-foreground)]">
                      Blood group
                    </p>
                    <p className="font-[family-name:var(--fh)] text-[length:var(--t-title)] leading-none font-extrabold text-[var(--text)]">
                      {line.large}
                    </p>
                  </>
                ) : (
                  <p
                    className={
                      line.muted
                        ? "text-[length:var(--t-card)] font-semibold text-[var(--muted-foreground)] italic"
                        : "text-[length:var(--t-card)] font-bold text-[var(--text)]"
                    }
                  >
                    {line.text}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-4 border-t border-[var(--border)] pt-3 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
        Card made {printedMonth(cardCreatedAt)}
      </p>
    </section>
  );
}

export function BystanderView({
  card,
  sample = false,
  team = false,
  cardToken = "",
  sampleUnlockedEssentials,
}: {
  card: PublicCard;
  sample?: boolean;
  team?: boolean;
  cardToken?: string;
  sampleUnlockedEssentials?: PublicCardEssential[];
}) {
  const pack = packByCode(card.country);
  const callNumber = pack.numbers.main;
  const protectedCard = isProtectedPublicCard(card);
  const openCard = protectedCard ? null : card;
  const firstName = openCard?.first_name?.trim() || null;
  const contact = openCard?.contact ?? null;
  const contactPhone = contact?.phone
    ? toE164(card.country, contact.phone) || contact.phone
    : "";
  const unlockKey = cardToken
    ? `pronoia.responder.unlocked.${cardToken.trim().toLowerCase()}`
    : "";

  const [code, setCode] = React.useState("");
  const [unlockMessage, setUnlockMessage] = React.useState<string | null>(null);
  const [unlockBusy, setUnlockBusy] = React.useState(false);
  const [unlockedEssentials, setUnlockedEssentials] = React.useState<PublicCardEssential[] | null>(
    null,
  );

  const locked = protectedCard && unlockedEssentials === null;
  const shownEssentials = protectedCard ? unlockedEssentials : openCard?.essentials ?? null;

  const unlock = async (value: string) => {
    const clean = normaliseResponderCode(value);
    if (clean.length !== 6) {
      setUnlockMessage("Enter all six digits.");
      return;
    }
    setUnlockMessage(null);

    if (sample) {
      if (clean === "482913") {
        setUnlockedEssentials(sampleUnlockedEssentials ?? []);
        setCode("");
        return;
      }
      setUnlockMessage("That code is not right. Try again.");
      return;
    }

    if (!cardToken) {
      setUnlockMessage("This card link is incomplete.");
      return;
    }

    setUnlockBusy(true);
    try {
      const result = await redeemResponderCode(cardToken, clean);
      if (!result.ok) {
        setUnlockMessage(result.error);
        return;
      }
      if (result.status === "ok") {
        setUnlockedEssentials(publicEssentialsFromRecord(result.record));
        setCode("");
        if (unlockKey && typeof window !== "undefined") {
          try {
            window.sessionStorage.setItem(unlockKey, JSON.stringify(result.record));
          } catch {
            // The full record link still opens the responder page if storage is blocked.
          }
        }
        return;
      }
      if (result.status === "locked") {
        setUnlockMessage("This code is locked. Ask the person to show a new code.");
        return;
      }
      if (result.status === "expired") {
        setUnlockMessage("This code has expired. Ask the person to show a new code.");
        return;
      }
      setUnlockMessage("That code is not right. Try again.");
    } catch {
      setUnlockMessage("The code couldn't be checked. Check your connection and try again.");
    } finally {
      setUnlockBusy(false);
    }
  };

  return (
    <div className="min-h-svh bg-[var(--bg)] text-[var(--primary)]">
      {sample ? (
        <div className="bg-[var(--leaf-tint)] px-4 py-3 text-center font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)]">
          Sample preview. This is invented data, not a real person.
        </div>
      ) : null}

      <header className="bg-[var(--emergency)] px-4 pt-5 pb-5 text-[var(--emergency-foreground)]">
        <div className="mx-auto flex w-full max-w-[640px] flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[length:var(--t-section)] leading-tight sm:text-[length:var(--t-title)]">
              Emergency help{firstName ? ` for ${firstName}` : ""}
            </h1>
            {team ? (
              <Tag tone="plain" className="border border-[var(--border)]">
                Response team
              </Tag>
            ) : null}
          </div>
          {contact?.first_name && contactPhone ? (
            <a
              href={`tel:${contactPhone}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--r-btn)] bg-[var(--emergency-foreground)] px-3.5 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold whitespace-nowrap text-[var(--emergency)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
            >
              <Phone aria-hidden="true" className="size-4" />
              Call {contact.first_name}
            </a>
          ) : null}
        </div>
      </header>

      <main className="mx-auto w-full max-w-[640px] px-4 pt-4 pb-32">
        <section
          aria-labelledby="callHeading"
          className="rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
        >
          <h2 id="callHeading" className="text-[length:var(--t-card)]">
            Call for help now
          </h2>
          <p className="mt-1 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
            {pack.country === GLOBAL_PACK.country
              ? "Emergency number for where you are"
              : `Emergency number in ${pack.country}`}
          </p>
          <p className="mt-2 font-[family-name:var(--fm)] text-[length:var(--t-title)] leading-none font-medium [font-feature-settings:'tnum'_1] tabular-nums">
            {callNumber}
          </p>
          <a
            className="mt-4 flex min-h-16 w-full items-center justify-center gap-2.5 rounded-[var(--r-btn)] bg-[var(--emergency)] px-6 font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold text-[var(--emergency-foreground)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
            href={`tel:${callNumber}`}
          >
            <Phone aria-hidden="true" className="size-6" />
            Call {callNumber}
          </a>
          <p className="mt-3 font-bold">Put the call on speaker.</p>
          <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
            The call-taker&apos;s instructions come first.
          </p>
        </section>

        {locked ? (
          <section
            aria-labelledby="lockedHeading"
            className="mt-4 rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
          >
            <div className="flex items-start gap-3">
              <Lock aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-[var(--primary)]" />
              <div>
                <h2 id="lockedHeading" className="text-[length:var(--t-card)]">
                  Medical details are private
                </h2>
                <p className="mt-1 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                  If you are a responder or hospital, enter the code from the person&apos;s phone.
                </p>
                {protectedCard && !card.has_essentials ? (
                  <p className="mt-2 text-[length:var(--t-small)] font-bold text-[var(--primary)]">
                    No medical details are shared yet.
                  </p>
                ) : null}
              </div>
            </div>
            <div className="mt-4">
              <CodeEntry
                value={code}
                onChange={(value) => {
                  setCode(value);
                  if (unlockMessage) setUnlockMessage(null);
                }}
                onComplete={(value) => void unlock(value)}
                label="Responder code"
                hint="Six digits, shown as 3+3."
                disabled={unlockBusy}
              />
            </div>
            {sample ? (
              <p className="mt-2 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                Sample code: 482 913
              </p>
            ) : null}
            {unlockMessage ? (
              <p
                role="alert"
                className="mt-3 text-[length:var(--t-small)] font-bold text-[var(--primary)]"
              >
                {unlockMessage}
              </p>
            ) : null}
            <div className="mt-4">
              <button
                type="button"
                onClick={() => void unlock(code)}
                disabled={unlockBusy || code.length !== 6}
                className="flex min-h-16 w-full items-center justify-center rounded-[var(--r-btn)] bg-[var(--primary)] px-4 font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold text-[var(--surface)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] disabled:pointer-events-none disabled:opacity-50"
              >
                {unlockBusy ? "Checking..." : "Unlock"}
              </button>
            </div>
          </section>
        ) : shownEssentials !== null ? (
          <>
            <EssentialsCard
              heading={protectedCard ? "Medical details" : "What they chose to share"}
              essentials={shownEssentials}
              cardCreatedAt={card.card_created_at}
            />
            {protectedCard && cardToken ? (
              <div className="mt-4">
                <Link
                  href={`/responder?t=${encodeURIComponent(cardToken)}`}
                  className="flex min-h-16 w-full items-center justify-center rounded-[var(--r-btn)] border-[1.5px] border-[var(--text)] bg-[var(--surface)] px-4 font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold text-[var(--primary)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
                >
                  Open the full record
                </Link>
              </div>
            ) : null}
          </>
        ) : null}

        <div className="mt-4">
          <FirstAidFlow />
        </div>
      </main>

      <CallBar callNumber={callNumber} />
    </div>
  );
}
