"use client";

import * as React from "react";
import Link from "next/link";
import { saveSettings } from "@/app/app/settings/actions";
import {
  createDoctorLink,
  createTeamInvite,
  deleteMyAccount,
  downloadEverything,
  revokeDoctorLink,
  savePrivacyCardVisibility,
  savePrivacySharing,
  withdrawConsent,
  type CreatedDoctorLink,
} from "@/app/app/settings/privacy-actions";
import type { SaveResult } from "@/app/join/actions";
import type { SaveState } from "@/components/join/save-status";
import { SharingForm } from "@/components/join/sharing-form";
import { SettingsDeepLink } from "@/components/settings/settings-deep-link";
import {
  BackToSettings,
  InlineSelect,
  SettingsCard,
  SettingsLinkRow,
  ToggleRow,
} from "@/components/settings/ui";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { Notice } from "@/components/ui/notice";
import { Tag } from "@/components/ui/tag";
import { cardFront, printedMonth, type SharingChoices } from "@/lib/card";
import type { CardVisibility } from "@/lib/card-access";
import {
  doctorLinkUrl,
  doctorRequestUrl,
  formatDoctorCode,
} from "@/engine/doctor";
import { CONTACT_KIND_LABELS, type EmergencyContact } from "@/lib/contacts";
import type { DoctorLinkEntry, DoctorRequestEntry } from "@/lib/data/doctor";
import type {
  CardViewEntry,
  ConsentEntry,
  ResponderAccessEntry,
} from "@/lib/data/privacy";
import type { EssentialsInitial } from "@/lib/essentials";
import {
  readKeepCardOnPhone,
  readOfflineCache,
  writeKeepCardOnPhone,
  writeOfflineCache,
  type CachedRegionPack,
} from "@/lib/offline";
import { clearPrivateOfflineData } from "@/lib/private-data";
import type { PersonSettings, SettingsPatch } from "@/lib/settings";
import {
  teamInviteStatusLabel,
  teamInviteUrl,
  type TeamInviteEntry,
} from "@/lib/team";
import { cn } from "@/lib/utils";

export type PrivacySettingsProps = {
  settings: PersonSettings;
  essentials: EssentialsInitial;
  sharing: SharingChoices;
  qrText: string;
  liveLink: string | null;
  cardPrinted: string | null;
  contacts: EmergencyContact[];
  views: CardViewEntry[];
  responderAccess?: ResponderAccessEntry[];
  consents: ConsentEntry[];
  offlinePack: CachedRegionPack;
  teamInvites: TeamInviteEntry[];
  doctorLinks: DoctorLinkEntry[];
  doctorRequests: DoctorRequestEntry[];
  ownerToken: string | null;
  siteUrl: string;
  twoStepEnabled: boolean;
  sample?: boolean;
};

function TwoStepLockedNote() {
  return (
    <Notice kind="warning" className="mt-3">
      Changing this needs two-step verification first.{" "}
      <Link
        href="/app/settings/security/two-step"
        className="font-bold underline decoration-2 underline-offset-4"
      >
        Turn on two-step
      </Link>
    </Notice>
  );
}

type NoticeState = { kind: "saved" | "error"; message: string } | null;

function toSaveState(notice: NoticeState, saving = false): SaveState {
  if (saving) return { kind: "saving" };
  if (!notice) return { kind: "idle" };
  return notice.kind === "saved" ? { kind: "saved" } : { kind: "error", message: notice.message };
}

function formatDateTime(iso: string, timeZone?: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    ...(timeZone ? { timeZone } : {}),
  });
}

function cardLabel(view: CardViewEntry): string {
  if (!view.cardCreatedAt) return "Card";
  return `Card made ${printedMonth(view.cardCreatedAt)}${view.cardRevokedAt ? " (replaced)" : ""}`;
}

function cardViewLabel(view: CardViewEntry): string {
  const label = cardLabel(view);
  return view.detail?.trim() ? `${view.detail.trim()} · ${label}` : label;
}

function latestInviteForContact(
  invites: readonly TeamInviteEntry[],
  contactId: string,
): TeamInviteEntry | null {
  return (
    [...invites]
      .filter((invite) => invite.contactId === contactId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null
  );
}

function consentKindLabel(kind: string): string {
  return kind === "account_and_privacy" ? "Account and privacy" : kind.replace(/_/g, " ");
}

export function PrivacySettings({
  settings,
  essentials,
  sharing,
  qrText,
  liveLink,
  cardPrinted,
  contacts,
  views,
  responderAccess = [],
  consents,
  offlinePack,
  teamInvites,
  doctorLinks,
  doctorRequests,
  ownerToken,
  siteUrl,
  twoStepEnabled,
  sample = false,
}: PrivacySettingsProps) {
  const [doctorLinkList, setDoctorLinkList] = React.useState<DoctorLinkEntry[]>(doctorLinks);
  const [doctorLabel, setDoctorLabel] = React.useState("");
  const [newDoctorLink, setNewDoctorLink] = React.useState<CreatedDoctorLink | null>(null);
  const [doctorLinkNotice, setDoctorLinkNotice] = React.useState<NoticeState>(null);
  const [doctorLinkBusy, setDoctorLinkBusy] = React.useState(false);
  const [doctorCancelBusy, setDoctorCancelBusy] = React.useState<string | null>(null);
  const [visibility, setVisibility] = React.useState<CardVisibility>(settings.cardVisibility);
  const [visibilityNotice, setVisibilityNotice] = React.useState<NoticeState>(null);
  const [visibilitySaving, setVisibilitySaving] = React.useState(false);
  const [invites, setInvites] = React.useState<TeamInviteEntry[]>(teamInvites);
  const [inviteNotice, setInviteNotice] = React.useState<NoticeState>(null);
  const [inviteBusy, setInviteBusy] = React.useState<string | null>(null);
  const [showContact, setShowContact] = React.useState(settings.showContactOnCard);
  const [contactId, setContactId] = React.useState<string | null>(settings.cardContactId);
  const [contactNotice, setContactNotice] = React.useState<NoticeState>(null);
  const [contactSaving, setContactSaving] = React.useState(false);
  const [copyNote, setCopyNote] = React.useState<string | null>(null);
  const [consentNotice, setConsentNotice] = React.useState<NoticeState>(null);
  const [consentDialogOpen, setConsentDialogOpen] = React.useState(false);
  const [consentBusy, setConsentBusy] = React.useState(false);
  const [consentError, setConsentError] = React.useState<string | null>(null);
  const [exportBusy, setExportBusy] = React.useState(false);
  const [exportNotice, setExportNotice] = React.useState<NoticeState>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [deleteBusy, setDeleteBusy] = React.useState(false);
  const [deleteNotice, setDeleteNotice] = React.useState<NoticeState>(null);
  const [keepCard, setKeepCard] = React.useState(false);
  const [keepCardNotice, setKeepCardNotice] = React.useState<NoticeState>(null);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => setMounted(true), []);

  React.useEffect(() => {
    const keep = readKeepCardOnPhone();
    setKeepCard(keep);
    if (!keep) {
      const cached = readOfflineCache();
      writeOfflineCache(cached?.pack ?? offlinePack, null, false);
    }
  }, [offlinePack]);

  const selectedContact = contacts.find((contact) => contact.id === contactId) ?? null;
  const activeConsent = consents.some((consent) => !consent.withdrawnAt);
  const timeZone = mounted ? undefined : "UTC";
  const visibilityStatus = toSaveState(visibilityNotice, visibilitySaving);
  const contactStatus = toSaveState(contactNotice, contactSaving);
  const doctorLinkStatus = toSaveState(
    doctorLinkNotice,
    doctorLinkBusy || doctorCancelBusy !== null,
  );
  const keepCardStatus = toSaveState(keepCardNotice);

  const persistSettings = async (patch: SettingsPatch, success: string | null) => {
    if (sample) {
      if (success) setContactNotice({ kind: "saved", message: success });
      return { ok: true as const };
    }
    setContactSaving(true);
    try {
      const result = await saveSettings(patch);
      if (result.ok) {
        setContactNotice(success ? { kind: "saved", message: success } : null);
      } else {
        setContactNotice({ kind: "error", message: result.error });
      }
      return result;
    } catch {
      const failed = {
        ok: false as const,
        error: "Not saved. Check your connection.",
      };
      setContactNotice({ kind: "error", message: failed.error });
      return failed;
    } finally {
      setContactSaving(false);
    }
  };

  const saveSharingForSettings = React.useCallback(
    async (key: string, on: boolean): Promise<SaveResult> => {
      if (sample) return { ok: true };
      if (!twoStepEnabled) return { ok: false, error: "Turn on two-step verification first." };
      return savePrivacySharing(key, on);
    },
    [sample, twoStepEnabled],
  );

  const changeVisibility = async (next: CardVisibility) => {
    if (next === visibility) return;
    setVisibilityNotice(null);
    const previous = visibility;
    setVisibility(next);
    if (sample) {
      setVisibilityNotice({
        kind: "saved",
        message: next === "open" ? "Card visibility set to Open." : "Card visibility set to Protected.",
      });
      return;
    }
    if (!twoStepEnabled) {
      setVisibility(previous);
      setVisibilityNotice({ kind: "error", message: "Turn on two-step verification first." });
      return;
    }
    setVisibilitySaving(true);
    try {
      const result = await savePrivacyCardVisibility(next);
      if (!result.ok) {
        setVisibility(previous);
        setVisibilityNotice({ kind: "error", message: result.error });
        return;
      }
      setVisibilityNotice({
        kind: "saved",
        message: next === "open" ? "Card visibility set to Open." : "Card visibility set to Protected.",
      });
    } catch {
      setVisibility(previous);
      setVisibilityNotice({
        kind: "error",
        message: "Not saved. Check your connection.",
      });
    } finally {
      setVisibilitySaving(false);
    }
  };

  const makeInvite = async (contactId: string) => {
    setInviteNotice(null);
    setInviteBusy(contactId);
    if (sample) {
      const existing = latestInviteForContact(invites, contactId);
      const invite: TeamInviteEntry =
        existing && existing.status !== "removed"
          ? existing
          : {
              id: `sample-invite-${Date.now()}`,
              contactId,
              token: "c".repeat(64),
              status: "invited",
              respondedAt: null,
              createdAt: new Date().toISOString(),
            };
      setInvites((previous) => [
        invite,
        ...previous.filter(
          (item) => !(item.contactId === contactId && item.status !== "removed"),
        ),
      ]);
      setInviteNotice({ kind: "saved", message: "Invite link ready." });
      setInviteBusy(null);
      return;
    }
    try {
      const result = await createTeamInvite(contactId);
      if (!result.ok) {
        setInviteNotice({ kind: "error", message: result.error });
        return;
      }
      setInvites((previous) => [
        result.invite,
        ...previous.filter(
          (item) => !(item.contactId === contactId && item.status !== "removed"),
        ),
      ]);
      setInviteNotice({ kind: "saved", message: "Invite link ready." });
    } catch {
      setInviteNotice({
        kind: "error",
        message: "The invite link wasn't made. Check your connection and try again.",
      });
    } finally {
      setInviteBusy(null);
    }
  };

  const copyInvite = async (invite: TeamInviteEntry, firstName: string) => {
    setInviteNotice(null);
    const link = teamInviteUrl(siteUrl, invite.token);
    try {
      await navigator.clipboard.writeText(link);
      setInviteNotice({ kind: "saved", message: `Invite link copied for ${firstName}.` });
    } catch {
      setInviteNotice({
        kind: "error",
        message: "Couldn't copy the link. Select it and copy it instead.",
      });
    }
  };

  const makeDoctorLink = async () => {
    setDoctorLinkNotice(null);
    if (!twoStepEnabled) {
      setDoctorLinkNotice({ kind: "error", message: "Turn on two-step verification first." });
      return;
    }
    setDoctorLinkBusy(true);
    if (sample) {
      const token = "d".repeat(64);
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      const link: CreatedDoctorLink = {
        id: `sample-doctor-link-${Date.now()}`,
        token,
        label: doctorLabel.trim() || null,
        code: "482913",
        expiresAt,
      };
      setNewDoctorLink(link);
      setDoctorLinkList([
        {
          id: link.id,
          token: link.token,
          label: link.label,
          expiresAt: link.expiresAt,
          createdAt: new Date().toISOString(),
        },
      ]);
      setDoctorLabel("");
      setDoctorLinkNotice({
        kind: "saved",
        message: "Sample preview. Share the code now; it will not be shown again.",
      });
      setDoctorLinkBusy(false);
      return;
    }
    try {
      const result = await createDoctorLink(doctorLabel);
      if (!result.ok) {
        setDoctorLinkNotice({ kind: "error", message: result.error });
        return;
      }
      setNewDoctorLink(result.link);
      setDoctorLinkList([
        {
          id: result.link.id,
          token: result.link.token,
          label: result.link.label,
          expiresAt: result.link.expiresAt,
          createdAt: new Date().toISOString(),
        },
      ]);
      setDoctorLabel("");
      setDoctorLinkNotice({
        kind: "saved",
        message: "Doctor link made. Share the code now; it will not be shown again.",
      });
    } catch {
      setDoctorLinkNotice({
        kind: "error",
        message: "The doctor link wasn't made. Check your connection and try again.",
      });
    } finally {
      setDoctorLinkBusy(false);
    }
  };

  const cancelDoctorLink = async (id: string) => {
    setDoctorLinkNotice(null);
    if (!twoStepEnabled) {
      setDoctorLinkNotice({ kind: "error", message: "Turn on two-step verification first." });
      return;
    }
    setDoctorCancelBusy(id);
    if (sample) {
      setDoctorLinkList((previous) => previous.filter((link) => link.id !== id));
      if (newDoctorLink?.id === id) setNewDoctorLink(null);
      setDoctorLinkNotice({ kind: "saved", message: "Sample preview. Nothing was cancelled." });
      setDoctorCancelBusy(null);
      return;
    }
    try {
      const result = await revokeDoctorLink(id);
      if (!result.ok) {
        setDoctorLinkNotice({ kind: "error", message: result.error });
        return;
      }
      setDoctorLinkList((previous) => previous.filter((link) => link.id !== id));
      if (newDoctorLink?.id === id) setNewDoctorLink(null);
      setDoctorLinkNotice({ kind: "saved", message: "Doctor link cancelled." });
    } catch {
      setDoctorLinkNotice({
        kind: "error",
        message: "That doctor link wasn't cancelled. Check your connection and try again.",
      });
    } finally {
      setDoctorCancelBusy(null);
    }
  };

  const copyDoctorLink = async (link: DoctorLinkEntry | CreatedDoctorLink) => {
    setDoctorLinkNotice(null);
    try {
      await navigator.clipboard.writeText(doctorLinkUrl(siteUrl, link.token));
      setDoctorLinkNotice({ kind: "saved", message: "Doctor link copied." });
    } catch {
      setDoctorLinkNotice({
        kind: "error",
        message: "Couldn't copy the link. Select it and copy it instead.",
      });
    }
  };

  const copyDoctorRequestLink = async () => {
    if (!ownerToken) return;
    setDoctorLinkNotice(null);
    try {
      await navigator.clipboard.writeText(doctorRequestUrl(siteUrl, ownerToken));
      setDoctorLinkNotice({ kind: "saved", message: "Request page link copied." });
    } catch {
      setDoctorLinkNotice({
        kind: "error",
        message: "Couldn't copy the link. Select it and copy it instead.",
      });
    }
  };

  const changeShowContact = async (next: boolean) => {
    setContactNotice(null);
    if (!twoStepEnabled) {
      setContactNotice({ kind: "error", message: "Turn on two-step verification first." });
      return;
    }
    if (next && contacts.length === 0) {
      setContactNotice({
        kind: "error",
        message: "Add a contact in Emergency settings first.",
      });
      return;
    }
    const previousShow = showContact;
    const previousId = contactId;
    if (next) {
      const chosenId =
        contactId && contacts.some((contact) => contact.id === contactId)
          ? contactId
          : contacts[0]?.id ?? null;
      if (!chosenId) {
        setContactNotice({ kind: "error", message: "Choose a contact first." });
        return;
      }
      setShowContact(true);
      setContactId(chosenId);
      const result = await persistSettings(
        { showContactOnCard: true, cardContactId: chosenId },
        "Contact on the card saved.",
      );
      if (!result.ok) {
        setShowContact(previousShow);
        setContactId(previousId);
      }
      return;
    }
    setShowContact(false);
    const result = await persistSettings(
      { showContactOnCard: false },
      "Contact on the card is off.",
    );
    if (!result.ok) setShowContact(previousShow);
  };

  const changeContact = async (value: string) => {
    const nextId = value === "" ? null : value;
    const previous = contactId;
    setContactId(nextId);
    const result = await persistSettings(
      { cardContactId: nextId },
      "Contact on the card saved.",
    );
    if (!result.ok) setContactId(previous);
  };

  const copyLink = async () => {
    if (!liveLink) return;
    setCopyNote(null);
    try {
      await navigator.clipboard.writeText(liveLink);
      setCopyNote("Link copied.");
    } catch {
      setCopyNote("Couldn't copy the link. Select it and copy it instead.");
    }
  };

  const changeKeepCard = (next: boolean) => {
    setKeepCardNotice(null);
    setKeepCard(next);
    writeKeepCardOnPhone(next);
    const card =
      cardPrinted && liveLink
        ? { front: cardFront(essentials, sharing), qrText, printed: cardPrinted }
        : null;
    const cached = readOfflineCache();
    writeOfflineCache(cached?.pack ?? offlinePack, card, next);
    setKeepCardNotice({
      kind: "saved",
      message: next ? "Your card is kept on this phone." : "Your card is no longer kept on this phone.",
    });
  };

  const handleWithdraw = async () => {
    setConsentError(null);
    if (sample) {
      setConsentDialogOpen(false);
      setConsentNotice({ kind: "saved", message: "Sample preview. Nothing was withdrawn." });
      return;
    }
    setConsentBusy(true);
    try {
      const result = await withdrawConsent();
      if (!result.ok) {
        setConsentError(result.error);
        setConsentBusy(false);
        return;
      }
      await clearPrivateOfflineData();
      window.location.assign("/signin");
    } catch {
      setConsentError("Your consent wasn't withdrawn. Check your connection and try again.");
      setConsentBusy(false);
    }
  };

  const handleDownload = async () => {
    setExportNotice(null);
    if (!twoStepEnabled) {
      setExportNotice({ kind: "error", message: "Turn on two-step verification first." });
      return;
    }
    if (sample) {
      setExportNotice({ kind: "saved", message: "Sample preview. Nothing was downloaded." });
      return;
    }
    setExportBusy(true);
    try {
      const result = await downloadEverything();
      if (!result.ok) {
        setExportNotice({ kind: "error", message: result.error });
        return;
      }
      const blob = new Blob([result.json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = result.filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setExportNotice({ kind: "saved", message: "Your file was downloaded." });
    } catch {
      setExportNotice({
        kind: "error",
        message: "Your file wasn't made. Check your connection and try again.",
      });
    } finally {
      setExportBusy(false);
    }
  };

  const handleDelete = async () => {
    setDeleteNotice(null);
    if (!twoStepEnabled) {
      setDeleteDialogOpen(false);
      setDeleteNotice({ kind: "error", message: "Turn on two-step verification first." });
      return;
    }
    if (sample) {
      setDeleteDialogOpen(false);
      setDeleteNotice({ kind: "saved", message: "Sample preview. Nothing was deleted." });
      return;
    }
    setDeleteBusy(true);
    try {
      const result = await deleteMyAccount();
      setDeleteDialogOpen(false);
      if (!result.ok) {
        setDeleteNotice({ kind: "error", message: result.error });
        return;
      }
      await clearPrivateOfflineData();
      setDeleteNotice({ kind: "saved", message: result.message });
    } catch {
      setDeleteDialogOpen(false);
      setDeleteNotice({
        kind: "error",
        message: "Your account wasn't deleted. Check your connection and try again.",
      });
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <div className="mx-auto grid w-full max-w-[720px] gap-4 lg:gap-5">
      <BackToSettings />
      <SettingsDeepLink />

      <SettingsCard title="Who can see my card" sample={sample} status={visibilityStatus}>
        <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
          This controls the medical details on your card. First aid and the call button stay
          available to everyone.
        </p>
        {!twoStepEnabled ? <TwoStepLockedNote /> : null}
        <fieldset className="mt-3 grid gap-2" disabled={!twoStepEnabled}>
          <legend className="sr-only">Who can see my card</legend>
          <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--bg)] p-3">
            <input
              type="radio"
              name="cardVisibility"
              value="protected"
              checked={visibility === "protected"}
              onChange={() => void changeVisibility("protected")}
              disabled={!twoStepEnabled}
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
              name="cardVisibility"
              value="open"
              checked={visibility === "open"}
              onChange={() => void changeVisibility("open")}
              disabled={!twoStepEnabled}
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

        <div className="mt-5 border-t border-[var(--border)] pt-4">
          <h3 className="font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold">
            Ways in
          </h3>
          <p className="mt-1 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
            Only these people can open your medical details while the card is protected.
          </p>
          <div className="mt-3 grid gap-3">
            <div>
              <p className="font-[family-name:var(--fb)] font-bold">Response team</p>
              {contacts.length === 0 ? (
                <p className="mt-1 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                  Add a contact in Emergency settings first.
                </p>
              ) : (
                <ul className="mt-2 grid gap-2">
                  {contacts.map((contact) => {
                    const invite = latestInviteForContact(invites, contact.id);
                    const link =
                      invite && invite.status !== "removed"
                        ? teamInviteUrl(siteUrl, invite.token)
                        : null;
                    return (
                      <li
                        key={contact.id}
                        className="rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--bg)] p-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-[family-name:var(--fb)] font-bold">
                            {contact.firstName}
                          </span>
                          {invite ? (
                            <Tag tone="plain" className="border border-[var(--border)]">
                              {teamInviteStatusLabel(invite.status)}
                            </Tag>
                          ) : null}
                        </div>
                        {link && invite ? (
                          <div className="mt-2 grid gap-2">
                            <input
                              readOnly
                              value={link}
                              aria-label={`Invite link for ${contact.firstName}`}
                              onFocus={(event) => event.currentTarget.select()}
                              className="h-11 w-full rounded-[var(--r-btn)] border-[1.5px] border-[var(--input)] bg-[var(--surface)] px-3 font-[family-name:var(--fm)] text-[length:var(--t-small)] text-[var(--primary)] outline-none focus-visible:border-2 focus-visible:border-[var(--text)]"
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => void copyInvite(invite, contact.firstName)}
                            >
                              Copy link
                            </Button>
                          </div>
                        ) : (
                          <div className="mt-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => void makeInvite(contact.id)}
                              disabled={inviteBusy === contact.id}
                            >
                              {inviteBusy === contact.id
                                ? "Making link..."
                                : invite
                                  ? "Make a new link"
                                  : "Make invite link"}
                            </Button>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
              {inviteNotice ? (
                <Notice
                  kind={inviteNotice.kind}
                  className="mt-3"
                  role={inviteNotice.kind === "error" ? "alert" : "status"}
                >
                  {inviteNotice.message}
                </Notice>
              ) : null}
            </div>
            <SettingsLinkRow
              href="/app/emergency"
              label="3+3 responder code"
              value="Show in Emergency"
            />
            <SettingsLinkRow
              href="#doctor-links"
              label="Doctor links"
              value="Create and manage"
            />
          </div>
        </div>
      </SettingsCard>

      <SettingsCard title="Doctor links" id="doctor-links" sample={sample} status={doctorLinkStatus}>
        <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
          Make a link for a doctor. They enter the 3+3 code you give them. It works once for 15
          minutes.
        </p>
        {!twoStepEnabled ? <TwoStepLockedNote /> : null}
        <div className="mt-3 grid gap-2">
          <label
            htmlFor="doctorLinkLabel"
            className="font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold"
          >
            Doctor or clinic (optional)
          </label>
          <input
            id="doctorLinkLabel"
            value={doctorLabel}
            maxLength={120}
            disabled={!twoStepEnabled || doctorLinkBusy}
            onChange={(event) => setDoctorLabel(event.target.value)}
            className="h-12 w-full rounded-[var(--r-btn)] border-[1.5px] border-[var(--input)] bg-[var(--surface)] px-3 text-[length:var(--base)] text-[var(--primary)] outline-none focus-visible:border-2 focus-visible:border-[var(--text)] disabled:opacity-50"
          />
          <div>
            <Button
              type="button"
              onClick={() => void makeDoctorLink()}
              disabled={doctorLinkBusy || !twoStepEnabled}
            >
              {doctorLinkBusy ? "Making link..." : "Create doctor link"}
            </Button>
          </div>
        </div>

        {newDoctorLink ? (
          <div className="mt-4 rounded-[var(--r-btn)] border-l-4 border-[var(--text)] bg-[var(--leaf-tint)] p-3">
            <p className="font-bold text-[var(--primary)]">
              Share this code with your doctor now.
            </p>
            <p className="mt-1 text-[length:var(--t-small)] text-[var(--primary)]">
              It will not be shown again. The link expires{" "}
              <span className="num">{formatDateTime(newDoctorLink.expiresAt, timeZone)}</span>.
            </p>
            <p
              aria-label="Doctor code"
              className="num mt-2 font-[family-name:var(--fm)] text-[length:var(--t-title)] leading-none font-medium [font-feature-settings:'tnum'_1] tabular-nums"
            >
              {formatDoctorCode(newDoctorLink.code)}
            </p>
            <div className="mt-3 grid gap-2">
              <input
                readOnly
                value={doctorLinkUrl(siteUrl, newDoctorLink.token)}
                aria-label="New doctor link"
                onFocus={(event) => event.currentTarget.select()}
                className="h-11 w-full rounded-[var(--r-btn)] border-[1.5px] border-[var(--input)] bg-[var(--surface)] px-3 font-[family-name:var(--fm)] text-[length:var(--t-small)] text-[var(--primary)] outline-none focus-visible:border-2 focus-visible:border-[var(--text)]"
              />
              <div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void copyDoctorLink(newDoctorLink)}
                >
                  Copy link
                </Button>
              </div>
            </div>
          </div>
        ) : null}

        <div className="mt-4 border-t border-[var(--border)] pt-3">
          <p className="font-[family-name:var(--fb)] font-bold">Live links</p>
          {doctorLinkList.length === 0 ? (
            <p className="mt-1 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
              No live doctor links.
            </p>
          ) : (
            <ul className="mt-2 grid gap-2">
              {doctorLinkList.map((link) => (
                <li
                  key={link.id}
                  className="rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--bg)] p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-[family-name:var(--fb)] font-bold">
                      {link.label || "Doctor link"}
                    </span>
                    <span className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                      Expires <span className="num">{formatDateTime(link.expiresAt, timeZone)}</span>
                    </span>
                  </div>
                  <div className="mt-2 grid gap-2">
                    <input
                      readOnly
                      value={doctorLinkUrl(siteUrl, link.token)}
                      aria-label={`Doctor link${link.label ? ` for ${link.label}` : ""}`}
                      onFocus={(event) => event.currentTarget.select()}
                      className="h-11 w-full rounded-[var(--r-btn)] border-[1.5px] border-[var(--input)] bg-[var(--surface)] px-3 font-[family-name:var(--fm)] text-[length:var(--t-small)] text-[var(--primary)] outline-none focus-visible:border-2 focus-visible:border-[var(--text)]"
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void copyDoctorLink(link)}
                      >
                        Copy link
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void cancelDoctorLink(link.id)}
                        disabled={doctorCancelBusy === link.id || !twoStepEnabled}
                      >
                        {doctorCancelBusy === link.id ? "Cancelling..." : "Cancel"}
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {ownerToken ? (
          <div className="mt-4 border-t border-[var(--border)] pt-3">
            <p className="font-[family-name:var(--fb)] font-bold">Public request page</p>
            <p className="mt-1 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
              Doctors can use this page to ask you for your record. You decide.
            </p>
            <div className="mt-2 grid gap-2">
              <input
                readOnly
                value={doctorRequestUrl(siteUrl, ownerToken)}
                aria-label="Public doctor request page link"
                onFocus={(event) => event.currentTarget.select()}
                className="h-11 w-full rounded-[var(--r-btn)] border-[1.5px] border-[var(--input)] bg-[var(--surface)] px-3 font-[family-name:var(--fm)] text-[length:var(--t-small)] text-[var(--primary)] outline-none focus-visible:border-2 focus-visible:border-[var(--text)]"
              />
              <div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void copyDoctorRequestLink()}
                >
                  Copy request link
                </Button>
              </div>
            </div>
          </div>
        ) : null}
      </SettingsCard>

      <SettingsCard title="Doctor requests" sample={sample}>
        <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
          Doctors who ask for your record appear here. Reply by email yourself; Pronoia does not
          send email.
        </p>
        {doctorRequests.length === 0 ? (
          <p className="mt-2 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
            No doctor requests yet.
          </p>
        ) : (
          <ul className="mt-3 grid gap-3">
            {doctorRequests.map((request) => (
              <li
                key={request.id}
                className="rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--bg)] p-3"
              >
                <p className="font-[family-name:var(--fb)] font-bold">
                  {request.doctorName || "Doctor"}
                  {request.clinic ? ` · ${request.clinic}` : ""}
                </p>
                <p className="mt-1 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                  Asked <span className="num">{formatDateTime(request.createdAt, timeZone)}</span>
                </p>
                {request.message ? (
                  <p className="mt-2 text-[length:var(--t-small)] text-[var(--primary)]">
                    {request.message}
                  </p>
                ) : null}
                {request.email ? (
                  <p className="mt-2 text-[length:var(--t-small)] text-[var(--primary)]">
                    Reply to{" "}
                    <a
                      href={`mailto:${request.email}`}
                      className="inline-flex min-h-11 items-center font-bold underline decoration-2 underline-offset-4"
                    >
                      {request.email}
                    </a>
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </SettingsCard>

      <SettingsCard title="What a card scan shows" id="card-scan" sample={sample}>
        <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
          Ticks save as you change. Only ticked items show on your card.
        </p>
        {!twoStepEnabled ? <TwoStepLockedNote /> : null}
        <SharingForm
          essentials={essentials}
          initial={sharing}
          qrText={qrText}
          formId="settings-sharing"
          saveSharing={saveSharingForSettings}
          disabled={!twoStepEnabled}
        />
        <div className="mt-2">
          <SettingsLinkRow
            href="/app/card"
            label="Open your emergency card"
            value={cardPrinted ? `Printed ${cardPrinted}` : "Not made yet"}
          />
        </div>
      </SettingsCard>

      <SettingsCard title="Emergency contact on the card" id="contact-on-card" sample={sample} status={contactStatus}>
        {!twoStepEnabled ? <TwoStepLockedNote /> : null}
        {contacts.length === 0 ? (
          <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
            No contacts yet. Add one in Emergency settings first.
          </p>
        ) : (
          <div className="grid gap-3">
            <ToggleRow
              label="Show a contact on the card"
              hint="A stranger sees their first name and a call button."
              checked={showContact}
              onChange={(next) => void changeShowContact(next)}
              disabled={!twoStepEnabled}
            />
            {showContact ? (
              <>
                <InlineSelect
                  id="cardContact"
                  label="Contact on the card"
                  value={contactId ?? ""}
                  onChange={(value) => void changeContact(value)}
                  disabled={!twoStepEnabled}
                >
                  <option value="">Choose a contact</option>
                  {contacts.map((contact) => (
                    <option key={contact.id} value={contact.id}>
                      {contact.firstName}
                      {contact.relationship ? ` (${contact.relationship})` : ""}
                      {contact.kind !== "contact" ? ` · ${CONTACT_KIND_LABELS[contact.kind]}` : ""}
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
        <div className="mt-2">
          <SettingsLinkRow href="/app/settings/emergency" label="Edit your contacts" />
        </div>
      </SettingsCard>

      <SettingsCard title="Shared links" id="shared-links" sample={sample}>
        {liveLink ? (
          <div className="grid gap-3">
            <label className="grid gap-1.5">
              <span className="font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold">
                Live card link
              </span>
              <input
                readOnly
                value={liveLink}
                onFocus={(event) => event.currentTarget.select()}
                className="h-12 w-full rounded-[var(--r-btn)] border-[1.5px] border-[var(--input)] bg-[var(--surface)] px-3 font-[family-name:var(--fm)] text-[length:var(--t-small)] text-[var(--primary)] outline-none focus-visible:border-2 focus-visible:border-[var(--text)]"
              />
            </label>
            <div className="flex flex-wrap items-center gap-2.5">
              <Button type="button" variant="outline" size="sm" onClick={() => void copyLink()}>
                Copy link
              </Button>
              <Link
                href="/app/card"
                className="inline-flex min-h-11 items-center rounded-[var(--r-btn)] font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline decoration-2 underline-offset-4 hover:decoration-[var(--health)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
              >
                Make a new code
              </Link>
            </div>
            {copyNote ? (
              <p role="status" className="text-[length:var(--t-small)] font-bold text-[var(--text)]">
                {copyNote}
              </p>
            ) : null}
            {views.length > 0 ? (
              <div>
                <p className="text-[length:var(--t-small)] font-bold">
                  Latest openings ({views.length})
                </p>
                <ul className="mt-1 grid gap-1">
                  {views.slice(0, 3).map((view) => (
                    <li
                      key={view.id}
                      className="text-[length:var(--t-small)] text-[var(--muted-foreground)]"
                    >
                      Opened {formatDateTime(view.viewedAt, timeZone)} · {cardViewLabel(view)}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                No one has opened your card yet.
              </p>
            )}
          </div>
        ) : (
          <div className="grid gap-2">
            <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
              No live card link yet. Make your card to get one.
            </p>
            <Link
              href="/app/card"
              className="inline-flex min-h-11 items-center self-start rounded-[var(--r-btn)] font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline decoration-2 underline-offset-4 hover:decoration-[var(--health)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
            >
              Open your emergency card
            </Link>
          </div>
        )}
      </SettingsCard>

      <SettingsCard title="Offline" sample={sample} status={keepCardStatus}>
        <ToggleRow
          label="Keep my card on this phone"
          hint="Stores your card on this device for offline use."
          checked={keepCard}
          onChange={changeKeepCard}
        />
      </SettingsCard>

      <SettingsCard title="Who opened my record" id="access-log" sample={sample}>
        {responderAccess.length === 0 && views.length === 0 ? (
          <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
            No one has opened your card or record yet.
          </p>
        ) : (
          <div className="grid gap-4">
            {responderAccess.length > 0 ? (
              <div>
                <p className="text-[length:var(--t-small)] font-bold">
                  Responder record opens ({responderAccess.length})
                </p>
                <ul className="mt-1">
                  {responderAccess.map((entry) => (
                    <li
                      key={entry.id}
                      className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-[var(--border)] py-2.5 last:border-b-0"
                    >
                      <span className="num text-[length:var(--t-small)] font-medium">
                        {formatDateTime(entry.openedAt, timeZone)}
                      </span>
                      <span className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                        {entry.detail?.trim() || "A responder opened your record"}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {views.length > 0 ? (
              <div>
                <p className="text-[length:var(--t-small)] font-bold">
                  Card openings ({views.length})
                </p>
                <ul className="mt-1">
                  {views.map((view) => (
                    <li
                      key={view.id}
                      className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-[var(--border)] py-2.5 last:border-b-0"
                    >
                      <span className="num text-[length:var(--t-small)] font-medium">
                        {formatDateTime(view.viewedAt, timeZone)}
                      </span>
                      <span className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                        {cardViewLabel(view)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        )}
      </SettingsCard>

      <SettingsCard title="Kept photos" id="kept-photos" sample={sample}>
        <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
          Nothing is kept unless you choose to keep it.
        </p>
      </SettingsCard>

      <SettingsCard title="Consent" id="consent" sample={sample}>
        {consents.length === 0 ? (
          <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
            No consent is recorded yet.
          </p>
        ) : (
          <ul>
            {consents.map((consent) => (
              <li
                key={consent.id}
                className="border-b border-[var(--border)] py-2.5 last:border-b-0"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <b className="font-[family-name:var(--fh)] font-extrabold">
                    {consentKindLabel(consent.kind)}
                  </b>
                  <span className="text-[length:var(--t-small)] font-bold">
                    {consent.withdrawnAt ? "Withdrawn" : "Active"}
                  </span>
                </div>
                <p className="mt-1 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                  Wording <span className="num">{consent.wordingVersion}</span> · agreed{" "}
                  {formatDateTime(consent.agreedAt, timeZone)}
                  {consent.withdrawnAt
                    ? ` · withdrawn ${formatDateTime(consent.withdrawnAt, timeZone)}`
                    : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
        {activeConsent ? (
          <Button
            type="button"
            variant="destructive"
            className="mt-3"
            onClick={() => {
              setConsentError(null);
              setConsentDialogOpen(true);
            }}
          >
            Withdraw consent
          </Button>
        ) : null}
        {consentNotice ? (
          <Notice
            kind={consentNotice.kind}
            className="mt-3"
            role={consentNotice.kind === "error" ? "alert" : "status"}
          >
            {consentNotice.message}
          </Notice>
        ) : null}
      </SettingsCard>

      <SettingsCard title="Download everything" id="download" sample={sample}>
        <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
          A JSON file of your own record, logs, card and settings.
        </p>
        {!twoStepEnabled ? <TwoStepLockedNote /> : null}
        <div className="mt-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => void handleDownload()}
            disabled={exportBusy || !twoStepEnabled}
          >
            {exportBusy ? "Making your file..." : "Download everything"}
          </Button>
        </div>
        {exportNotice ? (
          <Notice
            kind={exportNotice.kind}
            className="mt-3"
            role={exportNotice.kind === "error" ? "alert" : "status"}
          >
            {exportNotice.message}
          </Notice>
        ) : null}
      </SettingsCard>

      <SettingsCard title="Delete my account" id="delete" sample={sample}>
        <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
          This deletes your health record, daily logs, card and settings. It cannot be undone.
        </p>
        {!twoStepEnabled ? <TwoStepLockedNote /> : null}
        <div className="mt-3">
          <Button
            type="button"
            variant="destructive"
            onClick={() => {
              setDeleteNotice(null);
              setDeleteDialogOpen(true);
            }}
            disabled={!twoStepEnabled}
          >
            Delete my account
          </Button>
        </div>
        {deleteNotice ? (
          <Notice
            kind={deleteNotice.kind}
            className="mt-3"
            role={deleteNotice.kind === "error" ? "alert" : "status"}
          >
            {deleteNotice.message}
          </Notice>
        ) : null}
        {deleteNotice?.kind === "saved" ? (
          <Link
            href="/signin"
            className="mt-2 inline-flex min-h-11 items-center rounded-[var(--r-btn)] font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline decoration-2 underline-offset-4 hover:decoration-[var(--health)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
          >
            Go to sign in
          </Link>
        ) : null}
      </SettingsCard>

      <Dialog open={consentDialogOpen} onOpenChange={setConsentDialogOpen}>
        <DialogPopup>
          <div className="sheet-box">
            <DialogTitle className="text-[length:var(--t-section)]">Withdraw consent?</DialogTitle>
            <DialogDescription>
              This records that you withdraw your consent and signs you out. You can sign in again
              and agree again.
            </DialogDescription>
            {consentError ? (
              <Notice kind="error" className="mt-3">
                {consentError}
              </Notice>
            ) : null}
            <div className="mt-4 grid gap-2 min-[420px]:grid-cols-2">
              <Button
                type="button"
                variant="destructive"
                onClick={() => void handleWithdraw()}
                disabled={consentBusy}
              >
                {consentBusy ? "Withdrawing..." : "Withdraw consent"}
              </Button>
              <DialogClose className={cn(buttonVariants({ variant: "outline" }), "w-full")}>
                Cancel
              </DialogClose>
            </div>
          </div>
        </DialogPopup>
      </Dialog>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogPopup>
          <div className="sheet-box">
            <DialogTitle className="text-[length:var(--t-section)]">
              Delete your account?
            </DialogTitle>
            <DialogDescription>
              This deletes your health record, daily logs, card and settings. It cannot be undone.
            </DialogDescription>
            <div className="mt-4 grid gap-2 min-[420px]:grid-cols-2">
              <Button
                type="button"
                variant="destructive"
                onClick={() => void handleDelete()}
                disabled={deleteBusy}
              >
                {deleteBusy ? "Deleting..." : "Delete my account"}
              </Button>
              <DialogClose className={cn(buttonVariants({ variant: "outline" }), "w-full")}>
                Cancel
              </DialogClose>
            </div>
          </div>
        </DialogPopup>
      </Dialog>
    </div>
  );
}
