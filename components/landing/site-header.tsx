"use client";

import * as React from "react";
import { useLanding } from "./landing-context";
import { Wordmark } from "./wordmark";

const SECTIONS = [
  { id: "services", label: "How it works" },
  { id: "anywhere", label: "Anywhere" },
  { id: "promises", label: "Privacy" },
] as const;

export function SiteHeader({ signedIn = false }: { signedIn?: boolean }) {
  const { openPanel } = useLanding();
  const [solid, setSolid] = React.useState(false);
  const [active, setActive] = React.useState<string | null>(null);

  React.useEffect(() => {
    let ticking = false;
    const update = () => {
      setSolid(window.scrollY > 40);
      const line = window.innerHeight * 0.38;
      let current: string | null = null;
      for (const section of SECTIONS) {
        const el = document.getElementById(section.id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= line) current = section.id;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        update();
        ticking = false;
      });
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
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
        {SECTIONS.map((section) => (
          <a
            key={section.id}
            href={`#${section.id}`}
            aria-current={active === section.id ? "location" : undefined}
          >
            {section.label}
          </a>
        ))}
      </nav>
      <div className="acts">
        <a href={signedIn ? "/app" : "/signin"} className="btn sm b-pri hide-s">
          {signedIn ? "Open Pronoia" : "Sign in"}
        </a>
        <a href="/help" className="btn sm b-red">Emergency help</a>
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
