import Link from "next/link";
import { SettingsDeepLink } from "@/components/settings/settings-deep-link";
import {
  BackToSettings,
  SettingsCard,
  SettingsLinkRow,
  settingsRow,
} from "@/components/settings/ui";
import { formatIdleMinutes } from "@/lib/security";

export function SecurityHome({
  twoStepEnabled,
  idleLock,
  idleLockMinutes,
  showContactOnCard,
  hasContact,
  sample = false,
}: {
  twoStepEnabled: boolean;
  idleLock: boolean;
  idleLockMinutes: number;
  showContactOnCard: boolean;
  hasContact: boolean;
  sample?: boolean;
}) {
  const checklist = [
    {
      label: "Turn on two-step verification",
      done: twoStepEnabled,
      href: "/app/settings/security/two-step#turn-on",
    },
    {
      label: "Turn on the idle lock",
      done: idleLock,
      href: "/app/settings/security/idle-lock#switch",
    },
    {
      label: "Show an emergency contact on your card",
      done: showContactOnCard,
      href: "/app/settings/privacy#contact-on-card",
    },
    {
      label: "Add a response team contact",
      done: hasContact,
      href: "/app/settings/emergency#response-team",
    },
  ];
  const doneCount = checklist.filter((item) => item.done).length;
  const percent = Math.round((doneCount / checklist.length) * 100);

  return (
    <div className="mx-auto grid w-full max-w-[720px] gap-4 lg:gap-5">
      <BackToSettings />
      <SettingsDeepLink />

      <SettingsCard title="Security" sample={sample}>
        <SettingsLinkRow
          id="two-step"
          href="/app/settings/security/two-step"
          label="Two-step verification"
          value={twoStepEnabled ? "On" : "Off"}
        />
        <SettingsLinkRow
          id="idle-lock"
          href="/app/settings/security/idle-lock"
          label="Idle lock"
          value={idleLock ? `On · ${formatIdleMinutes(idleLockMinutes)}` : "Off"}
        />
        <SettingsLinkRow
          id="activity"
          href="/app/settings/security/activity"
          label="Devices and activity"
          value="This device"
        />
        <SettingsLinkRow
          href="#checklist"
          label="Security checklist"
          value={`${doneCount} of ${checklist.length} done`}
        />
      </SettingsCard>

      <SettingsCard title="Security checklist" id="checklist" sample={sample}>
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
            <span className="num font-medium text-[var(--primary)]">{doneCount}</span> of{" "}
            <span className="num">{checklist.length}</span> done
          </span>
          <span className="num text-[length:var(--t-small)] text-[var(--muted-foreground)]">
            {percent}%
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="Security checklist"
          aria-valuemin={0}
          aria-valuemax={checklist.length}
          aria-valuenow={doneCount}
          aria-valuetext={`${doneCount} of ${checklist.length} done, ${percent}%`}
          className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--border)]"
        >
          <div
            className="h-full rounded-full bg-[var(--primary)]"
            style={{ width: `${percent}%` }}
          />
        </div>
        <ul className="mt-3">
          {checklist.map((item) => (
            <li key={item.label} className={`${settingsRow} flex-wrap`}>
              <span className="min-w-0 font-[family-name:var(--fb)] text-[var(--primary)]">
                {item.label}
              </span>
              <span className="flex items-center gap-3">
                <span
                  className={
                    item.done
                      ? "rounded-[var(--r-btn)] bg-[var(--leaf-tint)] px-2 py-1 font-[family-name:var(--fh)] text-[length:var(--t-small)] leading-none font-extrabold text-[var(--primary)]"
                      : "text-[length:var(--t-small)] font-bold text-[var(--muted-foreground)]"
                  }
                >
                  {item.done ? "Done" : "Left"}
                </span>
                {!item.done ? (
                  <Link
                    href={item.href}
                    className="inline-flex min-h-11 items-center rounded-[var(--r-btn)] font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline decoration-2 underline-offset-4 hover:decoration-[var(--health)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
                  >
                    Do it
                  </Link>
                ) : null}
              </span>
            </li>
          ))}
        </ul>
      </SettingsCard>
    </div>
  );
}
