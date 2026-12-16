"use client";

import * as React from "react";

/** Reveals elements marked with data-reveal as they scroll into view. */
export function RevealBoot() {
  React.useEffect(() => {
    const motion = document.documentElement.classList.contains("motion");
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (!motion) {
      els.forEach((el) => el.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: "0px 0px -6% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return null;
}
