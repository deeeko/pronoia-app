"use client";

import * as React from "react";

const FOCUSABLE =
  'a[href]:not([aria-disabled="true"]), button:not(:disabled):not([aria-disabled="true"]), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"]):not(:disabled):not([aria-disabled="true"])';

export function SettingsDeepLink() {
  React.useEffect(() => {
    let timer: number | undefined;
    let clearHighlight: number | undefined;
    let focusTimer: number | undefined;

    const run = () => {
      const id = decodeURIComponent(window.location.hash.replace(/^#/, ""));
      if (!id) return;
      const target = document.getElementById(id);
      if (!target) return;

      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      document.querySelectorAll("[data-settings-highlight]").forEach((item) => {
        item.removeAttribute("data-settings-highlight");
      });

      target.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "start",
      });

      if (!reduceMotion) {
        target.setAttribute("data-settings-highlight", "true");
        window.clearTimeout(clearHighlight);
        clearHighlight = window.setTimeout(() => {
          target.removeAttribute("data-settings-highlight");
        }, 1600);
      }

      const inside = target.matches(FOCUSABLE)
        ? target
        : target.querySelector<HTMLElement>(FOCUSABLE);
      const focusTarget = inside ?? target;
      const applyFocus = () => {
        if (!document.contains(focusTarget)) return;
        if (!inside && !focusTarget.hasAttribute("tabindex")) {
          focusTarget.setAttribute("tabindex", "-1");
        }
        focusTarget.focus({ preventScroll: true });
      };

      applyFocus();
      window.clearTimeout(focusTimer);
      focusTimer = window.setTimeout(() => {
        if (document.activeElement === document.body) applyFocus();
      }, 200);
    };

    const schedule = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(run, 0);
    };

    schedule();
    window.addEventListener("hashchange", schedule);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(clearHighlight);
      window.clearTimeout(focusTimer);
      window.removeEventListener("hashchange", schedule);
    };
  }, []);

  return null;
}
