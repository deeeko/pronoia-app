"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { removeMyPhoto, saveMyPhoto } from "@/app/join/actions";
import { SignOutButton } from "@/components/public/sign-out-button";
import { BackToSettings, SettingsCard, SettingsLinkRow } from "@/components/settings/ui";
import { ProfilePhotoPicker } from "@/components/ui/profile-photo-picker";

import { DataRow, NotAnswered } from "@/components/ui/data-row";
import { Tag } from "@/components/ui/tag";
import type { ProfilePhotoResult } from "@/lib/profile-photo";
import { packByCode } from "@/lib/regions";
import {
  KEEP_PACK_STORAGE_KEY,
  USE_LOCATION_STORAGE_KEY,
  VOICE_STORAGE_KEY,
  formatVoiceSpeed,
  goalLabel,
  parseStoredVoice,
  spokenRepliesLabel,
  unitBodyLabel,
  unitDistanceLabel,
  unitLabLabel,
  unitTemperatureLabel,
  type PersonSettings,
} from "@/lib/settings";

export type SettingsHomeData = {
  fullName: string | null;
  email: string | null;
  photoUrl: string | null;
  homeCountry: string;
  settings: PersonSettings;
  hasCard: boolean;
  contactCount: number;
  sharingCount: number;
  twoStepEnabled: boolean;
};

const NOT_SETTINGS = [
  {
    title: "Security emails",
    why: "A new device signing in, the record being opened and a security change are always emailed.",
  },
  {
    title: "The emergency number staying on screen",
    why: "It stays visible during an emergency so no one has to remember it.",
  },
  {
    title: "The check on numbers",
    why: "Any number the engine did not compute is blocked.",
  },
  {
    title: "The countdown before a team alert",
    why: "It gives time to stop a false alert, and the voice speed cap keeps steps clear.",
  },
  {
    title: "The medicine check label",
    why: "A medicine that could not be checked always says so.",
  },
];

export function SettingsHome({
  fullName,
  email,
  photoUrl,
  homeCountry,
  settings,
  hasCard,
  contactCount,
  sharingCount,
  twoStepEnabled,
  sample = false,
}: SettingsHomeData & { sample?: boolean }) {
  const savePhoto: (dataUrl: string) => Promise<ProfilePhotoResult> = sample
    ? async (dataUrl) => ({ ok: true, photoUrl: dataUrl })
    : saveMyPhoto;
  const removePhoto: () => Promise<ProfilePhotoResult> = sample
    ? async () => ({ ok: true, photoUrl: null })
    : removeMyPhoto;
  const [device, setDevice] = React.useState({
    voiceName: null as string | null,
    useLocation: false,
    keptPackCode: null as string | null,
  });

  React.useEffect(() => {
    const voice = parseStoredVoice(window.localStorage.getItem(VOICE_STORAGE_KEY));
    setDevice({
      voiceName: voice?.name ?? null,
      useLocation: window.localStorage.getItem(USE_LOCATION_STORAGE_KEY) === "true",
      keptPackCode: window.localStorage.getItem(KEEP_PACK_STORAGE_KEY),
    });
  }, []);

  const homePack = packByCode(homeCountry);
  const currentPack = settings.currentCountry ? packByCode(settings.currentCountry) : null;
  const activePack = currentPack ?? homePack;
  const keptThisPack = device.keptPackCode === activePack.code;
  const remindersOn = [
    settings.reminderRecovery,
    settings.reminderEssentials,
    settings.reminderCard,
  ].filter(Boolean).length;
  const remindersValue =
    remindersOn === 3 ? "All on" : remindersOn === 0 ? "All off" : `${remindersOn} of 3 on`;
  const checklistDone =
    (twoStepEnabled ? 1 : 0) +
    (settings.idleLock ? 1 : 0) +
    (settings.showContactOnCard && settings.cardContactId ? 1 : 0) +
    (contactCount > 0 ? 1 : 0);

  return (
    <div className="mx-auto grid w-full max-w-[960px] gap-4 lg:gap-5">
      <BackToSettings href="/app" label="Home" />
      <section
        aria-labelledby="acctH"
        className="grid gap-3 rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="acctH" className="text-[length:var(--t-card)]">
            Account
          </h2>
          {sample ? (
            <Tag tone="plain" className="border border-[var(--border)]">
              Sample
            </Tag>
          ) : null}
        </div>
        <ProfilePhotoPicker
          photoUrl={photoUrl}
          name={fullName}
          helper="It helps a responder know it is you."
          savePhoto={savePhoto}
          removePhoto={removePhoto}
        />
        <div>
          <DataRow label="Name">{fullName || <NotAnswered />}</DataRow>
          <DataRow label="Email" className="border-b-0">
            {email || <NotAnswered />}
          </DataRow>
        </div>
        <div className="flex justify-start">
          <SignOutButton className="border border-[var(--border)] bg-[var(--surface)]" />
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2 lg:items-start lg:gap-5">
        <SettingsCard title="Voice">
          <SettingsLinkRow
            href="/app/settings/voice#spoken-replies"
            label="Spoken replies"
            value={spokenRepliesLabel(settings.spokenReplies)}
          />
          <SettingsLinkRow
            href="/app/settings/voice#voice"
            label="Voice"
            value={device.voiceName ?? "Phone default"}
          />
          <SettingsLinkRow
            href="/app/settings/voice#speed"
            label="Speed"
            value={formatVoiceSpeed(settings.voiceSpeed)}
          />
          <SettingsLinkRow
            href="/app/settings/voice#listening"
            label="Listening"
            value={settings.listening ? "On" : "Off"}
          />
        </SettingsCard>

        <SettingsCard title="Language and region">
          <SettingsLinkRow href="/app/settings/region#language" label="Language" value="English" />
          <SettingsLinkRow
            href="/app/settings/region#home-country"
            label="Home country"
            value={homePack.country}
          />
          <SettingsLinkRow
            href="/app/settings/region#current-country"
            label="Current country"
            value={currentPack ? currentPack.country : "Automatic"}
          />
          <SettingsLinkRow
            href="/app/settings/region#location"
            label="Use my location"
            value={device.useLocation ? "On" : "Off"}
          />
          <SettingsLinkRow
            href="/app/settings/region#units"
            label="Lab results"
            value={unitLabLabel(settings.unitLab)}
          />
          <SettingsLinkRow
            href="/app/settings/region#units"
            label="Height and weight"
            value={unitBodyLabel(settings.unitBody)}
          />
          <SettingsLinkRow
            href="/app/settings/region#units"
            label="Distance"
            value={unitDistanceLabel(settings.unitDistance)}
          />
          <SettingsLinkRow
            href="/app/settings/region#units"
            label="Temperature"
            value={unitTemperatureLabel(settings.unitTemperature)}
          />
          <SettingsLinkRow
            href="/app/settings/region#region-pack"
            label="Region pack"
            value={`${activePack.country}${keptThisPack ? " · kept on this phone" : ""}`}
          />
        </SettingsCard>

        <SettingsCard title="Security">
          <SettingsLinkRow
            href="/app/settings/security/two-step#turn-on"
            label="Two-step verification"
            value={twoStepEnabled ? "On" : "Off"}
          />
          <SettingsLinkRow
            href="/app/settings/security/idle-lock#switch"
            label="Idle lock"
            value={settings.idleLock ? `On · ${settings.idleLockMinutes} min` : "Off"}
          />
          <SettingsLinkRow
            href="/app/settings/security/activity"
            label="Devices and activity"
            value="This device"
          />
          <SettingsLinkRow
            href="/app/settings/security#checklist"
            label="Security checklist"
            value={`${checklistDone} of 4 done`}
          />
        </SettingsCard>

        <SettingsCard title="Privacy and sharing">
          <SettingsLinkRow
            href="/app/settings/privacy#card-scan"
            label="What a card scan shows"
            value={sharingCount > 0 ? `${sharingCount} of 6 ticked` : "None ticked"}
          />
          <SettingsLinkRow
            href="/app/settings/privacy#contact-on-card"
            label="Contact on the card"
            value={settings.showContactOnCard ? "On" : "Off"}
          />
          <SettingsLinkRow
            href="/app/settings/privacy#shared-links"
            label="Shared links"
            value="Card link"
          />
          <SettingsLinkRow
            href="/app/settings/privacy#access-log"
            label="Who opened my record"
            value="View log"
          />
          <SettingsLinkRow
            href="/app/settings/privacy#kept-photos"
            label="Kept photos"
            value="None kept"
          />
          <SettingsLinkRow href="/app/settings/privacy#consent" label="Consent" value="View" />
          <SettingsLinkRow
            href="/app/settings/privacy#download"
            label="Download everything"
            value="JSON file"
          />
          <SettingsLinkRow
            href="/app/settings/privacy#delete"
            label="Delete my account"
            value="At the bottom"
          />
        </SettingsCard>

        <SettingsCard title="Emergency">
          <SettingsLinkRow
            href="/app/settings/emergency#card"
            label="Emergency card"
            value={hasCard ? "Active" : "No card yet"}
          />
          <SettingsLinkRow
            href="/app/settings/emergency#response-team"
            label="Response team"
            value={
              contactCount > 0
                ? `${contactCount} contact${contactCount === 1 ? "" : "s"}`
                : "Empty"
            }
          />
          <SettingsLinkRow
            href="/app/settings/emergency#alone-check-in"
            label="Alone check-in"
            value={settings.aloneCheckIn ? "On" : "Off"}
          />
          <SettingsLinkRow
            href="/app/emergency?practice=1"
            label="Practice drill"
            value="Start a drill"
          />
        </SettingsCard>

        <SettingsCard title="Daily and reminders">
          <SettingsLinkRow
            href="/app/settings/daily#goal"
            label="Goal"
            value={goalLabel(settings.goal)}
          />
          <SettingsLinkRow
            href="/app/settings/daily#one-action"
            label="One action today"
            value={settings.oneAction ? "On" : "Off"}
          />
          <SettingsLinkRow
            href="/app/settings/daily#reminders"
            label="Reminders by email"
            value={remindersValue}
          />
        </SettingsCard>

        <SettingsCard title="Help">
          <SettingsLinkRow href="/app/guides" label="Guides" value="How to use Pronoia" />
          <SettingsLinkRow href="/help" label="Emergency help" value="No account needed" />
        </SettingsCard>

        <SettingsCard title="About">
          <SettingsLinkRow href="/app/settings/about#privacy" label="Privacy policy" />
          <SettingsLinkRow href="/app/settings/about#terms" label="Terms of use" />
          <SettingsLinkRow href="/app/settings/about#sources" label="Sources" />
          <SettingsLinkRow href="/app/settings/about#versions" label="Versions" />
        </SettingsCard>
      </div>

      <details className="group rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)]">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-[var(--r-card)] px-4 py-3 font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold text-[var(--primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] sm:px-5 [&::-webkit-details-marker]:hidden">
          What can&apos;t be changed, and why
          <ChevronDown
            aria-hidden="true"
            className="size-5 shrink-0 text-[var(--muted-foreground)] transition-transform group-open:rotate-180"
          />
        </summary>
        <div className="border-t border-[var(--border)] px-4 py-3 text-[length:var(--t-small)] text-[var(--muted-foreground)] sm:px-5">
          <p>These cannot be switched off, because they protect you or someone else.</p>
          <ul className="mt-2 grid list-disc gap-1.5 pl-5">
            {NOT_SETTINGS.map((item) => (
              <li key={item.title}>
                <b className="font-semibold">{item.title}:</b> {item.why}
              </li>
            ))}
          </ul>
        </div>
      </details>
    </div>
  );
}
