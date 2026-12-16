"use client";

import * as React from "react";
import { PACKS, type Pack } from "@/lib/landing-data";

export type PanelId = "signin" | "help" | "menu" | "privacy" | "terms" | "cookies" | null;

type LandingContextValue = {
  panel: PanelId;
  openPanel: (id: Exclude<PanelId, null>) => void;
  closePanel: () => void;
  /** The country the visitor chose by hand; the emergency help panel follows it. */
  homePackIndex: number;
  homePack: Pack;
  selectHomePack: (index: number) => void;
  reducedMotion: boolean;
};

const LandingContext = React.createContext<LandingContextValue | null>(null);

export function useLanding() {
  const ctx = React.useContext(LandingContext);
  if (!ctx) throw new Error("useLanding must be used inside LandingProvider");
  return ctx;
}

export function LandingProvider({ children }: { children: React.ReactNode }) {
  const [panel, setPanel] = React.useState<PanelId>(null);
  const [homePackIndex, setHomePackIndex] = React.useState(0);
  const [reducedMotion, setReducedMotion] = React.useState(false);

  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const openPanel = React.useCallback((id: Exclude<PanelId, null>) => setPanel(id), []);
  const closePanel = React.useCallback(() => setPanel(null), []);
  const selectHomePack = React.useCallback((index: number) => setHomePackIndex(index), []);

  const value = React.useMemo<LandingContextValue>(
    () => ({
      panel,
      openPanel,
      closePanel,
      homePackIndex,
      homePack: PACKS[homePackIndex],
      selectHomePack,
      reducedMotion,
    }),
    [panel, openPanel, closePanel, homePackIndex, selectHomePack, reducedMotion],
  );

  return <LandingContext.Provider value={value}>{children}</LandingContext.Provider>;
}
