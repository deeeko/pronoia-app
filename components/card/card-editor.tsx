"use client";

import * as React from "react";
import Link from "next/link";
import { saveSettings } from "@/app/app/settings/actions";
import {
  savePrivacyCardVisibility,
  savePrivacySharing,
} from "@/app/app/settings/privacy-actions";
import { SaveStatus, useSaveStatus } from "@/components/join/save-status";
import { InlineSelect, ToggleRow } from "@/components/settings/ui";
import { Notice } from "@/components/ui/notice";
import { Tag } from "@/components/ui/tag";
import {
  cardFront,
  SHARE_KEYS,
  SHARE_LABELS,
  tickSummary,
  type CardFront,
  type ShareKey,
  type SharingChoices,
} from "@/lib/card";
import type { CardVisibility } from "@/lib/card-access";
import { CONTACT_KIND_LABELS, type EmergencyContact } from "@/lib/contacts";
import type { EssentialsInitial } from "@/lib/essentials";

export type CardEditorSettings = {
  cardVisibility: CardVisibility;
  showContactOnCard: boolean;
  cardContactId: string | null;
};

export function CardEditor({
  essentials,
  initialSharing,
  initialSettings,
  contacts,
  twoStepEnabled,
  sample = false,
  onFrontChange,
  onVisibilityChange,
  onRecordChanged,
}: {
  essentials: EssentialsInitial;
  initialSharing: SharingChoices;
  initialSettings: CardEditorSettings;
  contacts: EmergencyContact[];
  twoStepEnabled: boolean;
  sample?: boolean;
  onFrontChange?: (front: CardFront) => void;
  onVisibilityChange?: (visibility: CardVisibility) => void;
  onRecordChanged?: () => void;
}) {
  const [ticks, setTicks] = React.useState<SharingChoices>(initialSharing);
  const [visibility, setVisibility] = React.useState<CardVisibility>(
    initialSettings.cardVisibility,
  );
  const [showContact, setShowContact] = React.useState(initialSettings.showContactOnCard);
  const [contactId, setContactId] = React.useState<string | null>(initialSettings.cardContactId);
  const { state, run } = useSaveStatus();
  const disabled = !sample && !twoStepEnabled;
  const selectedContact = contacts.find((contact) => contact.id === contactId) ?? null;

  React.useEffect(() => {
    onFrontChange?.(cardFront(essentials, ticks));
  }, [essentials, ticks, onFrontChange]);

  React.useEffect(() => {
    onVisibilityChange?.(visibility);
  }, [visibility, onVisibilityChange]);

  const toggle = (key: ShareKey, on: boolean) => {
    if (disabled) return;
    const previous = ticks;
    setTicks((current) => ({ ...current, [key]: on }));
    void run(() =>
      sample ? Promise.resolve({ ok: true as const }) : savePrivacySharing(key, on),
    ).then((result) => {
      if (!result.ok) setTicks(previous);
      else onRecordChanged?.();
    });
  };

  const changeVisibility = async (next: CardVisibility) => {
    if (disabled || next === visibility) return;
    const previous = visibility;
    setVisibility(next);
    const result = await run(() =>
      sample ? Promise.resolve({ ok: true as const }) : savePrivacyCardVisibility(next),
    );
    if (!result.ok) setVisibility(previous);
    else onRecordChanged?.();
  };

  const changeShowContact = async (next: boolean) => {
    if (disabled) return;
    if (next && contacts.length === 0) return;
    const previousShow = showContact;
    const previousId = contactId;
    if (next) {
      const chosenId =
        contactId && contacts.some((contact) => contact.id === contactId)
          ? contactId
          : contacts[0]?.id ?? null;
      if (!chosenId) return;
      setShowContact(true);
      setContactId(chosenId);
      const result = await run(() =>
        sample
          ? Promise.resolve({ ok: true as const })
          : saveSettings({ showContactOnCard: true, cardContactId: chosenId }),
      );
      if (!result.ok) {
        setShowContact(previousShow);
        setContactId(previousId);
      } else onRecordChanged?.();
      return;
    }
    setShowContact(false);
    const result = await run(() =>
      sample
        ? Promise.resolve({ ok: true as const })
        : saveSettings({ showContactOnCard: false }),
    );
    if (!result.ok) setShowContact(previousShow);
    else onRecordChanged?.();
  };

  const changeContact = async (value: string) => {
    if (disabled) return;
    const nextId = value === "" ? null : value;
    const previous = contactId;
    setContactId(nextId);
    const result = await run(() =>
      sample
        ? Promise.resolve({ ok: true as const })
        : saveSettings({ cardContactId: nextId }),
    );
    if (!result.ok) setContactId(previous);
    else onRecordChanged?.();
  };

  return (
    <section
      id="edit-card"
      aria-labelledby="editCardHeading"
      className="scroll-mt-24 rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2
          id="editCardHeading"
          className="font-[family-name:var(--fh)] text-[length:var(--t-card)] leading-[1.2] font-extrabold"
        >
          Edit what shows on my card
        </h2>
        {sample ? (
          <Tag tone="plain" className="border border-[var(--border)]">
            Sample
          </Tag>
        ) : null}
      </div>
      <p className="mt-2 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
        Only ticked items show. Nothing is ticked for you.
      </p>
      <p className="mt-1 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
        Anything not answered shows as &ldquo;not answered&rdquo;.
      </p>
      <Link
        href="/app/settings/privacy"
        className="mt-2 inline-flex min-h-11 items-center rounded-[var(--r-btn)] font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline decoration-2 underline-offset-4 hover:decoration-[var(--health)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
      >
        Open Settings &gt; Privacy and sharing
      </Link>

      {disabled ? (
        <Notice kind="warning" className="mt-3">
          Changing this needs two-step verification first.{" "}
          <Link
            href="/app/settings/security/two-step"
            className="font-bold underline decoration-2 underline-offset-4"
          >
            Turn on two-step
          </Link>
        </Notice>
      ) : null}

      <div className="mt-3">
        <SaveStatus state={state} />
      </div>

      <fieldset className="tick-list mt-2" disabled={disabled}>
        <legend className="sr-only">Show on the card</legend>
        {SHARE_KEYS.map((key) => {
          const summary = tickSummary(essentials, key);
          const id = `card-edit-share-${key}`;
          return (
            <label key={key} htmlFor={id} className="tick-row">
              <input
                id={id}
                type="checkbox"
                checked={ticks[key]}
                disabled={disabled}
                onChange={(event) => toggle(key, event.target.checked)}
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

      <div className="mt-5 border-t border-[var(--border)] pt-4">
        <h3 className="font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold">
          Who can see my card
        </h3>
        <fieldset className="mt-2 grid gap-2" disabled={disabled}>
          <legend className="sr-only">Who can see my card</legend>
          <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--bg)] p-3">
            <input
              type="radio"
              name="cardEditVisibility"
              value="protected"
              checked={visibility === "protected"}
              onChange={() => void changeVisibility("protected")}
              disabled={disabled}
              className="mt-1 size-4 shrink-0 accent-[var(--primary)]"
            />
            <span>
              <span className="block font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold">
                Protected (recommended)
              </span>
              <span className="mt-0.5 block text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                Only your response team, responders and hospitals with a code.
              </span>
            </span>
          </label>
          <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--bg)] p-3">
            <input
              type="radio"
              name="cardEditVisibility"
              value="open"
              checked={visibility === "open"}
              onChange={() => void changeVisibility("open")}
              disabled={disabled}
              className="mt-1 size-4 shrink-0 accent-[var(--primary)]"
            />
            <span>
              <span className="block font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold">
                Open
              </span>
              <span className="mt-0.5 block text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                Anyone who scans your QR sees what you ticked.
              </span>
            </span>
          </label>
        </fieldset>
        {visibility === "open" ? (
          <Notice kind="warning" className="mt-3">
            Open means anyone who scans your QR sees what you ticked. Use Protected if you are not
            sure.
          </Notice>
        ) : null}
      </div>

      <div className="mt-5 border-t border-[var(--border)] pt-4">
        <h3 className="font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold">
          Emergency contact on the card
        </h3>
        {contacts.length === 0 ? (
          <p className="mt-2 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
            No contacts yet.{" "}
            <Link
              href="/app/settings/emergency#response-team"
              className="font-bold text-[var(--primary)] underline decoration-2 underline-offset-4 hover:decoration-[var(--health)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
            >
              Add contacts in Settings &gt; Emergency
            </Link>
          </p>
        ) : (
          <div className="mt-2 grid gap-3">
            <ToggleRow
              label="Show a contact on the card"
              hint="A stranger sees their first name and a call button."
              checked={showContact}
              onChange={(next) => void changeShowContact(next)}
              disabled={disabled}
            />
            {showContact ? (
              <>
                <InlineSelect
                  id="cardEditContact"
                  label="Contact on the card"
                  value={contactId ?? ""}
                  onChange={(value) => void changeContact(value)}
                  disabled={disabled}
                >
                  <option value="">Choose a contact</option>
                  {contacts.map((contact) => (
                    <option key={contact.id} value={contact.id}>
                      {contact.firstName}
                      {contact.relationship ? ` (${contact.relationship})` : ""}
                      {contact.kind !== "contact"
                        ? ` · ${CONTACT_KIND_LABELS[contact.kind]}`
                        : ""}
                    </option>
                  ))}
                </InlineSelect>
                {selectedContact ? (
                  <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                    On the card: Call {selectedContact.firstName}
                  </p>
                ) : (
                  <p className="text-[length:var(--t-small)] font-bold text-[var(--text)]">
                    Choose one contact to show on the card.
                  </p>
                )}
              </>
            ) : null}
          </div>
        )}
      </div>
    </section>
  );
}
