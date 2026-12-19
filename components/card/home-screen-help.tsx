"use client";

import * as React from "react";
import { useInstallPrompt } from "@/components/install/install-guide";
import { Button } from "@/components/ui/button";

const IPHONE_STEPS = [
  "Tap Share in Safari, then Add to Home Screen.",
  "Open Settings, then Wallpaper, and set the card picture as your Lock Screen or Home Screen.",
];

const ANDROID_STEPS = [
  "Tap the browser menu, then Add to Home screen or Install app.",
  "Open the card picture, tap More, then Set as wallpaper.",
];

function Guide({ title, steps }: { title: string; steps: readonly string[] }) {
  return (
    <div>
      <h3 className="font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold">
        {title}
      </h3>
      <ol className="mt-2 grid list-decimal gap-2 pl-5">
        {steps.map((step) => (
          <li key={step} className="pl-1 leading-[1.5]">
            {step}
          </li>
        ))}
      </ol>
    </div>
  );
}

export function HomeScreenHelp() {
  const [showOther, setShowOther] = React.useState(false);
  const { device, canInstall, installed, installing, install } = useInstallPrompt();

  const primary = device === "iphone" ? "iPhone" : "Android";
  const other = device === "iphone" ? "Android" : "iPhone";
  const primarySteps = device === "iphone" ? IPHONE_STEPS : ANDROID_STEPS;
  const otherSteps = device === "iphone" ? ANDROID_STEPS : IPHONE_STEPS;

  return (
    <section
      aria-labelledby="homeScreenH"
      className="rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="homeScreenH" className="text-[length:var(--t-card)]">
          Keep it on your home screen
        </h2>
        {canInstall && !installed ? (
          <Button type="button" onClick={() => void install()} disabled={installing}>
            {installing ? "Opening..." : "Install Pronoia"}
          </Button>
        ) : null}
      </div>
      <p className="mt-2 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
        Save the card pictures above, add Pronoia to your home screen, then set the card picture as
        your wallpaper.
      </p>

      <div className="mt-4">
        <Guide title={primary} steps={primarySteps} />
      </div>

      <div className="mt-3">
        <button
          type="button"
          aria-expanded={showOther}
          onClick={() => setShowOther((value) => !value)}
          className="inline-flex min-h-11 items-center rounded-[var(--r-btn)] font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline decoration-2 underline-offset-4 hover:decoration-[var(--health)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
        >
          {showOther ? "Hide the other phone" : "Show the other phone"}
        </button>
        {showOther ? (
          <div className="mt-3 border-t border-[var(--border)] pt-3">
            <Guide title={other} steps={otherSteps} />
          </div>
        ) : null}
      </div>
    </section>
  );
}
