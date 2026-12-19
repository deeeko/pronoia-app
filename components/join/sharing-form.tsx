"use client";

import * as React from "react";
import type { SaveResult } from "@/app/join/actions";
import { CardFrontFace } from "@/components/card/card-faces";
import {
  cardFront,
  SHARE_KEYS,
  SHARE_LABELS,
  tickSummary,
  type ShareKey,
  type SharingChoices,
} from "@/lib/card";
import type { EssentialsInitial } from "@/lib/essentials";
import { SaveStatus, useSaveStatus } from "./save-status";

/*
 * Step 8, What a stranger sees (DESIGN-SCREENS 2.5): one tick per essential,
 * nothing ticked for you, each showing the owner's own answer. The card preview
 * changes as the ticks change: beside them on laptops, below them on phones.
 * Ticks save as they change and are also sent with "Make my card" (form=…).
 */
export function SharingForm({
  essentials,
  initial,
  qrText,
  formId,
  saveSharing,
  disabled = false,
}: {
  essentials: EssentialsInitial;
  initial: SharingChoices;
  qrText: string;
  formId: string;
  saveSharing: (key: string, on: boolean) => Promise<SaveResult>;
  disabled?: boolean;
}) {
  const [ticks, setTicks] = React.useState<SharingChoices>(initial);
  const { state, run } = useSaveStatus();
  const front = cardFront(essentials, ticks);

  const toggle = (key: ShareKey, on: boolean) => {
    if (disabled) return;
    setTicks((t) => ({ ...t, [key]: on }));
    void run(() => saveSharing(key, on));
  };

  return (
    <div className="mt-6 grid items-start gap-6 min-[1180px]:grid-cols-2">
      <div>
        <fieldset className="tick-list" disabled={disabled}>
          <legend className="sr-only">Show on the card</legend>
          {SHARE_KEYS.map((key) => {
            const summary = tickSummary(essentials, key);
            const id = `share-${key}`;
            return (
              <label key={key} htmlFor={id} className="tick-row">
                <input
                  id={id}
                  type="checkbox"
                  name="share"
                  value={key}
                  form={formId}
                  checked={ticks[key]}
                  disabled={disabled}
                  onChange={(e) => toggle(key, e.target.checked)}
                  className="tick-box"
                />
                <span className="min-w-0">
                  <b className="block font-[family-name:var(--fh)] text-[length:var(--base)] leading-[1.25] font-extrabold">
                    {SHARE_LABELS[key]}
                  </b>
                  <small
                    className={
                      summary
                        ? "block text-[length:var(--t-small)] leading-[1.4] break-words text-[var(--muted-foreground)]"
                        : "block text-[length:var(--t-small)] leading-[1.4] text-[var(--muted-foreground)] italic"
                    }
                  >
                    {summary ?? "Not answered"}
                  </small>
                </span>
              </label>
            );
          })}
        </fieldset>
        <SaveStatus state={state} className="mt-3" />
      </div>

      <section aria-labelledby="pv-title" className="min-[1180px]:sticky min-[1180px]:top-24">
        <h2 id="pv-title" className="mb-2.5 font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold">
          Your card, as it will look
        </h2>
        <div className="wallet app-card mx-0 max-w-[440px]" aria-live="polite">
          <div className="flip">
            <CardFrontFace front={front} qrText={qrText} foot="Scan for first aid" />
          </div>
        </div>
        <p className="mt-2 max-w-[440px] text-[length:var(--t-small)] leading-[1.4] text-[var(--muted-foreground)]">
          The QR code opens first aid and the local number. It never holds your full record or a code.
        </p>
      </section>
    </div>
  );
}
