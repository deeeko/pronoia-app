"use client";

import * as React from "react";
import { QUICK_LOG } from "@/lib/landing-data";
import { useLanding } from "../landing-context";
import { DailyScene, EmergencyScene, RecordScene } from "./scenes";
import { DailyScreen, EmergencyScreen, PhoneFrame, RecordScreen } from "./phones";

const SERVICES = [
  {
    name: "Record",
    headline: "Know yourself before anyone asks.",
    body: "Two minutes of questions builds what a hospital needs: blood group, allergies, medicines and conditions. Add lab results and it estimates your biological age, always with its range.",
    chips: ["Medical profile", "Lab results", "Emergency card", "Mail my doctor"],
  },
  {
    name: "Daily",
    headline: "One sentence logs the day.",
    body: "Type or say what you did. Pronoia files your activity, meals and sleep, and does the sums with published formulas. What it can't read, it shows back instead of guessing.",
    chips: ["Move", "Eat", "Rest", "Readiness"],
  },
  {
    name: "Emergency",
    headline: "When it matters, it already knows you.",
    body: "Say what happened. Fixed rules set the urgency, show the local number and give first aid one step at a time, built on your record.",
    chips: ["Guided first aid", "Local number", "Response team", "Handover"],
  },
] as const;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export function ServicesSection() {
  const { reducedMotion } = useLanding();
  const svcRef = React.useRef<HTMLElement>(null);
  const partRefs = React.useRef<(HTMLElement | null)[]>([]);
  const tabRefs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const figRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const phoneRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const qlRef = React.useRef<HTMLSpanElement>(null);
  const weekNumRef = React.useRef<HTMLSpanElement>(null);
  const weekBarRef = React.useRef<HTMLElement>(null);
  const goPartRef = React.useRef<(j: number) => void>(() => {});

  React.useEffect(() => {
    const svc = svcRef.current;
    if (!svc) return;
    // Copies taken now: React nulls the ref slots on unmount before cleanup runs.
    const parts = partRefs.current.filter(Boolean) as HTMLElement[];
    const tabs = tabRefs.current.filter(Boolean) as HTMLButtonElement[];
    const rm = reducedMotion;
    const pinQuery = window.matchMedia("(min-width:900px) and (min-height:640px)");

    let pinned = false;
    let cur = -1;
    let wasTimer = 0;
    let typeRaf = 0;
    let weekTimer = 0;
    let flatIO: IntersectionObserver | null = null;
    let rafScroll = 0;

    const countTo = (el: HTMLElement, a: number, b: number, ms: number) => {
      if (rm) {
        el.textContent = String(b);
        return;
      }
      const t0 = performance.now();
      const frame = (t: number) => {
        const k = clamp((t - t0) / ms);
        el.textContent = String(Math.round(a + (b - a) * (1 - Math.pow(1 - k, 3))));
        if (k < 1) requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    };

    const daily = (on: boolean) => {
      const ql = qlRef.current;
      const wkNum = weekNumRef.current;
      const wkBar = weekBarRef.current;
      if (!ql || !wkNum || !wkBar) return;
      cancelAnimationFrame(typeRaf);
      window.clearTimeout(weekTimer);
      if (!on) {
        ql.textContent = "";
        wkNum.textContent = "82";
        wkBar.style.setProperty("--w", "55%");
        return;
      }
      if (rm) {
        ql.textContent = QUICK_LOG;
        wkNum.textContent = "138";
        wkBar.style.setProperty("--w", "92%");
        return;
      }
      const t0 = performance.now() + 650;
      const frame = (t: number) => {
        const k = clamp((t - t0) / 1700);
        ql.textContent = QUICK_LOG.slice(0, Math.round(k * QUICK_LOG.length));
        if (k < 1) typeRaf = requestAnimationFrame(frame);
      };
      typeRaf = requestAnimationFrame(frame);
      weekTimer = window.setTimeout(() => {
        countTo(wkNum, 82, 138, 1100);
        wkBar.style.setProperty("--w", "92%");
      }, 3300);
    };

    const activate = (i: number) => {
      if (i === cur) return;
      const prev = cur;
      cur = i;
      parts.forEach((p, j) => {
        p.classList.toggle("on", j === i);
        p.classList.toggle("was", j === prev);
        if (pinned) p.setAttribute("aria-hidden", String(j !== i));
      });
      tabs.forEach((b, j) => {
        b.setAttribute("aria-selected", String(j === i));
        b.tabIndex = j === i ? 0 : -1;
      });
      window.clearTimeout(wasTimer);
      wasTimer = window.setTimeout(() => parts.forEach((p) => p.classList.remove("was")), 1000);
      if (i === 1) daily(true);
      else if (prev === 1) daily(false);
    };

    const layout = () => {
      parts.forEach((p, i) => {
        const fig = figRefs.current[i];
        const ph = phoneRefs.current[i];
        if (!fig || !ph) return;
        const fh = fig.clientHeight;
        const fw = fig.clientWidth;
        if (!fh || !fw) return;
        const s = Math.max(0.3, Math.min(1, (fh - 40) / 566, (fw - 32) / 268, pinned ? 1 : 0.8));
        fig.style.setProperty("--ps", s.toFixed(3));
        const r = ph.getBoundingClientRect();
        const fr = fig.getBoundingClientRect();
        fig.style.setProperty("--cx", (((r.left + r.width / 2 - fr.left) / fw) * 100).toFixed(1) + "%");
        fig.style.setProperty("--cy", (((r.top + r.height / 2 - fr.top) / fh) * 100).toFixed(1) + "%");
      });
    };

    const svcScroll = () => {
      const vh = window.innerHeight;
      if (pinned) {
        const r = svc.getBoundingClientRect();
        const span = Math.max(1, r.height - vh);
        const p = clamp(-r.top / span);
        const f = p * 3;
        const i = Math.min(2, Math.floor(f));
        const k = clamp(f - i);
        activate(i);
        tabs.forEach((b, j) => b.style.setProperty("--k", (j < i ? 1 : j === i ? k : 0).toFixed(3)));
        parts[i].style.setProperty("--k", k.toFixed(3));
      } else if (!rm) {
        parts.forEach((p) => {
          const r = p.getBoundingClientRect();
          if (r.bottom < 0 || r.top > vh) return;
          p.style.setProperty("--k", clamp((vh - r.top) / (vh + r.height)).toFixed(3));
        });
      }
    };

    const setMode = () => {
      pinned = pinQuery.matches;
      svc.classList.toggle("pin", pinned);
      flatIO?.disconnect();
      flatIO = null;
      if (pinned) {
        parts.forEach((p) => {
          p.classList.remove("on", "was");
          p.removeAttribute("aria-hidden");
        });
        cur = -1;
        layout();
        svcScroll();
      } else {
        parts.forEach((p) => {
          p.removeAttribute("aria-hidden");
          p.classList.remove("was");
        });
        layout();
        if (rm) {
          parts.forEach((p) => p.classList.add("on"));
          cur = 1;
          daily(true);
        } else {
          parts.forEach((p) => p.classList.remove("on"));
          cur = -1;
          flatIO = new IntersectionObserver(
            (entries) =>
              entries.forEach((e) => {
                if (e.isIntersecting) {
                  const p = e.target as HTMLElement;
                  p.classList.add("on");
                  if (p.id === "pt1") daily(true);
                  flatIO?.unobserve(p);
                }
              }),
            { threshold: 0.22 },
          );
          parts.forEach((p) => flatIO?.observe(p));
        }
      }
    };

    const goPart = (j: number) => {
      if (pinned) {
        const top = svc.getBoundingClientRect().top + window.scrollY;
        const span = svc.offsetHeight - window.innerHeight;
        window.scrollTo({
          top: top + span * (j / 3) + (j ? span * 0.04 : 0),
          behavior: rm ? "auto" : "smooth",
        });
      } else {
        parts[j].scrollIntoView({ behavior: rm ? "auto" : "smooth" });
      }
    };
    goPartRef.current = goPart;

    const onScroll = () => {
      cancelAnimationFrame(rafScroll);
      rafScroll = requestAnimationFrame(() => {
        svcScroll();
      });
    };
    const onResize = () => {
      layout();
      svcScroll();
    };

    const resizeObserver = new ResizeObserver(() => layout());
    resizeObserver.observe(svc);
    pinQuery.addEventListener("change", setMode);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);

    setMode();
    svcScroll();
    let alive = true;
    document.fonts?.ready.then(() => {
      if (alive) layout();
    });

    return () => {
      alive = false;
      resizeObserver.disconnect();
      flatIO?.disconnect();
      pinQuery.removeEventListener("change", setMode);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(rafScroll);
      cancelAnimationFrame(typeRaf);
      window.clearTimeout(weekTimer);
      window.clearTimeout(wasTimer);
      svc.classList.remove("pin");
      parts.forEach((p) => {
        if (!p || !p.isConnected) return;
        p.classList.remove("on", "was");
        p.removeAttribute("aria-hidden");
        p.style.removeProperty("--k");
      });
      tabs.forEach((b) => {
        if (!b || !b.isConnected) return;
        b.setAttribute("aria-selected", "false");
        b.tabIndex = -1;
        b.style.removeProperty("--k");
      });
      cur = -1;
    };
  }, [reducedMotion]);

  return (
    <section className="svc" id="services" aria-labelledby="svH" ref={svcRef}>
      <div className="svc-pin">
        <div className="wrap svc-in">
          <div className="svc-top">
            <h2 className="h-title" id="svH" data-reveal>
              Three services. One record.
            </h2>
            <div className="tabs" role="tablist" aria-label="The three services">
              {SERVICES.map((s, i) => (
                <button
                  key={s.name}
                  ref={(el) => {
                    tabRefs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`tb${i}`}
                  aria-controls={`pt${i}`}
                  aria-selected={i === 0}
                  tabIndex={i === 0 ? 0 : -1}
                  className={i === 2 ? "em" : undefined}
                  onClick={() => goPartRef.current(i)}
                  onKeyDown={(e) => {
                    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
                    e.preventDefault();
                    const n = (i + (e.key === "ArrowRight" ? 1 : -1) + 3) % 3;
                    tabRefs.current[n]?.focus();
                    goPartRef.current(n);
                  }}
                >
                  {s.name}
                  <span className="f">
                    <i />
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="stage2" id="stage2">
            {SERVICES.map((s, i) => (
              <article
                key={s.name}
                ref={(el) => {
                  partRefs.current[i] = el;
                }}
                className={`part${i === 2 ? " p-em" : i === 1 ? " p-daily" : ""}`}
                id={`pt${i}`}
                role="tabpanel"
                aria-labelledby={`tb${i}`}
              >
                <div className="ptxt">
                  <h3>
                    <span className="sname">{s.name}</span>
                    {s.headline}
                  </h3>
                  <p>{s.body}</p>
                  <div className="chips">
                    {s.chips.map((chip) => (
                      <span key={chip}>{chip}</span>
                    ))}
                  </div>
                </div>
                <div
                  className="pfig"
                  ref={(el) => {
                    figRefs.current[i] = el;
                  }}
                >
                  {i === 0 ? <RecordScene /> : i === 1 ? <DailyScene /> : <EmergencyScene />}
                  <PhoneFrame
                    phoneRef={(el) => {
                      phoneRefs.current[i] = el;
                    }}
                  >
                    {i === 0 ? (
                      <RecordScreen />
                    ) : i === 1 ? (
                      <DailyScreen
                        qlRef={(el) => {
                          qlRef.current = el;
                        }}
                        weekNumberRef={(el) => {
                          weekNumRef.current = el;
                        }}
                        weekBarRef={(el) => {
                          weekBarRef.current = el;
                        }}
                      />
                    ) : (
                      <EmergencyScreen />
                    )}
                  </PhoneFrame>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
