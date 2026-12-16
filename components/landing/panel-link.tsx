"use client";

import * as React from "react";
import { useLanding, type PanelId } from "./landing-context";

type PanelLinkProps = {
  panel: Exclude<PanelId, null>;
  className?: string;
  children: React.ReactNode;
  "aria-label"?: string;
};

/** An anchor that opens one of the landing panels instead of navigating away. */
export function PanelLink({ panel, className, children, ...rest }: PanelLinkProps) {
  const { openPanel } = useLanding();
  return (
    <a
      href={`#${panel}`}
      className={className}
      onClick={(e) => {
        e.preventDefault();
        openPanel(panel);
      }}
      {...rest}
    >
      {children}
    </a>
  );
}
