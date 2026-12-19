"use client";

import * as React from "react";
import { saveSettings } from "@/app/app/settings/actions";
import { useSaveStatus } from "@/components/join/save-status";
import { SettingsDeepLink } from "@/components/settings/settings-deep-link";
import {
  BackToSettings,
  SettingsCard,
  ToggleRow,
  focusRing,
} from "@/components/settings/ui";
import {
  GOAL_OPTIONS,
  type Goal,
  type PersonSettings,
  type SettingsPatch,
} from "@/lib/settings";
import { cn } from "@/lib/utils";

export function DailySettings({
  initial,
  sample = false,
}: {
  initial: PersonSettings;
  sample?: boolean;
}) {
  const [goal, setGoal] = React.useState<Goal>(initial.goal);
  const [oneAction, setOneAction] = React.useState(initial.oneAction);
  const [reminderRecovery, setReminderRecovery] = React.useState(initial.reminderRecovery);
  const [reminderEssentials, setReminderEssentials] = React.useState(
    initial.reminderEssentials,
  );
  const [reminderCard, setReminderCard] = React.useState(initial.reminderCard);
  const { state, run } = useSaveStatus();

  const persist = async (patch: SettingsPatch) =>
    run(() => (sample ? Promise.resolve({ ok: true as const }) : saveSettings(patch)));

  const changeGoal = async (value: Goal) => {
    const previous = goal;
    setGoal(value);
    const result = await persist({ goal: value });
    if (!result.ok) setGoal(previous);
  };

  const changeOneAction = async (next: boolean) => {
    const previous = oneAction;
    setOneAction(next);
    const result = await persist({ oneAction: next });
    if (!result.ok) setOneAction(previous);
  };

  const changeReminder = async (
    key: "reminderRecovery" | "reminderEssentials" | "reminderCard",
    next: boolean,
  ) => {
    const previous =
      key === "reminderRecovery"
        ? reminderRecovery
        : key === "reminderEssentials"
          ? reminderEssentials
          : reminderCard;
    const setter =
      key === "reminderRecovery"
        ? setReminderRecovery
        : key === "reminderEssentials"
          ? setReminderEssentials
          : setReminderCard;
    setter(next);
    const result = await persist({ [key]: next });
    if (!result.ok) setter(previous);
  };

  return (
    <div className="mx-auto grid w-full max-w-[720px] gap-4 lg:gap-5">
      <BackToSettings />
      <SettingsDeepLink />
      <SettingsCard title="Daily and reminders" sample={sample} status={state}>
        <div className="grid gap-5">
          <div id="goal" className="scroll-mt-24">
            <h3 className="font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold">
              Goal
            </h3>
            <div role="radiogroup" aria-label="Goal" className="mt-2 grid grid-cols-3 gap-2">
              {GOAL_OPTIONS.map((option) => {
                const selected = goal === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => void changeGoal(option.value)}
                    className={cn(
                      "min-h-11 rounded-[var(--r-btn)] border-[1.5px] px-3 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold transition-colors",
                      selected
                        ? "border-[var(--text)] bg-[var(--sea-tint)] text-[var(--primary)]"
                        : "border-[var(--border)] bg-[var(--surface)] text-[var(--primary)] hover:border-[var(--input)]",
                      focusRing,
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div id="one-action" className="scroll-mt-24 border-t border-[var(--border)] pt-4">
            <ToggleRow
              label="One action today"
              hint="Shows one small thing to do on Home."
              checked={oneAction}
              onChange={(next) => void changeOneAction(next)}
            />
          </div>

          <div id="reminders" className="scroll-mt-24 border-t border-[var(--border)] pt-4">
            <h3 className="font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold">
              Reminders by email
            </h3>
            <p className="mt-1 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
              Email sending is not switched on yet. These choices are saved for when it is.
            </p>
            <div className="mt-2">
              <ToggleRow
                label="Recovery check-ins"
                checked={reminderRecovery}
                onChange={(next) => void changeReminder("reminderRecovery", next)}
              />
              <ToggleRow
                label="Confirm my essentials every six months"
                checked={reminderEssentials}
                onChange={(next) => void changeReminder("reminderEssentials", next)}
              />
              <ToggleRow
                label="Reprint my card"
                checked={reminderCard}
                onChange={(next) => void changeReminder("reminderCard", next)}
              />
            </div>
          </div>

        </div>
      </SettingsCard>
    </div>
  );
}
