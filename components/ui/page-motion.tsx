"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

export function PageMotion({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/app";
  const still =
    pathname.startsWith("/app/emergency") || pathname === "/preview-emergency-tmp";
  return (
    <div key={pathname} className={`page-motion${still ? " page-motion-still" : ""}`}>
      {children}
    </div>
  );
}
