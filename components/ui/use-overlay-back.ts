"use client";

import * as React from "react";

type OverlayEntry = {
  id: number;
  close: () => void;
};

let nextId = 1;
const stack: OverlayEntry[] = [];
let ignorePop = 0;
let skipCleanupBack = false;

export function skipOverlayHistoryCleanup() {
  skipCleanupBack = true;
}

function handlePopState() {
  if (ignorePop > 0) {
    ignorePop -= 1;
    return;
  }
  const entry = stack.pop();
  entry?.close();
}

if (typeof window !== "undefined") {
  window.addEventListener("popstate", handlePopState);
}

export function useOverlayBack(
  open: boolean | undefined,
  onOpenChange: ((open: boolean, ...args: any[]) => void) | undefined,
) {
  const closeRef = React.useRef(onOpenChange);
  React.useEffect(() => {
    closeRef.current = onOpenChange;
  }, [onOpenChange]);

  React.useEffect(() => {
    if (!open) return;
    const entry: OverlayEntry = {
      id: nextId++,
      close: () => closeRef.current?.(false),
    };
    stack.push(entry);
    window.history.pushState(
      { ...(window.history.state ?? {}), __pronoiaOverlay: entry.id },
      "",
    );
    return () => {
      const index = stack.findIndex((item) => item.id === entry.id);
      if (index >= 0) stack.splice(index, 1);
      if (skipCleanupBack) {
        skipCleanupBack = false;
        return;
      }
      if (window.history.state?.__pronoiaOverlay === entry.id) {
        ignorePop += 1;
        window.history.back();
      }
    };
  }, [open]);
}
