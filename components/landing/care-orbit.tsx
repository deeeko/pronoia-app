"use client";

import * as React from "react";
import { ORBIT_NODES } from "@/lib/landing-data";
import { useLanding } from "./landing-context";

const N = ORBIT_NODES.length;
const STEP = (Math.PI * 2) / N;
const TILT = -0.17;
const TILT_DEG = (TILT * 180) / Math.PI;

/*
 * The care orbit: eight parts of Pronoia set around the spark.
 * The ring turns slowly, a beam sweeps round and lights the node it passes,
 * and the caption names whatever is lit. Drag, tap a name, or use the arrow keys.
 */
export function CareOrbit() {
  const { reducedMotion } = useLanding();
  const rootRef = React.useRef<HTMLDivElement>(null);
  const svgRef = React.useRef<SVGSVGElement>(null);
  const beamRef = React.useRef<SVGPathElement>(null);
  const ringRef = React.useRef<SVGEllipseElement>(null);
  const coreRef = React.useRef<HTMLDivElement>(null);
  const lineRefs = React.useRef<(SVGLineElement | null)[]>([]);
  const nodeRefs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const [selected, setSelected] = React.useState(0);
  const [on, setOn] = React.useState(false);
  const pickRef = React.useRef<(i: number, user: boolean) => void>(() => {});

  React.useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const beam = beamRef.current!;
    const ring = ringRef.current!;
    const core = coreRef.current!;
    const lines = lineRefs.current;
    const btns = nodeRefs.current as HTMLButtonElement[];
    const rm = reducedMotion;

    let W = 1;
    let H = 1;
    let cx = 0;
    let cy = 0;
    let rx = 0;
    let ry = 0;
    let base = Math.PI / 2;
    let beamA = -Math.PI / 2;
    let sel = -1;
    let hold = 0;
    let last = performance.now();
    let vis = false;
    let drag: { x: number; b: number } | null = null;
    let running = false;
    let raf = 0;
    let hw: number[] = [];
    const pos: [number, number][] = [];

    const pick = (i: number, user: boolean) => {
      if (user) hold = performance.now() + 7000;
      if (i === sel) return;
      sel = i;
      btns.forEach((b, j) => b.classList.toggle("sel", j === i));
      setSelected(i);
    };
    pickRef.current = pick;

    const draw = (t: number) => {
      let best = 0;
      let bd = 9;
      btns.forEach((b, i) => {
        const a = base + i * STEP;
        const ex = Math.cos(a) * rx;
        const ey = Math.sin(a) * ry;
        const dp = (Math.sin(a) + 1) / 2;
        const sc = 0.92 + 0.12 * dp;
        const m = (hw[i] || 40) * sc + 6;
        const x = Math.min(
          W - m,
          Math.max(m, cx + ex * Math.cos(TILT) - ey * Math.sin(TILT)),
        );
        const y = cy + ex * Math.sin(TILT) + ey * Math.cos(TILT);
        pos[i] = [x, y];
        b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) scale(${sc.toFixed(3)})`;
        b.style.zIndex = dp > 0.45 ? "4" : "1";
        b.style.opacity = (0.8 + 0.2 * dp).toFixed(2);
        let d = Math.atan2(y - cy, x - cx) - beamA;
        d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d)));
        const lit = d < 0.2;
        b.classList.toggle("lit", lit);
        const l = lines[i];
        if (l) {
          l.setAttribute("x1", String(cx));
          l.setAttribute("y1", String(cy));
          l.setAttribute("x2", x.toFixed(1));
          l.setAttribute("y2", y.toFixed(1));
          l.setAttribute("stroke", lit ? "#7AE582" : "#F1FAF5");
          l.setAttribute("stroke-opacity", lit ? ".75" : ".13");
          l.setAttribute("stroke-width", lit ? "2" : "1");
        }
        if (d < bd) {
          bd = d;
          best = i;
        }
      });
      if (!rm && t > hold && bd < 0.09) pick(best, false);
      const L = Math.hypot(W, H);
      const h = 0.21;
      beam.setAttribute(
        "d",
        `M${cx} ${cy} L${(cx + Math.cos(beamA - h) * L).toFixed(1)} ${(cy + Math.sin(beamA - h) * L).toFixed(1)} L${(cx + Math.cos(beamA + h) * L).toFixed(1)} ${(cy + Math.sin(beamA + h) * L).toFixed(1)} Z`,
      );
    };

    const aimAt = (i: number) => {
      const p = pos[i];
      if (p) beamA = Math.atan2(p[1] - cy, p[0] - cx);
      draw(performance.now());
    };

    const loop = (t: number) => {
      const dt = Math.min(64, t - last);
      last = t;
      if (!drag && t > hold) base += dt * 0.00007;
      beamA += dt * 0.00042;
      draw(t);
      if (vis) raf = requestAnimationFrame(loop);
      else running = false;
    };

    const start = () => {
      if (rm || running) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    };

    const size = () => {
      const r = el.getBoundingClientRect();
      W = r.width;
      H = r.height;
      const narrow = W < 600;
      cx = W / 2;
      cy = H * (narrow ? 0.34 : 0.46);
      rx = W * (narrow ? 0.46 : 0.41);
      ry = H * (narrow ? 0.28 : 0.27);
      core.style.setProperty("--cy", ((cy / H) * 100).toFixed(2) + "%");
      hw = btns.map((b) => b.offsetWidth / 2);
      svgRef.current?.setAttribute("viewBox", `0 0 ${W} ${H}`);
      ring.setAttribute("cx", String(cx));
      ring.setAttribute("cy", String(cy));
      ring.setAttribute("rx", String(rx));
      ring.setAttribute("ry", String(ry));
      ring.setAttribute("transform", `rotate(${TILT_DEG.toFixed(2)} ${cx} ${cy})`);
      draw(performance.now());
    };

    const onPointerDown = (e: PointerEvent) => {
      drag = { x: e.clientX, b: base };
      el.classList.add("grab");
      el.setPointerCapture?.(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!drag) return;
      base = drag.b + (e.clientX - drag.x) * 0.008;
      hold = performance.now() + 5000;
      if (rm) draw(0);
    };
    const endDrag = () => {
      drag = null;
      el.classList.remove("grab");
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      base += e.key === "ArrowLeft" ? -STEP : STEP;
      const f = ((Math.round((Math.PI / 2 - base) / STEP) % N) + N) % N;
      pick(f, true);
      if (rm) aimAt(f);
      else draw(performance.now());
    };

    const resizeObserver = new ResizeObserver(size);
    resizeObserver.observe(el);
    const intersectionObserver = new IntersectionObserver((entries) => {
      vis = entries[0].isIntersecting;
      if (vis) start();
    });
    intersectionObserver.observe(el);

    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointermove", onPointerMove);
    el.addEventListener("pointerup", endDrag);
    el.addEventListener("pointercancel", endDrag);
    el.addEventListener("keydown", onKeyDown);

    pick(0, false);
    sel = 0;
    btns.forEach((b, j) => b.classList.toggle("sel", j === 0));
    size();
    if (rm) aimAt(0);

    const onTimer = window.setTimeout(() => setOn(true), rm ? 0 : 1100);

    return () => {
      window.clearTimeout(onTimer);
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerup", endDrag);
      el.removeEventListener("pointercancel", endDrag);
      el.removeEventListener("keydown", onKeyDown);
    };
  }, [reducedMotion]);

  const current = ORBIT_NODES[selected];

  return (
    <div
      ref={rootRef}
      className={`orbit dark${on ? " on" : ""}`}
      id="orbit"
      tabIndex={0}
      role="group"
      aria-label="The care orbit: everything Pronoia connects. Drag it, or use the left and right arrow keys, to turn it."
    >
      <svg ref={svgRef} aria-hidden="true">
        <path ref={beamRef} fill="#7AE582" fillOpacity={0.13} />
        <ellipse ref={ringRef} fill="none" stroke="#F1FAF5" strokeOpacity={0.22} strokeWidth={1.5} />
        <g>
          {ORBIT_NODES.map((node, i) => (
            <line
              key={node.name}
              ref={(line) => {
                lineRefs.current[i] = line;
              }}
              stroke="#F1FAF5"
              strokeOpacity={0.13}
              strokeWidth={1}
            />
          ))}
        </g>
      </svg>
      <div className="core" ref={coreRef} aria-hidden="true">
        <svg viewBox="0 0 1024 1024">
          <g className="rings">
            <circle cx="512" cy="512" r="400" />
            <circle cx="512" cy="512" r="490" />
          </g>
          <use
            href="#spk"
            x="232"
            y="232"
            width="560"
            height="560"
            style={{ ["--sc" as string]: "#FBFEFC", ["--lc" as string]: "#7AE582" }}
          />
        </svg>
      </div>
      <div>
        {ORBIT_NODES.map((node, i) => (
          <button
            key={node.name}
            ref={(btn) => {
              nodeRefs.current[i] = btn;
            }}
            type="button"
            className={`node${node.emergency ? " em" : ""}${i === selected ? " sel" : ""}`}
            onClick={() => pickRef.current(i, true)}
            onPointerEnter={() => pickRef.current(i, true)}
            onFocus={() => pickRef.current(i, true)}
          >
            {node.name}
          </button>
        ))}
      </div>
      <p className="orbit-cap" aria-live="polite">
        <span>
          <b>{current.name}:</b> {current.blurb}
        </span>
        <small>Drag the ring or use the arrow keys. Tap any name.</small>
      </p>
    </div>
  );
}
