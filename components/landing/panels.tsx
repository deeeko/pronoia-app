"use client";

import * as React from "react";
import { Dialog, DialogClose, DialogPopup, DialogTitle } from "@/components/ui/dialog";
import { useLanding } from "./landing-context";

function MenuBody() {
  const { closePanel, reducedMotion } = useLanding();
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
      <a className="btn b-pri" href="/signin">
        Sign in
      </a>
      <a className="btn b-red" href="/help">
        Emergency help
      </a>
    </>
  );
}

/** The phone menu. Sign in and emergency help are real pages. */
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
      {panel === "menu" ? (
        <DialogPopup>
          <div className="sheet-box">
            <DialogClose className="sheet-x">Close</DialogClose>
            <DialogTitle className="sr-only">Menu</DialogTitle>
            <MenuBody />
          </div>
        </DialogPopup>
      ) : null}
    </Dialog>
  );
}
