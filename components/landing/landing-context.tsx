"use client";

import * as React from "react";

export type PanelId = "menu" | null;

type LandingContextValue = {
  panel: PanelId;
  openPanel: (id: Exclude<PanelId, null>) => void;
  closePanel: () => void;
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

  const value = React.useMemo<LandingContextValue>(
    () => ({ panel, openPanel, closePanel, reducedMotion }),
    [panel, openPanel, closePanel, reducedMotion],
  );

  return <LandingContext.Provider value={value}>{children}</LandingContext.Provider>;
}
