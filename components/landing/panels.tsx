"use client";

import * as React from "react";
import {
  Dialog,
  DialogClose,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { useLanding, type PanelId } from "./landing-context";
import { GoogleButton } from "./google-button";

const PRIVACY_POINTS = [
  "Google gives Pronoia only your name, email and photo. Your health data never goes to Google.",
  "Your name is stored apart from your health data.",
  "Lab reports are cleaned of personal details on your phone before they are read, and the file is never stored.",
  "Your location is used only with your permission.",
  "Your emergency card shows only the essentials you chose. The full record opens only for a verified responder, for a limited time, and every view is logged.",
  "Your record leaves only when you send it, as a link that expires.",
  "Download everything, or delete your account and all its data, at any time.",
];

const TERMS_POINTS = [
  "Pronoia gives first-aid guidance and estimates, not a diagnosis. It does not replace emergency services.",
  "In an emergency, call your local number. The call-taker's instructions come first.",
  "What a person in danger is told comes from fixed rules, not a model.",
  "Accounts are for adults, checked from your date of birth. Emergency help for someone else works for anyone, with no account.",
  "Your data is yours. You can download it or delete it at any time.",
];

const COOKIE_POINTS = [
  "Pronoia uses only the cookies it needs to keep you signed in and secure.",
  "No advertising and no tracking. That is why there is no cookie banner to click through.",
];

const TITLES: Record<Exclude<PanelId, null>, string> = {
  signin: "Sign in to Pronoia",
  help: "Is someone in danger?",
  menu: "Menu",
  privacy: "Privacy, in plain words",
  terms: "Terms of use, in plain words",
  cookies: "Cookies",
};

function DocList({ points }: { points: string[] }) {
  return (
    <ul>
      {points.map((point) => (
        <li key={point}>{point}</li>
      ))}
    </ul>
  );
}

function SignInBody() {
  const { openPanel } = useLanding();
  return (
    <>
      <GoogleButton wide />
      <p>
        Google gives Pronoia only your name, email and photo. Your health data never goes to Google.
        Accounts are for adults.
      </p>
      <p className="inl">
        <a
          href="#privacy"
          onClick={(e) => {
            e.preventDefault();
            openPanel("privacy");
          }}
        >
          Privacy policy
        </a>{" "}
        ·{" "}
        <a
          href="#terms"
          onClick={(e) => {
            e.preventDefault();
            openPanel("terms");
          }}
        >
          Terms of use
        </a>
      </p>
      <a
        className="btn b-red"
        href="#help"
        onClick={(e) => {
          e.preventDefault();
          openPanel("help");
        }}
      >
        Emergency help without an account
      </a>
      <p className="sample-note">Design preview: the real sign-in is built in the app.</p>
    </>
  );
}

function HelpBody() {
  const { homePack } = useLanding();
  const [note, setNote] = React.useState<string | null>(null);
  const kind = homePack.kind.toLowerCase();
  const defaultNote = `Not in ${homePack.country}? Choose your country under "Anywhere".`;

  return (
    <>
      <p>Call the {kind} number for {homePack.country} now.</p>
      <div className="bignum num">{homePack.number}</div>
      <p>Put the call on speaker. Then Pronoia can guide you, step by step, with no account.</p>
      <button
        className="btn b-red"
        type="button"
        onClick={() =>
          setNote("Design preview: in the app, this opens the first-aid steps, with no account.")
        }
      >
        Start first-aid steps
      </button>
      <p className="sample-note" aria-live="polite">
        {note ?? defaultNote}
      </p>
    </>
  );
}

function MenuBody() {
  const { closePanel, openPanel, reducedMotion } = useLanding();
  const go = (hash: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    closePanel();
    window.setTimeout(() => {
      document
        .querySelector(hash)
        ?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
    }, 0);
  };
  return (
    <>
      <nav className="sheet-nav">
        <a href="#services" onClick={go("#services")}>
          How it works
        </a>
        <a href="#anywhere" onClick={go("#anywhere")}>
          Anywhere
        </a>
        <a href="#promises" onClick={go("#promises")}>
          Privacy
        </a>
      </nav>
      <a
        className="btn b-pri"
        href="#signin"
        onClick={(e) => {
          e.preventDefault();
          openPanel("signin");
        }}
      >
        Sign in
      </a>
    </>
  );
}

export function Panels() {
  const { panel, closePanel } = useLanding();
  const open = panel !== null;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) closePanel();
      }}
    >
      {panel ? (
        <DialogPopup>
          <div className="sheet-box" data-static={panel === "help" ? "" : undefined}>
            <DialogClose className="sheet-x">Close</DialogClose>
            <DialogTitle className={panel === "menu" ? "sr-only" : undefined}>
              {TITLES[panel]}
            </DialogTitle>
            {panel === "signin" ? <SignInBody /> : null}
            {panel === "help" ? <HelpBody /> : null}
            {panel === "menu" ? <MenuBody /> : null}
            {panel === "privacy" ? (
              <div className="doc">
                <DocList points={PRIVACY_POINTS} />
                <p className="sample-note">The full privacy policy is published before Pronoia opens.</p>
              </div>
            ) : null}
            {panel === "terms" ? (
              <div className="doc">
                <DocList points={TERMS_POINTS} />
                <p className="sample-note">The full terms are published before Pronoia opens.</p>
              </div>
            ) : null}
            {panel === "cookies" ? (
              <div className="doc">
                <DocList points={COOKIE_POINTS} />
                <p className="sample-note">
                  The cookie notice is published with the privacy policy.
                </p>
              </div>
            ) : null}
          </div>
        </DialogPopup>
      ) : null}
    </Dialog>
  );
}
