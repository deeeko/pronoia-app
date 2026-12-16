"use client";

import * as React from "react";

/*
 * The Pronoia wordmark: Unbounded 800, letters set to overlap, the i dotless,
 * the spark standing in as its dot, and the same lit-to-deep depth as the logo.
 * Letter widths are measured from the loaded font so the overlap stays even.
 */

const LETTERS = ["P", "r", "o", "n", "o", "ı", "a"];
const LOGO_LIT = "#296A7D";
const LOGO_DEEP = "#003544";

type Tone = "teal" | "light";

const TONES: Record<
  Tone,
  { stops: [string, number][]; link: string; dot: string; leaf: string; sheen: number; shade: number }
> = {
  teal: {
    stops: [
      [LOGO_LIT, 0],
      ["#004E64", 0.55],
      [LOGO_DEEP, 1],
    ],
    link: "#7AE582",
    dot: "#25A18E",
    leaf: "#7AE582",
    sheen: 0.22,
    shade: 0.3,
  },
  light: {
    stops: [
      ["#FBFEFC", 0],
      ["#F1FAF5", 0.5],
      ["#CDE0DF", 1],
    ],
    link: "#7AE582",
    dot: "#7AE582",
    leaf: "#25A18E",
    sheen: 0,
    shade: 0.6,
  },
};

type Metrics = { adv: number[]; xh: number; cap: number; family: string };
let metricsPromise: Promise<Metrics> | null = null;

function loadMetrics(): Promise<Metrics> {
  if (!metricsPromise) {
    metricsPromise = (async () => {
      const family =
        getComputedStyle(document.documentElement).getPropertyValue("--font-unbounded").trim() ||
        "Unbounded";
      try {
        await document.fonts.load(`800 100px ${family}`, "Pronıa");
      } catch {
        /* fall back to whatever the browser has */
      }
      const cv = document.createElement("canvas").getContext("2d");
      const adv = LETTERS.map(() => 60);
      if (!cv) return { adv, xh: 56, cap: 72, family };
      cv.font = `800 100px ${family}`;
      const measured = LETTERS.map((c) => cv.measureText(c).width);
      const xh = cv.measureText("ı").actualBoundingBoxAscent || 56;
      const cap = cv.measureText("P").actualBoundingBoxAscent || 72;
      return { adv: measured, xh, cap, family };
    })();
  }
  return metricsPromise;
}

type WordmarkProps = {
  tone?: Tone;
  /** How much each letter overlaps the one before it, in em of the 100px letter size. */
  overlap?: number;
  /** Delay before the entrance, in ms. */
  delay?: number;
  /** Line the middle of the capitals up with neighbours (used in the nav). */
  align?: boolean;
  /** Accessible name. Omit for purely decorative copies. */
  label?: string;
  className?: string;
  /** Wait until the wordmark scrolls into view before animating (footer). */
  animateOnView?: boolean;
};

export function Wordmark({
  tone = "teal",
  overlap = 0.11,
  delay = 0,
  align = false,
  label,
  className = "",
  animateOnView = false,
}: WordmarkProps) {
  const rawId = React.useId();
  const id = "wm" + rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const [metrics, setMetrics] = React.useState<Metrics | null>(null);
  const [go, setGo] = React.useState(false);
  const ref = React.useRef<HTMLSpanElement>(null);

  React.useEffect(() => {
    let alive = true;
    loadMetrics().then((m) => {
      if (alive) setMetrics(m);
    });
    return () => {
      alive = false;
    };
  }, []);

  React.useEffect(() => {
    if (!metrics) return;
    const motion = document.documentElement.classList.contains("motion");
    if (!motion) {
      setGo(true);
      return;
    }
    if (animateOnView && ref.current) {
      const io = new IntersectionObserver(
        (entries) => {
          if (entries[0].isIntersecting) {
            setGo(true);
            io.disconnect();
          }
        },
        { threshold: 0.3 },
      );
      io.observe(ref.current);
      return () => io.disconnect();
    }
    const raf = requestAnimationFrame(() => setGo(true));
    return () => cancelAnimationFrame(raf);
  }, [metrics, animateOnView]);

  let content: React.ReactNode = null;

  if (metrics) {
    const { adv, xh, cap, family } = metrics;
    const ov = overlap * 100;
    const xs: number[] = [];
    let x = 0;
    adv.forEach((a) => {
      xs.push(x);
      x += a - ov;
    });
    const W = x + ov;
    const base = Math.max(cap, xh + 54) + 2;
    const H = base + 3;
    const T = TONES[tone];
    const text = (i: number, extra: React.SVGProps<SVGTextElement> = {}) => (
      <text x={xs[i].toFixed(1)} y={base.toFixed(1)} {...extra}>
        {LETTERS[i]}
      </text>
    );

    const s = 46;
    const cx = xs[5] + adv[5] / 2;
    const cy = base - xh - 27;
    const alignShift = align ? `0 ${(-((base - cap / 2) / H - 0.5) * 100).toFixed(2)}%` : undefined;

    content = (
      <svg
        viewBox={`0 0 ${W.toFixed(1)} ${H.toFixed(1)}`}
        fontFamily={`${family}, Nunito, sans-serif`}
        fontWeight={800}
        fontSize={100}
        aria-hidden="true"
        style={{ fontFamily: `${family}, Nunito, sans-serif` }}
      >
        <defs>
          <linearGradient
            id={`${id}g`}
            gradientUnits="userSpaceOnUse"
            x1={0}
            y1={(base - cap).toFixed(1)}
            x2={(W * 0.06).toFixed(1)}
            y2={base.toFixed(1)}
          >
            {T.stops.map(([color, offset]) => (
              <stop key={offset} offset={offset} stopColor={color} />
            ))}
          </linearGradient>
          <radialGradient
            id={`${id}s`}
            gradientUnits="userSpaceOnUse"
            cx={(W * 0.2).toFixed(1)}
            cy={(base - cap).toFixed(1)}
            r={(W * 0.55).toFixed(1)}
          >
            <stop offset={0} stopColor="#FBFEFC" stopOpacity={T.sheen} />
            <stop offset={1} stopColor="#FBFEFC" stopOpacity={0} />
          </radialGradient>
          <filter
            id={`${id}f`}
            filterUnits="userSpaceOnUse"
            x={-40}
            y={-80}
            width={(W + 100).toFixed(1)}
            height={(H + 130).toFixed(1)}
            colorInterpolationFilters="sRGB"
          >
            <feDropShadow
              dx={1.4}
              dy={2.6}
              stdDeviation={2.2}
              floodColor={LOGO_DEEP}
              floodOpacity={T.shade}
            />
          </filter>
          {LETTERS.map((_, i) =>
            i === 0 ? null : (
              <clipPath key={i} id={`${id}c${i}`}>
                {text(i - 1)}
              </clipPath>
            ),
          )}
          <clipPath id={`${id}box`}>
            <rect
              x={-60}
              y={-240}
              width={(W + 120).toFixed(1)}
              height={(base + 243).toFixed(1)}
            />
          </clipPath>
        </defs>
        <g filter={`url(#${id}f)`}>
          <g clipPath={`url(#${id}box)`}>
            {LETTERS.map((_, i) => (
              <g key={i} className="L" style={{ ["--i" as string]: i }}>
                {text(i, { fill: `url(#${id}g)` })}
                {T.sheen ? text(i, { fill: `url(#${id}s)` }) : null}
              </g>
            ))}
            {LETTERS.map((_, i) =>
              i === 0 ? null : (
                <g key={i} className="K" style={{ ["--i" as string]: i }}>
                  {text(i, { fill: T.link, clipPath: `url(#${id}c${i})` })}
                </g>
              ),
            )}
          </g>
          <g className="D">
            <use
              href="#spk"
              x={(cx - 0.41 * s).toFixed(1)}
              y={(cy - 0.58 * s).toFixed(1)}
              width={s}
              height={s}
              style={{ ["--sc" as string]: T.dot, ["--lc" as string]: T.leaf }}
            />
          </g>
        </g>
      </svg>
    );

    return (
      <span
        ref={ref}
        className={`wm${go ? " go" : ""}${className ? ` ${className}` : ""}`}
        style={{
          ["--d" as string]: `${delay}ms`,
          translate: alignShift,
        }}
        {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      >
        {content}
      </span>
    );
  }

  return (
    <span
      ref={ref}
      className={`wm${go ? " go" : ""}${className ? ` ${className}` : ""}`}
      style={{ ["--d" as string]: `${delay}ms` }}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    />
  );
}
