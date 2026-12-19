"use client";

import * as React from "react";
import Link from "next/link";
import { Image as ImageIcon, Pencil, Printer, RotateCcw } from "lucide-react";
import { CardBackFace, CardFrontFace } from "@/components/card/card-faces";
import { CardEditor } from "@/components/card/card-editor";
import { CardOutOfDateNotice } from "@/components/card/card-out-of-date-notice";
import {
  drawHomeScreen,
  drawLockScreen,
  saveHomeScreen,
  saveLockScreen,
} from "@/components/card/lock-screen";
import { buttonVariants } from "@/components/ui/button";
import { Dialog, DialogClose, DialogDescription, DialogPopup, DialogTitle } from "@/components/ui/dialog";
import { Tag } from "@/components/ui/tag";
import { useOnline } from "@/components/ui/app-shell";
import { ErrorText } from "@/components/join/save-status";
import { readOfflineCache, writeOfflineCache, type CachedCard, type CachedRegionPack } from "@/lib/offline";
import { printedMonth, type CardFront, type SharingChoices } from "@/lib/card";
import type { CardVisibility } from "@/lib/card-access";
import type { EmergencyContact } from "@/lib/contacts";
import type { EssentialsInitial } from "@/lib/essentials";
import { cn } from "@/lib/utils";
import type { CardActionResult } from "@/app/app/card/actions";

type CardState = { publicToken: string; createdAt: string; printed: string; qrText: string };

const wrapSafe =
  "h-auto min-h-12 min-w-0 whitespace-normal py-2.5 text-center leading-[1.2] font-bold";
const bodyFace = { fontFamily: "var(--fb)" } as const;

export function CardManager({
  initialCard,
  front: initialFront,
  pack,
  makeMyCard,
  makeNewCode,
  essentials,
  initialSharing,
  cardVisibility,
  lastUpdated,
  outOfDate: initialOutOfDate,
  showContactOnCard,
  cardContactId,
  contacts,
  twoStepEnabled,
}: {
  initialCard: CardState | null;
  front: CardFront;
  pack: CachedRegionPack;
  makeMyCard: () => Promise<CardActionResult>;
  makeNewCode: () => Promise<CardActionResult>;
  essentials: EssentialsInitial;
  initialSharing: SharingChoices;
  cardVisibility: CardVisibility;
  lastUpdated: string | null;
  outOfDate: boolean;
  showContactOnCard: boolean;
  cardContactId: string | null;
  contacts: EmergencyContact[];
  twoStepEnabled: boolean;
}) {
  const [card, setCard] = React.useState<CardState | null>(initialCard);
  const [front, setFront] = React.useState<CardFront>(initialFront);
  const [visibility, setVisibility] = React.useState<CardVisibility>(cardVisibility);
  const [outOfDate, setOutOfDate] = React.useState(initialOutOfDate);
  const [lastUpdatedLabel, setLastUpdatedLabel] = React.useState(lastUpdated);
  const [back, setBack] = React.useState(false);
  const [pictureBusy, setPictureBusy] = React.useState<"lock" | "home" | null>(null);
  const [making, setMaking] = React.useState(false);
  const [replacing, setReplacing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const online = useOnline();

  React.useEffect(() => {
    if (online) return;
    const cached = readOfflineCache();
    if (cached?.card) {
      const next = cached.card;
      setCard({ publicToken: "", createdAt: "", printed: next.printed, qrText: next.qrText });
      setFront(next.front);
    }
  }, [online]);

  const cacheCard = (next: CardState, nextFront: CardFront): CachedCard => ({
    front: nextFront,
    qrText: next.qrText,
    printed: next.printed,
  });

  const saveCardCache = (next: CardState | null, nextFront: CardFront) => {
    writeOfflineCache(pack, next ? cacheCard(next, nextFront) : null);
  };

  const handleFrontChange = React.useCallback(
    (nextFront: CardFront) => {
      setFront(nextFront);
      if (card) {
        writeOfflineCache(pack, {
          front: nextFront,
          qrText: card.qrText,
          printed: card.printed,
        });
      }
    },
    [card, pack],
  );

  const handleMakeMyCard = async () => {
    if (making) return;
    setMaking(true);
    setError(null);
    const result = await makeMyCard();
    if (result.ok) {
      setCard(result.card);
      setOutOfDate(false);
      saveCardCache(result.card, initialFront);
    } else {
      setError(result.error);
    }
    setMaking(false);
  };

  const handleMakeNewCode = async () => {
    if (replacing) return;
    setReplacing(true);
    setError(null);
    const result = await makeNewCode();
    if (result.ok) {
      setCard(result.card);
      setOutOfDate(false);
      saveCardCache(result.card, front);
      setDialogOpen(false);
    } else {
      setError(result.error);
    }
    setReplacing(false);
  };

  const foot = card ? `Printed ${card.printed} · Scan for first aid` : "";

  const lockScreen = async () => {
    if (pictureBusy || !card) return;
    setPictureBusy("lock");
    setError(null);
    try {
      const canvas = await drawLockScreen(front, card.qrText, foot);
      await saveLockScreen(canvas, "pronoia-lock-screen.png");
    } catch {
      setError("The picture wasn't made. Try again.");
    } finally {
      setPictureBusy(null);
    }
  };

  const homeScreen = async () => {
    if (pictureBusy || !card) return;
    setPictureBusy("home");
    setError(null);
    try {
      const canvas = await drawHomeScreen(front, card.qrText);
      await saveHomeScreen(canvas, "pronoia-home-screen.png");
    } catch {
      setError("The picture wasn't made. Try again.");
    } finally {
      setPictureBusy(null);
    }
  };

  return (
    <div className="mx-auto grid w-full max-w-[640px] gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[length:var(--t-section)]">Your emergency card</h2>
        <Tag tone={card ? "record" : "plain"}>{card ? "Active" : "No card yet"}</Tag>
      </div>

      {!card ? (
        <section
          aria-labelledby="noCardHeading"
          className="rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
        >
          <h3 id="noCardHeading" className="text-[length:var(--t-card)]">
            Make your card
          </h3>
          <p className="mt-2">
            Your card shows only what you ticked on step 8. Make it now, then print it or save it to your lock screen.
          </p>
          <button
            type="button"
            onClick={handleMakeMyCard}
            disabled={making}
            style={bodyFace}
            className={cn(buttonVariants({ variant: "default" }), wrapSafe, "mt-4 w-full")}
          >
            {making ? "Making your card…" : "Make my card"}
          </button>
          <a
            href="#edit-card"
            style={bodyFace}
            className={cn(
              buttonVariants({ variant: "outline" }),
              wrapSafe,
              "mt-3 w-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
            )}
          >
            <Pencil aria-hidden="true" />
            Edit what shows
          </a>
        </section>
      ) : (
        <section
          aria-label="Your emergency card"
          className="rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
        >
          <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
            Printed {card.printed}. The QR code opens your public card.
          </p>
          {lastUpdatedLabel ? (
            <p className="mt-1 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
              Last updated {lastUpdatedLabel}.
            </p>
          ) : null}
          <p className="mt-2 text-[length:var(--t-small)] leading-[1.45] text-[var(--muted-foreground)]">
            {visibility === "protected"
              ? "Anyone who scans the QR sees first aid and the call button. Your medical details open only for your response team, responders and hospitals with a code."
              : "Anyone who scans the QR sees the details you ticked."}
          </p>
          {outOfDate ? <CardOutOfDateNotice /> : null}

          <div
            className="wallet app-card mx-0 mt-5 cursor-pointer"
            onClick={() => setBack((b) => !b)}
          >
            <div className={cn("flip", back && "back")}>
              <CardFrontFace front={front} qrText={card.qrText} foot={foot} hidden={back} />
              <CardBackFace hidden={!back} />
            </div>
          </div>
          <p className="sr-only" aria-live="polite">
            {back ? "Showing the paramedic side." : "Showing the front of the card."}
          </p>

          <button
            type="button"
            aria-pressed={back}
            onClick={() => setBack((b) => !b)}
            style={bodyFace}
            className={cn(buttonVariants({ variant: "outline", size: "sm" }), wrapSafe, "mt-3.5 min-h-11")}
          >
            Turn the card over
          </button>

          <div className="mt-6 grid gap-3 min-[600px]:grid-cols-2">
            <a
              href="#edit-card"
              style={bodyFace}
              className={cn(
                buttonVariants({ variant: "outline" }),
                wrapSafe,
                "min-[600px]:col-span-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
              )}
            >
              <Pencil aria-hidden="true" />
              Edit what shows
            </a>
            <Link
              href="/app/card/print"
              style={bodyFace}
              className={cn(buttonVariants({ variant: "outline" }), wrapSafe)}
            >
              <Printer aria-hidden="true" />
              Print it
            </Link>
            <button
              type="button"
              onClick={lockScreen}
              disabled={pictureBusy !== null}
              style={bodyFace}
              className={cn(buttonVariants({ variant: "outline" }), wrapSafe)}
            >
              <ImageIcon aria-hidden="true" />
              {pictureBusy === "lock" ? "Making the picture..." : "Save lock-screen picture"}
            </button>
            <button
              type="button"
              onClick={homeScreen}
              disabled={pictureBusy !== null}
              style={bodyFace}
              className={cn(buttonVariants({ variant: "outline" }), wrapSafe, "min-[600px]:col-span-2")}
            >
              <ImageIcon aria-hidden="true" />
              {pictureBusy === "home" ? "Making the picture..." : "Save home-screen picture"}
            </button>
            <button
              type="button"
              onClick={() => {
                setError(null);
                setDialogOpen(true);
              }}
              style={bodyFace}
              className={cn(buttonVariants({ variant: "default" }), wrapSafe, "min-[600px]:col-span-2")}
            >
              <RotateCcw aria-hidden="true" />
              Make a new code
            </button>
          </div>
          <p className="mt-3 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
            Both pictures stay on your phone. The home-screen picture has a bigger code and says
            &ldquo;Scan to help me&rdquo;.
          </p>
        </section>
      )}

      <CardEditor
        essentials={essentials}
        initialSharing={initialSharing}
        initialSettings={{ cardVisibility, showContactOnCard, cardContactId }}
        contacts={contacts}
        twoStepEnabled={twoStepEnabled}
        onFrontChange={handleFrontChange}
        onVisibilityChange={setVisibility}
        onRecordChanged={() => {
          if (card) {
            setOutOfDate(true);
            setLastUpdatedLabel(printedMonth(new Date()));
          }
        }}
      />

      {error ? (
        <p className="mt-2 text-[length:var(--t-small)]" role="alert">
          <ErrorText>{error}</ErrorText>
        </p>
      ) : null}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogPopup>
          <div className="sheet-box">
            <DialogTitle className="text-[length:var(--t-section)]">Make a new code?</DialogTitle>
            <DialogDescription>
              Your old code stops working. Print or save the new card.
            </DialogDescription>
            {error ? (
              <p role="alert" className="text-[length:var(--t-small)]">
                <ErrorText>{error}</ErrorText>
              </p>
            ) : null}
            <div className="grid gap-2 min-[420px]:grid-cols-2">
              <button
                type="button"
                onClick={handleMakeNewCode}
                disabled={replacing}
                style={bodyFace}
                className={cn(buttonVariants({ variant: "default" }), wrapSafe)}
              >
                {replacing ? "Making a new code…" : "Make a new code"}
              </button>
              <DialogClose
                style={bodyFace}
                className={cn(buttonVariants({ variant: "outline" }), wrapSafe)}
              >
                Cancel
              </DialogClose>
            </div>
          </div>
        </DialogPopup>
      </Dialog>
    </div>
  );
}
