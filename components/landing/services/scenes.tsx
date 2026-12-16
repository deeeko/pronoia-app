import * as React from "react";
import { sampleQr } from "../qr-code";

const CSSVar = (vars: Record<string, string | number>) =>
  vars as React.CSSProperties;

/* The illustration behind each phone. Purely decorative. */

export function RecordScene() {
  const { n, d } = sampleQr();
  return (
    <div className="scn">
      <svg
        className="scene"
        viewBox="0 0 600 700"
        preserveAspectRatio="xMinYMax slice"
        aria-hidden="true"
      >
        <rect width="600" height="700" className="f-seat" />
        <circle cx="470" cy="140" r="92" className="f-leaf para" style={CSSVar({ "--dp": "-70px" })} />
        <path d="M60 720 V320 A180 180 0 0 1 420 320 V720 Z" className="f-sea" />
        <path d="M104 720 V330 A136 136 0 0 1 376 330 V720 Z" className="f-leaft" />
        <g className="para" style={CSSVar({ "--dp": "-40px" })}>
          <path d="M150 720 C150 640 170 600 215 560" className="st s-teal" strokeWidth={7} />
          <use href="#leafP" className="f-sea" transform="translate(206 568) rotate(-30) scale(.42)" />
          <use href="#leafP" className="f-teal" transform="translate(178 612) rotate(-118) scale(.36)" />
          <use href="#leafP" className="f-leaf" transform="translate(158 664) rotate(-10) scale(.34)" />
        </g>
        <g className="para" style={CSSVar({ "--dp": "60px" })}>
          <g transform="rotate(-8 240 430)">
            <rect x="70" y="322" width="340" height="218" rx="16" className="f-teal" />
            <use
              href="#spk"
              x="84"
              y="334"
              width="46"
              height="46"
              style={CSSVar({ "--sc": "#F1FAF5", "--lc": "#7AE582" })}
            />
            <text x="136" y="365" className="f-bg" fontSize="20">
              Emergency card
            </text>
            <rect x="94" y="398" width="118" height="118" rx="8" fill="#FBFEFC" />
            <path d={d} fill="#004E64" transform={`translate(102 406) scale(${(102 / n).toFixed(4)})`} />
            <text x="230" y="440" className="mono f-leaf" fontSize="40">
              O+
            </text>
            <text x="230" y="470" className="f-bg" fontSize="15">
              Penicillin allergy
            </text>
            <text x="230" y="492" className="f-bg" fontSize="15">
              Takes a blood thinner
            </text>
            <text x="230" y="514" className="f-bg" fontSize="13" fillOpacity=".72">
              Scan for emergency info
            </text>
          </g>
        </g>
      </svg>
    </div>
  );
}

export function DailyScene() {
  return (
    <div className="scn">
      <svg
        className="scene"
        viewBox="0 0 600 700"
        preserveAspectRatio="xMinYMax slice"
        aria-hidden="true"
      >
        <rect width="600" height="700" className="f-leaft" />
        <g className="para" style={CSSVar({ "--dp": "-80px" })}>
          <circle cx="440" cy="190" r="118" className="f-leaf" />
          <circle cx="440" cy="190" r="160" className="st s-sea" strokeWidth={3} />
        </g>
        <path
          d="M0 470 C110 420 210 430 320 470 C420 505 510 470 600 440 V700 H0Z"
          className="f-sea"
          opacity=".35"
        />
        <g className="para" style={CSSVar({ "--dp": "30px" })}>
          <rect x="86" y="430" width="8" height="70" className="f-teal" />
          <circle cx="90" cy="420" r="36" className="f-sea" />
          <rect x="176" y="452" width="7" height="56" className="f-teal" />
          <circle cx="180" cy="444" r="26" className="f-sea" />
        </g>
        <path
          d="M0 560 C120 520 260 540 380 580 C470 610 540 590 600 570 V700 H0Z"
          className="f-sea"
          opacity=".75"
        />
        <path d="M-20 650 C140 610 330 650 620 600" className="st s-bg" strokeWidth={56} />
        <path
          d="M-20 650 C140 610 330 650 620 600"
          className="st s-surf"
          strokeWidth={3}
          strokeDasharray="18 18"
        />
        <g className="runner">
          <g className="bob">
            <path
              d="M200 478 H150 M206 506 H138 M214 534 H160"
              className="st s-teal"
              strokeWidth={5}
              opacity=".35"
            />
            <circle cx="290" cy="452" r="21" className="f-teal" />
            <path d="M281 484 L262 548" className="st s-teal" strokeWidth={27} />
            <path d="M279 496 L306 522 L334 504" className="st s-teal" strokeWidth={18} />
            <path d="M277 498 L250 520 L232 546" className="st s-teal" strokeWidth={18} />
            <path className="legA st s-teal" d="M262 548 L298 580 L288 622 L306 624" strokeWidth={20} />
            <path className="legB st s-teal" d="M262 548 L238 588 L202 596" strokeWidth={20} />
          </g>
        </g>
      </svg>
    </div>
  );
}

/* No looping motion in the emergency illustration: emergency screens stay still. */
export function EmergencyScene() {
  return (
    <div className="scn">
      <svg
        className="scene"
        viewBox="0 0 600 700"
        preserveAspectRatio="xMinYMax slice"
        aria-hidden="true"
      >
        <rect width="600" height="700" className="f-teal" />
        <g className="para" style={CSSVar({ "--dp": "-60px" })}>
          <circle cx="160" cy="250" r="100" className="f-leaf" opacity=".2" />
          <circle cx="160" cy="250" r="62" className="f-leaf" opacity=".38" />
        </g>
        <g className="f-bg" opacity=".07">
          <rect x="40" y="380" width="80" height="320" />
          <rect x="130" y="330" width="70" height="370" />
          <rect x="210" y="400" width="90" height="300" />
          <rect x="310" y="350" width="60" height="350" />
          <rect x="380" y="410" width="100" height="290" />
          <rect x="490" y="360" width="80" height="340" />
        </g>
        <g className="f-leaf" opacity=".35">
          <rect x="146" y="350" width="10" height="14" />
          <rect x="170" y="380" width="10" height="14" />
          <rect x="230" y="420" width="10" height="14" />
          <rect x="326" y="372" width="10" height="14" />
          <rect x="510" y="380" width="10" height="14" />
        </g>
        <path d="M388 312 L320 650 L480 650 Z" className="f-leaf" opacity=".12" />
        <path d="M440 650 V330 C440 312 430 302 410 302" className="st s-bg" strokeWidth={8} opacity=".55" />
        <rect x="378" y="296" width="44" height="12" rx="6" className="f-bg" />
        <rect y="640" width="600" height="60" className="f-bg" opacity=".08" />
        <g transform="rotate(7 150 600)">
          <circle cx="80" cy="598" r="58" className="st s-bg" strokeWidth={8} />
          <g>
            <path
              d="M80 540 V656 M22 598 H138 M39 557 L121 639 M121 557 L39 639"
              className="st s-bg"
              strokeWidth={2}
              opacity=".5"
            />
          </g>
          <circle cx="225" cy="610" r="58" className="st s-bg" strokeWidth={8} />
          <path
            d="M80 598 L136 546 L205 558 L225 610 M136 546 L146 518 M205 558 L216 522 L238 518"
            className="st s-leaf"
            strokeWidth={8}
          />
        </g>
        <circle cx="292" cy="520" r="19" className="f-bg" />
        <path d="M286 548 L276 600" className="st s-bg" strokeWidth={24} />
        <path d="M276 600 L328 614 L374 618" className="st s-bg" strokeWidth={18} />
        <path d="M276 600 L310 574 L334 614" className="st s-bg" strokeWidth={18} />
        <path
          d="M284 558 L308 586 L328 604 M282 562 L316 594 L336 606"
          className="st s-bg"
          strokeWidth={14}
        />
        <rect
          x="320"
          y="596"
          width="36"
          height="18"
          rx="4"
          className="f-leaf"
          transform="rotate(8 338 605)"
        />
      </svg>
    </div>
  );
}
