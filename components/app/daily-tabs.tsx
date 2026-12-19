"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "quick", label: "Quick log" },
  { key: "activity", label: "Activity" },
  { key: "meals", label: "Meals" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

export function DailyTabs({
  quickLog,
  activity,
  meals,
}: {
  quickLog: React.ReactNode;
  activity: React.ReactNode;
  meals: React.ReactNode;
}) {
  const [active, setActive] = React.useState<TabKey>("quick");
  const id = React.useId().replace(/:/g, "");
  const tabRefs = React.useRef<Array<HTMLButtonElement | null>>([]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % TABS.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = TABS.length - 1;
    else return;
    event.preventDefault();
    const tab = TABS[next];
    setActive(tab.key);
    tabRefs.current[next]?.focus();
  };

  const panelClass = (key: TabKey) => cn(active === key ? "block" : "hidden lg:block");

  return (
    <div className="mx-auto grid w-full max-w-[720px] gap-4 lg:gap-5">
      <div
        role="tablist"
        aria-label="Daily sections"
        className="grid grid-cols-3 gap-1 rounded-[var(--r-card)] bg-[var(--leaf-tint)] p-1 lg:hidden"
      >
        {TABS.map((tab, index) => {
          const selected = active === tab.key;
          return (
            <button
              key={tab.key}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              type="button"
              role="tab"
              id={`${id}-tab-${tab.key}`}
              aria-selected={selected}
              aria-controls={`${id}-panel-${tab.key}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(tab.key)}
              onKeyDown={(event) => onKeyDown(event, index)}
              className={cn(
                "min-h-12 min-w-0 rounded-[var(--r-btn)] border px-2 font-[family-name:var(--fh)] text-[length:var(--t-small)] leading-[1.15] font-extrabold text-[var(--primary)] transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
                selected
                  ? "border-[var(--border)] bg-[var(--surface)]"
                  : "border-transparent hover:bg-[color-mix(in_srgb,var(--surface)_45%,transparent)]",
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div
        id={`${id}-panel-quick`}
        role="tabpanel"
        aria-labelledby={`${id}-tab-quick`}
        className={panelClass("quick")}
      >
        {quickLog}
      </div>
      <div
        id={`${id}-panel-activity`}
        role="tabpanel"
        aria-labelledby={`${id}-tab-activity`}
        className={panelClass("activity")}
      >
        {activity}
      </div>
      <div
        id={`${id}-panel-meals`}
        role="tabpanel"
        aria-labelledby={`${id}-tab-meals`}
        className={panelClass("meals")}
      >
        {meals}
      </div>
    </div>
  );
}
