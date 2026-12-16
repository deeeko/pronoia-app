"use client";

import * as React from "react";
import { PACKS } from "@/lib/landing-data";
import { useLanding } from "./landing-context";

/** The country switcher: the emergency number rolls to the chosen region pack. */
export function Anywhere() {
  const { selectHomePack, reducedMotion } = useLanding();
  const [shown, setShown] = React.useState(0);
  const holdRef = React.useRef(0);
  const visRef = React.useRef(false);
  const sectionRef = React.useRef<HTMLElement>(null);

  const choose = React.useCallback(
    (i: number, byUser: boolean) => {
      setShown(i);
      if (byUser) {
        holdRef.current = performance.now() + 12000;
        selectHomePack(i);
      }
    },
    [selectHomePack],
  );

  React.useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const io = new IntersectionObserver(
      (entries) => {
        visRef.current = entries[0].isIntersecting;
      },
      { threshold: 0.4 },
    );
    io.observe(section);
    return () => io.disconnect();
  }, []);

  React.useEffect(() => {
    if (reducedMotion) return;
    const id = window.setInterval(() => {
      if (visRef.current && performance.now() > holdRef.current) {
        setShown((s) => (s + 1) % PACKS.length);
      }
    }, 2800);
    return () => window.clearInterval(id);
  }, [reducedMotion]);

  const pack = PACKS[shown];
  const digits = pack.number.split("");

  return (
    <section className="anywhere dark" id="anywhere" aria-labelledby="aH" ref={sectionRef}>
      <div className="wrap agrid">
        <div>
          <h2 className="h-title" id="aH" data-reveal>
            Wherever you are, it knows the number.
          </h2>
          <p data-reveal data-d="1">
            Each country is a small region pack: its emergency numbers, language and units. Cross a
            border and Pronoia switches with you, even without signal.
          </p>
        </div>
        <div className="odo-box" data-reveal data-d="1">
          <div className="odo-l" aria-live="polite">
            {pack.kind} number in {pack.country}
            <span className="sr-only">: {pack.number}</span>
          </div>
          <div className="odo num" aria-hidden="true">
            {digits.map((digit, i) => (
              <span
                key={i}
                className="col"
                style={{
                  transform: `translateY(-${digit}em)`,
                  transitionDelay: `${i * 90}ms`,
                }}
              >
                {"0123456789".split("").map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </span>
            ))}
          </div>
          <div className="packs" role="group" aria-label="Show the number for a country">
            {PACKS.map((p, i) => (
              <button
                key={p.country}
                type="button"
                aria-pressed={i === shown}
                onClick={() => choose(i, true)}
              >
                {p.country}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
