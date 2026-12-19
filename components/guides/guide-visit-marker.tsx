"use client";

import * as React from "react";
import { GUIDE_OPENED_STORAGE_KEY } from "@/lib/guides";

export function GuideVisitMarker() {
  React.useEffect(() => {
    try {
      window.localStorage.setItem(GUIDE_OPENED_STORAGE_KEY, "1");
    } catch {
      // Storage blocked: the Home card simply stays until dismissed.
    }
  }, []);
  return null;
}
