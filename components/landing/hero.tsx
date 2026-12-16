"use client";

import * as React from "react";
import { CareOrbit } from "./care-orbit";
import { GoogleButton } from "./google-button";
import { PanelLink } from "./panel-link";
import { Wordmark } from "./wordmark";

export function Hero() {
  const [loaded, setLoaded] = React.useState(false);

  React.useEffect(() => {
    const motion = document.documentElement.classList.contains("motion");
    if (!motion) {
      setLoaded(true);
      return;
    }
    const t = window.setTimeout(() => setLoaded(true), 500);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <section className={`hero${loaded ? " loaded" : ""}`} aria-labelledby="promise">
      <h1 className="giant">
        <Wordmark overlap={0.11} delay={350} label="Pronoia" />
      </h1>
      <div className="giant">
        <div className="defn" data-reveal>
          <span className="num">pronoia · pro-NOY-ah</span>
          <span>Greek for foresight: thinking ahead, and making provision before it is needed.</span>
          <span>The opposite of paranoia.</span>
        </div>
      </div>
      <div className="wrap hero-grid" id="main">
        <div className="hero-copy">
          <h2 className="promise" id="promise">
            <span className="ln">
              <span>Health with</span>
            </span>
            <span className="ln">
              <span>foresight.</span>
            </span>
          </h2>
          <p className="lede" data-reveal data-d="1">
            Your medical record, your day and step-by-step emergency help, in one app. Ready before
            you need it, wherever you are.
          </p>
          <div className="dock" data-reveal data-d="2">
            <GoogleButton />
            <a className="dlink" href="#services">
              How it works <span aria-hidden="true">↓</span>
            </a>
          </div>
          <p className="fine" data-reveal data-d="3">
            Your health data never goes to Google. Someone hurt right now?{" "}
            <PanelLink panel="help">Get emergency help</PanelLink>, no account needed.
          </p>
        </div>

        <CareOrbit />
      </div>
    </section>
  );
}
