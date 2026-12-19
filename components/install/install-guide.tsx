"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Share, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export type InstallDevice = "iphone" | "android" | "desktop";
export type InstallOutcome = "accepted" | "dismissed" | "unavailable";

export const INSTALL_NOT_NOW_KEY = "pronoia.a2hs.not-now";
export const INSTALL_ADDED_KEY = "pronoia.a2hs.already-added";
export const INSTALL_GUIDE_HREF = "/app/guides/add-pronoia-to-your-home-screen";
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let appInstalled = false;
const installListeners = new Set<() => void>();

function notifyInstallListeners() {
  for (const listener of installListeners) listener();
}

function isStandalone() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    notifyInstallListeners();
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    appInstalled = true;
    notifyInstallListeners();
  });
}

export function useInstallPrompt() {
  const [device, setDevice] = React.useState<InstallDevice>("desktop");
  const [ready, setReady] = React.useState(false);
  const [installed, setInstalled] = React.useState(false);
  const [canInstall, setCanInstall] = React.useState(false);
  const [installing, setInstalling] = React.useState(false);

  React.useEffect(() => {
    const ua = navigator.userAgent;
    const ios =
      /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const android = !ios && /Android/i.test(ua);
    setDevice(ios ? "iphone" : android ? "android" : "desktop");

    const sync = () => {
      setInstalled(appInstalled || isStandalone());
      setCanInstall(Boolean(deferredPrompt));
    };
    sync();
    installListeners.add(sync);
    setReady(true);
    return () => {
      installListeners.delete(sync);
    };
  }, []);

  const install = React.useCallback(async (): Promise<InstallOutcome> => {
    const prompt = deferredPrompt;
    if (!prompt) return "unavailable";
    setInstalling(true);
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      deferredPrompt = null;
      if (choice.outcome === "accepted") appInstalled = true;
      notifyInstallListeners();
      return choice.outcome;
    } catch {
      deferredPrompt = null;
      notifyInstallListeners();
      return "unavailable";
    } finally {
      setInstalling(false);
    }
  }, []);

  return { device, ready, installed, canInstall, installing, install };
}

export function ShareIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 220 96"
      aria-hidden="true"
      focusable="false"
      className={cn("h-auto w-full max-w-[220px]", className)}
    >
      <rect
        x="1"
        y="1"
        width="218"
        height="94"
        rx="10"
        fill="var(--surface)"
        stroke="var(--border)"
        strokeWidth="2"
      />
      <rect x="12" y="14" width="196" height="26" rx="6" fill="var(--sea-tint)" />
      <circle cx="26" cy="27" r="3" fill="var(--primary)" />
      <rect x="38" y="24" width="62" height="6" rx="3" fill="var(--border)" />
      <rect x="14" y="54" width="192" height="28" rx="8" fill="var(--sea-tint)" />
      <rect x="168" y="54" width="36" height="28" rx="7" fill="var(--surface)" stroke="var(--primary)" strokeWidth="2" />
      <path
        d="M186 74V62M181 67l5-5 5 5"
        fill="none"
        stroke="var(--primary)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="28" y="65" width="42" height="5" rx="2.5" fill="var(--primary)" opacity="0.45" />
      <rect x="78" y="65" width="28" height="5" rx="2.5" fill="var(--primary)" opacity="0.2" />
    </svg>
  );
}

export function InstallGuideContent({
  device,
  canInstall = false,
  installing = false,
  installed = false,
  onInstall,
  className,
}: {
  device: InstallDevice;
  canInstall?: boolean;
  installing?: boolean;
  installed?: boolean;
  onInstall?: () => unknown;
  className?: string;
}) {
  if (installed) {
    return (
      <p className={cn("text-[length:var(--t-small)] text-[var(--muted-foreground)]", className)}>
        Pronoia is on your home screen.
      </p>
    );
  }

  if (device === "desktop") {
    return (
      <p className={cn("text-[length:var(--t-small)] text-[var(--muted-foreground)]", className)}>
        Open Pronoia in your phone&apos;s browser to add it.
      </p>
    );
  }

  if (device === "iphone") {
    return (
      <div className={cn("grid gap-3", className)}>
        <ShareIllustration />
        <ol className="grid gap-2">
          <li className="flex items-center gap-2.5">
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--surface)] text-[var(--primary)]">
              <Share aria-hidden="true" className="size-4" />
            </span>
            <span>
              Tap <b>Share</b> in Safari.
            </span>
          </li>
          <li className="flex items-center gap-2.5">
            <span className="num inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--leaf-tint)] text-[length:var(--t-small)] font-medium text-[var(--primary)]">
              2
            </span>
            <span>
              Tap <b>Add to Home Screen</b>.
            </span>
          </li>
        </ol>
      </div>
    );
  }

  if (canInstall) {
    return (
      <div className={cn("grid gap-2", className)}>
        <Button
          type="button"
          onClick={() => void onInstall?.()}
          disabled={installing}
          className="w-full"
        >
          {installing ? "Opening..." : "Add to Home screen"}
        </Button>
      </div>
    );
  }

  return (
    <div className={cn("grid gap-3", className)}>
      <ol className="grid list-decimal gap-2 pl-5">
        <li className="pl-1">Tap the browser menu.</li>
        <li className="pl-1">
          Tap <b>Add to Home screen</b> or <b>Install app</b>.
        </li>
      </ol>
    </div>
  );
}

export function InstallPromptCard({
  previewMode,
}: {
  previewMode?: "android-prompt" | "iphone";
} = {}) {
  const flow = useInstallPrompt();
  const pathname = usePathname() ?? "/app";
  const titleId = React.useId();
  const [storageReady, setStorageReady] = React.useState(false);
  const [dismissed, setDismissed] = React.useState(false);
  const [previewDeclined, setPreviewDeclined] = React.useState(false);

  React.useEffect(() => {
    if (previewMode) {
      setDismissed(false);
      setStorageReady(true);
      return;
    }
    try {
      if (window.localStorage.getItem(INSTALL_ADDED_KEY) === "1") {
        setDismissed(true);
      } else {
        const raw = window.localStorage.getItem(INSTALL_NOT_NOW_KEY);
        const stamp = raw ? Number(raw) : 0;
        if (Number.isFinite(stamp) && stamp > 0 && Date.now() - stamp < THIRTY_DAYS_MS) {
          setDismissed(true);
        } else {
          if (raw) window.localStorage.removeItem(INSTALL_NOT_NOW_KEY);
          setDismissed(false);
        }
      }
    } catch {
      setDismissed(false);
    }
    setStorageReady(true);
  }, [previewMode]);

  if (!storageReady || !flow.ready || dismissed) return null;

  if (previewMode) {
    // Preview states skip the real device and preview-path checks.
  } else {
    if (pathname.startsWith("/preview-") || pathname.startsWith("/app/emergency")) return null;
    if (flow.device === "desktop" || flow.installed) return null;
  }

  const device: InstallDevice = previewMode
    ? previewMode === "iphone"
      ? "iphone"
      : "android"
    : flow.device;
  const canInstall = previewMode === "android-prompt" ? !previewDeclined : flow.canInstall;
  const installing = previewMode ? false : flow.installing;
  const installed = previewMode ? false : flow.installed;
  const onInstall =
    previewMode === "android-prompt"
      ? () => setPreviewDeclined(true)
      : flow.install;

  const hide = () => setDismissed(true);
  const notNow = () => {
    try {
      window.localStorage.setItem(INSTALL_NOT_NOW_KEY, String(Date.now()));
    } catch {
      // Storage blocked: hide for this visit.
    }
    hide();
  };
  const alreadyAdded = () => {
    try {
      window.localStorage.setItem(INSTALL_ADDED_KEY, "1");
    } catch {
      // Storage blocked: hide for this visit.
    }
    hide();
  };

  return (
    <section
      aria-labelledby={titleId}
      className="mb-4 rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 lg:mb-5 lg:hidden"
    >
      <div className="flex items-start gap-3">
        <svg viewBox="0 0 1024 1024" aria-hidden="true" className="size-10 shrink-0">
          <use href="#logo" />
        </svg>
        <div className="min-w-0 flex-1">
          <h2
            id={titleId}
            className="font-[family-name:var(--fh)] text-[length:var(--t-card)] leading-[1.2] font-extrabold"
          >
            Keep Pronoia one tap away
          </h2>
          <p className="mt-1 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
            Add it to your home screen so it opens like an app, even offline.
          </p>
        </div>
      </div>

      <div className="mt-3">
        <InstallGuideContent
          device={device}
          canInstall={canInstall}
          installing={installing}
          installed={installed}
          onInstall={onInstall}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1">
        <Link
          href={INSTALL_GUIDE_HREF}
          className="inline-flex min-h-11 items-center rounded-[var(--r-btn)] font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline decoration-2 underline-offset-4 hover:decoration-[var(--health)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
        >
          Show me how
        </Link>
        <button
          type="button"
          onClick={notNow}
          className="inline-flex min-h-11 items-center rounded-[var(--r-btn)] px-1 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline decoration-2 underline-offset-4 hover:decoration-[var(--health)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
        >
          Not now
        </button>
        <button
          type="button"
          onClick={alreadyAdded}
          className="inline-flex min-h-11 items-center rounded-[var(--r-btn)] px-1 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--muted-foreground)] underline decoration-2 underline-offset-4 hover:decoration-[var(--health)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
        >
          Already added
        </button>
      </div>
    </section>
  );
}

export function InstallGuideDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const flow = useInstallPrompt();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup>
        <div className="sheet-box">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <DialogTitle className="text-[length:var(--t-section)]">Install the app</DialogTitle>
              <DialogDescription className="mt-1 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                Add Pronoia to your home screen so it opens like an app, even offline.
              </DialogDescription>
            </div>
            <DialogClose
              aria-label="Close"
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--surface)] text-[var(--primary)] hover:bg-[var(--muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
            >
              <X aria-hidden="true" className="size-5" />
            </DialogClose>
          </div>

          {flow.ready ? (
            <InstallGuideContent
              device={flow.device}
              canInstall={flow.canInstall}
              installing={flow.installing}
              installed={flow.installed}
              onInstall={flow.install}
            />
          ) : null}

          <Link
            href={INSTALL_GUIDE_HREF}
            className="inline-flex min-h-11 items-center justify-self-start rounded-[var(--r-btn)] font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline decoration-2 underline-offset-4 hover:decoration-[var(--health)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
          >
            Show me how
          </Link>
        </div>
      </DialogPopup>
    </Dialog>
  );
}
