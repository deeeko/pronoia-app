"use client";

import * as React from "react";
import { useLanding } from "./landing-context";
import { QrCode } from "./qr-code";

type Side = "front" | "back";

const SEES: Record<Side, string[]> = {
  front: [
    "Only the essentials you chose",
    "Printed on the card and inside the code, so it works with no signal",
    "Big-button first aid and the local number",
  ],
  back: [
    "Your full record and a ready handover report",
    "Only with the code made for this emergency, which your response team receives",
    "It ends with the emergency, and every view is logged",
  ],
};

const BACK_ROWS: [string, string][] = [
  ["Full record", "With the code"],
  ["Handover report", "Ready to read"],
  ["The code", "Made for this emergency"],
  ["Every view", "Logged, team told"],
];

/** The emergency card that flips between what a stranger sees and what a paramedic sees. */
export function EmergencyCardSection() {
  const { reducedMotion } = useLanding();
  const [side, setSide] = React.useState<Side>("front");
  const walletRef = React.useRef<HTMLDivElement>(null);
  const flipRef = React.useRef<HTMLDivElement>(null);

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion) return;
    if (!window.matchMedia("(hover: hover)").matches) return;
    const wallet = walletRef.current;
    const flip = flipRef.current;
    if (!wallet || !flip) return;
    const r = wallet.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    flip.style.setProperty("--ry", (x * 16).toFixed(1) + "deg");
    flip.style.setProperty("--rx", (-y * 12).toFixed(1) + "deg");
    flip.style.transitionDuration = "0.15s";
  };

  const onPointerLeave = () => {
    const flip = flipRef.current;
    if (!flip) return;
    flip.style.transitionDuration = "";
    flip.style.setProperty("--ry", "0deg");
    flip.style.setProperty("--rx", "0deg");
  };

  return (
    <section className="cardsec" id="card" aria-labelledby="cH">
      <div className="wrap cgrid">
        <div>
          <h2 className="h-title" id="cH" data-reveal>
            Your card speaks when you can&apos;t.
          </h2>
          <p className="lead" data-reveal data-d="1">
            Keep it in your wallet, on your helmet or as your lock-screen picture. A stranger who
            scans it sees only what you chose, even with no signal.
          </p>
          <div
            className="seg"
            role="group"
            aria-label="Who is looking at the card"
            data-reveal
            data-d="2"
          >
            <button
              type="button"
              data-side="front"
              aria-pressed={side === "front"}
              onClick={() => setSide("front")}
            >
              A stranger sees
            </button>
            <button
              type="button"
              data-side="back"
              aria-pressed={side === "back"}
              onClick={() => setSide("back")}
            >
              A paramedic sees
            </button>
          </div>
          <div className="sees" aria-live="polite">
            {SEES[side].map((line) => (
              <div key={line}>{line}</div>
            ))}
          </div>
        </div>

        <div
          className="wallet"
          ref={walletRef}
          data-reveal
          data-d="1"
          onPointerMove={onPointerMove}
          onPointerLeave={onPointerLeave}
          onClick={() => setSide((s) => (s === "back" ? "front" : "back"))}
        >
          <div className={`flip${side === "back" ? " back" : ""}`} ref={flipRef}>
            <div className="face front" aria-hidden={side === "back"}>
              <div className="ctop">
                <svg viewBox="250 180 600 600" aria-hidden="true">
                  <use
                    href="#spk"
                    x="250"
                    y="180"
                    width="600"
                    height="600"
                    style={{ ["--sc" as string]: "#FBFEFC", ["--lc" as string]: "#7AE582" }}
                  />
                </svg>
                <b>Emergency card</b>
                <span className="tag">Sample</span>
              </div>
              <div className="cbody">
                <div className="ess">
                  <b className="num">O+</b>
                  <span>Penicillin allergy</span>
                  <span>Takes a blood thinner</span>
                </div>
                <div className="qr" aria-hidden="true">
                  <QrCode />
                </div>
              </div>
              <div className="cfoot">Printed Dec 2026 · Scan for first aid</div>
            </div>
            <div className="face backf" aria-hidden={side !== "back"}>
              <h3>For the paramedic at this emergency</h3>
              <ul>
                {BACK_ROWS.map(([label, value]) => (
                  <li key={label}>
                    <span>{label}</span>
                    <b>{value}</b>
                  </li>
                ))}
              </ul>
              <div className="cfoot">No code is ever printed on the card.</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
