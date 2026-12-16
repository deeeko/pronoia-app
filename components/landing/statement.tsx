"use client";

import * as React from "react";
import { useLanding } from "./landing-context";

const WORDS: { text: string; key?: boolean }[] = [
  { text: "Paranoia" },
  { text: "expects" },
  { text: "the" },
  { text: "worst." },
  { text: "Pronoia", key: true },
  { text: "prepares" },
  { text: "for" },
  { text: "it." },
];

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/** The statement line: each word lights up as the line scrolls past. */
export function Statement() {
  const { reducedMotion } = useLanding();
  const pRef = React.useRef<HTMLParagraphElement>(null);

  React.useEffect(() => {
    const p = pRef.current;
    if (!p) return;
    if (reducedMotion) return;
    const wordEls = Array.from(p.querySelectorAll<HTMLSpanElement>(".w"));
    let ticking = false;

    const update = () => {
      ticking = false;
      const r = p.getBoundingClientRect();
      const vh = window.innerHeight;
      const progress = clamp((vh * 0.82 - r.top) / (vh * 0.5));
      const lit = Math.round(progress * wordEls.length);
      wordEls.forEach((w, i) => w.classList.toggle("on", i < lit));
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [reducedMotion]);

  return (
    <section className="stmt" id="stmt" aria-label="Why Pronoia">
      <div className="wrap">
        <p ref={pRef}>
          {WORDS.map((w, i) => (
            <React.Fragment key={w.text}>
              {i > 0 ? " " : null}
              <span className={`w${w.key ? " k" : ""}`}>{w.text}</span>
            </React.Fragment>
          ))}
        </p>
      </div>
    </section>
  );
}
