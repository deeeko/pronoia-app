"use client";

import * as React from "react";
import { useLanding } from "./landing-context";
import { PanelLink } from "./panel-link";
import { Wordmark } from "./wordmark";

export function SiteHeader() {
  const { openPanel } = useLanding();
  const [solid, setSolid] = React.useState(false);

  React.useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        setSolid(window.scrollY > 40);
        ticking = false;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={`nav${solid ? " solid" : ""}`} id="nav">
      <a className="brand" href="#top" aria-label="Pronoia, back to the top">
        <svg className="tile" viewBox="0 0 1024 1024" aria-hidden="true">
          <use href="#logo" />
        </svg>
        <Wordmark align overlap={0.13} delay={200} className="brand-wm" />
      </a>
      <nav className="links" aria-label="Sections">
        <a href="#services">How it works</a>
        <a href="#anywhere">Anywhere</a>
        <a href="#promises">Privacy</a>
      </nav>
      <div className="acts">
        <PanelLink panel="signin" className="btn sm b-pri hide-s">
          Sign in
        </PanelLink>
        <PanelLink panel="help" className="btn sm b-red">
          Emergency help
        </PanelLink>
        <button
          className="menu"
          type="button"
          onClick={() => openPanel("menu")}
          aria-label="Open the menu"
        >
          <svg className="ico" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M4 7h16M4 12h16M4 17h16"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.2}
              strokeLinecap="round"
            />
          </svg>
          <span className="mt">Menu</span>
        </button>
      </div>
    </header>
  );
}
