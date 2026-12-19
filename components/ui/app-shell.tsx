"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  Ellipsis,
  House,
  IdCard,
  LogOut,
  Settings,
  Siren,
  Smartphone,
  SquarePlus,
  X,
} from "lucide-react";
import { IdleLock } from "@/components/app/idle-lock";
import { InstallGuideDialog } from "@/components/install/install-guide";
import { Wordmark } from "@/components/landing/wordmark";
import { SignOutButton } from "@/components/public/sign-out-button";
import { buttonVariants } from "@/components/ui/button";
import { PageMotion } from "@/components/ui/page-motion";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { readKeepCardOnPhone } from "@/lib/offline";
import { unreadBadgeLabel } from "@/lib/unread";
import { cn } from "@/lib/utils";
import { skipOverlayHistoryCleanup } from "./use-overlay-back";

/*
 * The app shell (UI-BRIEF section 2, approved design 07-dashboard):
 * - top bar on every owner screen: logo tile (32px, phones) and the screen title
 *   on the left; the red Emergency button with the local number as a DM Mono tag
 *   on the right. The red button never asks for a code or a sign-in. On phones
 *   Settings sits beside it on every screen.
 * - bottom menu on phones: Home, Record, Daily, Emergency and More. More opens
 *   the Menu sheet with Timeline, Guides, My card, Settings and Sign out.
 * - left rail on laptops: the wordmark on the dark band, the four plus Timeline,
 *   Guides, and Settings at the foot. Sign out lives in Settings and the Menu.
 * - a slim offline band under the top bar when there is no connection.
 */

const NAV = [
  { href: "/app", label: "Home", icon: House, match: (p: string) => p === "/app" },
  { href: "/app/record", label: "Record", icon: SquarePlus, match: (p: string) => p.startsWith("/app/record") },
  { href: "/app/daily", label: "Daily", icon: Activity, match: (p: string) => p.startsWith("/app/daily") },
  { href: "/app/emergency", label: "Emergency", icon: Siren, match: (p: string) => p.startsWith("/app/emergency") },
] as const;

const GUIDES_NAV = {
  href: "/app/guides",
  label: "Guides",
  icon: BookOpen,
  match: (p: string) => p.startsWith("/app/guides"),
} as const;

const CARD_NAV = {
  href: "/app/card",
  label: "My card",
  icon: IdCard,
  match: (p: string) => p.startsWith("/app/card"),
} as const;

const RAIL_EXTRA = [
  { href: "/app/timeline", label: "Timeline", icon: Clock, match: (p: string) => p.startsWith("/app/timeline") },
  GUIDES_NAV,
  CARD_NAV,
] as const;

const MORE_ROUTES = ["/app/timeline", "/app/guides", "/app/card", "/app/settings"] as const;

const sheetRow =
  "flex min-h-12 w-full items-center gap-3 rounded-[var(--r-btn)] px-3 py-2.5 font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold text-[var(--primary)] transition-colors hover:bg-[var(--muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]";

const phoneItem =
  "group flex min-h-16 w-full min-w-0 flex-col items-center justify-center gap-1 px-0.5 font-[family-name:var(--fh)] text-[12px] leading-none font-extrabold whitespace-nowrap max-[359px]:text-[11px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--ring)]";

function titleFor(pathname: string): string {
  if (pathname.startsWith("/app/record")) return "Your record";
  if (pathname.startsWith("/app/daily")) return "Daily";
  if (pathname.startsWith("/app/emergency")) return "Emergency";
  if (pathname.startsWith("/app/card")) return "Card";
  if (pathname.startsWith("/app/settings")) return "Settings";
  if (pathname.startsWith("/app/timeline")) return "Timeline";
  if (pathname.startsWith("/app/guides")) return "Guides";
  return "Home";
}

export function useOnline() {
  const [online, setOnline] = React.useState(true);
  React.useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  return online;
}

type AppChromeContextValue = {
  setEmergencyFullscreen: (active: boolean) => void;
};

const AppChromeContext = React.createContext<AppChromeContextValue | null>(null);

export function useAppChrome(): AppChromeContextValue | null {
  return React.useContext(AppChromeContext);
}

export function OfflineBand({
  className,
  force = false,
}: {
  className?: string;
  force?: boolean;
}) {
  const online = useOnline();
  const [keepCard, setKeepCard] = React.useState(false);

  React.useEffect(() => {
    const update = () => setKeepCard(readKeepCardOnPhone());
    update();
    window.addEventListener("storage", update);
    return () => window.removeEventListener("storage", update);
  }, []);

  if (online && !force) return null;
  return (
    <div
      role="status"
      className={cn(
        "bg-[var(--primary)] px-4 py-2 text-center text-[length:var(--t-small)] font-bold text-[var(--bg)]",
        className,
      )}
    >
      {keepCard
        ? "Offline. First aid, your card and local numbers still work."
        : "Offline. First aid and the numbers still work."}
    </div>
  );
}

const RAIL_COLLAPSED_KEY = "pronoia.rail.collapsed";

const railLink =
  "relative flex min-h-12 items-center gap-3 rounded-[var(--r-btn)] px-3 font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold text-[var(--on-dark)] transition-colors hover:bg-[color-mix(in_srgb,var(--on-dark)_9%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--highlight)]";
const railActive =
  "bg-[color-mix(in_srgb,var(--on-dark)_13%,transparent)] before:absolute before:top-2.5 before:bottom-2.5 before:-left-3.5 before:w-1 before:rounded-r-[3px] before:bg-[var(--highlight)] before:content-['']";

function CountBadge({ count, className }: { count: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex min-h-5 min-w-5 items-center justify-center rounded-full bg-[var(--highlight)] px-1.5 text-[11px] leading-none font-extrabold text-[var(--primary)]",
        className,
      )}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

function navAriaLabel(label: string, count: number): string {
  return count > 0 ? `${label}, ${unreadBadgeLabel(count)}` : label;
}

export function AppShell({
  children,
  title,
  localNumber,
  showSettings = true,
  forceOffline = false,
  idleLock,
  unreadTimeline = 0,
  unreadHome = 0,
}: {
  children: React.ReactNode;
  title?: string;
  localNumber: string;
  showSettings?: boolean;
  forceOffline?: boolean;
  idleLock?: { enabled: boolean; minutes: number };
  unreadTimeline?: number;
  unreadHome?: number;
}) {
  const pathname = usePathname() ?? "/app";
  const screenTitle = title ?? titleFor(pathname);
  const settingsActive = pathname.startsWith("/app/settings");
  const hideExempt =
    pathname.startsWith("/app/emergency") || pathname === "/preview-emergency-tmp";
  const [hidden, setHidden] = React.useState(false);
  const [emergencyFullscreen, setEmergencyFullscreen] = React.useState(false);
  const setEmergencyFullscreenChrome = React.useCallback(
    (active: boolean) => setEmergencyFullscreen(active),
    [],
  );
  const chromeContext = React.useMemo(
    () => ({ setEmergencyFullscreen: setEmergencyFullscreenChrome }),
    [setEmergencyFullscreenChrome],
  );
  const [railCollapsed, setRailCollapsed] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [signOutOpen, setSignOutOpen] = React.useState(false);
  const [pendingSignOut, setPendingSignOut] = React.useState(false);
  const [installOpen, setInstallOpen] = React.useState(false);
  const [pendingInstall, setPendingInstall] = React.useState(false);
  const moreActive =
    menuOpen || MORE_ROUTES.some((route) => pathname.startsWith(route));

  React.useEffect(() => {
    try {
      setRailCollapsed(window.localStorage.getItem(RAIL_COLLAPSED_KEY) === "true");
    } catch {
      setRailCollapsed(false);
    }
  }, []);

  const toggleRail = () => {
    setRailCollapsed((previous) => {
      const next = !previous;
      try {
        window.localStorage.setItem(RAIL_COLLAPSED_KEY, next ? "true" : "false");
      } catch {
        // Storage may be blocked; the rail still toggles for this visit.
      }
      return next;
    });
  };

  const chooseSignOut = () => {
    setPendingSignOut(true);
    setMenuOpen(false);
  };

  const chooseInstall = () => {
    setPendingInstall(true);
    setMenuOpen(false);
  };

  const closeMenuForLink = () => {
    skipOverlayHistoryCleanup();
    setMenuOpen(false);
  };

  const badgeFor = (href: string): number => {
    if (href === "/app/timeline") return unreadTimeline;
    if (href === "/app") return unreadHome;
    return 0;
  };

  React.useEffect(() => {
    if (!pathname.startsWith("/app/emergency") && pathname !== "/preview-emergency-tmp") {
      setEmergencyFullscreen(false);
    }
  }, [pathname]);

  React.useEffect(() => {
    if (hideExempt) {
      setHidden(false);
      return;
    }
    const hide = () => setHidden(true);
    const onVisibility = () => {
      if (document.visibilityState === "hidden") hide();
    };
    window.addEventListener("blur", hide);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("blur", hide);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [hideExempt]);

  React.useEffect(() => {
    if (!hidden) return;
    const reveal = () => setHidden(false);
    const onKey = (event: KeyboardEvent) => {
      if (event.key) reveal();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hidden]);

  return (
    <AppChromeContext.Provider value={chromeContext}>
      <div className="app-shell min-h-svh bg-[var(--bg)] text-[var(--primary)]">
        {emergencyFullscreen ? null : (
          <a className="skip" href="#main">
            Skip to the content
          </a>
        )}

        {/* Laptop left rail, on the dark band */}
        {emergencyFullscreen ? null : (
          <aside
            className={cn(
              "fixed inset-y-0 left-0 z-40 hidden flex-col pt-[22px] pb-[18px] text-[var(--on-dark)] transition-[width] duration-200 ease-[var(--ease)] motion-reduce:transition-none lg:flex",
              railCollapsed ? "w-[76px] px-2.5" : "w-[252px] px-3.5",
            )}
            style={{ background: "var(--band)" }}
          >
        <div
          className={cn(
            "flex gap-2",
            railCollapsed ? "flex-col items-center pb-3" : "items-center justify-between pb-[18px]",
          )}
        >
          <Link
            href="/app"
            className={cn(
              "flex min-h-11 items-center justify-center rounded-[var(--r-btn)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--highlight)]",
              railCollapsed ? "size-11" : "px-2.5 pt-1",
            )}
            aria-label="Pronoia, Home"
          >
            {railCollapsed ? (
              <svg viewBox="0 0 1024 1024" aria-hidden="true" className="size-8">
                <use href="#logo" />
              </svg>
            ) : (
              <Wordmark tone="light" overlap={0.13} className="block w-[150px]" />
            )}
          </Link>
          <button
            type="button"
            onClick={toggleRail}
            aria-expanded={!railCollapsed}
            aria-label={railCollapsed ? "Expand the menu on this device" : "Collapse the menu on this device"}
            title={railCollapsed ? "Expand the menu on this device" : "Collapse the menu on this device"}
            className="flex size-11 shrink-0 items-center justify-center rounded-[var(--r-btn)] text-[var(--on-dark)] transition-colors hover:bg-[color-mix(in_srgb,var(--on-dark)_9%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--highlight)]"
          >
            {railCollapsed ? (
              <ChevronRight aria-hidden="true" className="size-5" />
            ) : (
              <ChevronLeft aria-hidden="true" className="size-5" />
            )}
          </button>
        </div>
        <nav aria-label="Main" className="grid gap-1">
          {[...NAV, ...RAIL_EXTRA].map((item) => {
            const active = item.match(pathname);
            const Icon = item.icon;
            const badge = badgeFor(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                aria-label={badge > 0 ? navAriaLabel(item.label, badge) : railCollapsed ? item.label : undefined}
                title={
                  railCollapsed
                    ? badge > 0
                      ? `${item.label} (${unreadBadgeLabel(badge)})`
                      : item.label
                    : undefined
                }
                className={cn(
                  railLink,
                  active && railActive,
                  railCollapsed && "justify-center px-0 before:-left-2.5",
                )}
              >
                <Icon aria-hidden="true" className="size-5" />
                {railCollapsed ? null : <span className="min-w-0 flex-1">{item.label}</span>}
                {badge > 0 ? (
                  <CountBadge
                    count={badge}
                    className={cn("absolute", railCollapsed ? "top-0.5 right-0.5" : "top-1 right-2")}
                  />
                ) : null}
              </Link>
            );
          })}
        </nav>
        {showSettings ? (
          <div className="mt-auto grid gap-1 border-t border-[var(--line-dark)] pt-3.5">
            <Link
              href="/app/settings"
              aria-current={settingsActive ? "page" : undefined}
              aria-label={railCollapsed ? "Settings" : undefined}
              title={railCollapsed ? "Settings" : undefined}
              className={cn(
                railLink,
                settingsActive && railActive,
                railCollapsed && "justify-center px-0 before:-left-2.5",
              )}
            >
              <Settings aria-hidden="true" className="size-5" />
              {railCollapsed ? null : <span className="min-w-0 flex-1">Settings</span>}
            </Link>
          </div>
        ) : null}
          </aside>
        )}

        <div
          className={cn(
            "transition-[padding-left] duration-200 ease-[var(--ease)] motion-reduce:transition-none",
            !emergencyFullscreen && (railCollapsed ? "lg:pl-[76px]" : "lg:pl-[252px]"),
          )}
        >
          {/* Top bar */}
          {emergencyFullscreen ? null : (
            <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--surface)_96%,transparent)] pt-[env(safe-area-inset-top)]">
              <div className="flex min-h-16 w-full items-center gap-3 px-4 py-2.5 lg:px-8">
            <Link
              href="/app"
              aria-label="Pronoia, Home"
              className="flex size-11 shrink-0 items-center justify-center lg:hidden"
            >
              <svg viewBox="0 0 1024 1024" aria-hidden="true" className="size-8">
                <use href="#logo" />
              </svg>
            </Link>
            <h1
              className={cn(
                /* Titles wrap only between words; below 360 the title clips to
                   keep the Settings gear and the red button whole. */
                "min-w-0 flex-1 font-[family-name:var(--fh)] text-[length:var(--t-card)] leading-tight font-extrabold max-[639px]:truncate max-[359px]:text-[15px]",
              )}
            >
              {screenTitle}
            </h1>
            {showSettings ? (
              <Link
                href="/app/settings"
                aria-label="Settings"
                className={cn(
                  "inline-flex size-11 shrink-0 items-center justify-center rounded-[var(--r-btn)] hover:bg-[var(--sea-tint)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
                  screenTitle !== "Home" && "lg:hidden",
                )}
              >
                <Settings aria-hidden="true" className="size-6" />
              </Link>
            ) : null}
            <Link
              href="/app/emergency"
              aria-label={`Emergency, local number ${localNumber}`}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-[var(--r-btn)] bg-[var(--emergency)] pr-1.5 pl-3.5 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold whitespace-nowrap text-[var(--emergency-foreground)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
            >
              Emergency
              <span className="num rounded-[6px] bg-[var(--emergency-pressed)] px-1.5 py-1 text-[13px] leading-none font-medium">
                {localNumber}
              </span>
            </Link>
          </div>
          <OfflineBand force={forceOffline} />
            </header>
          )}

          <main
            id="main"
            className={
              emergencyFullscreen
                ? "min-h-svh"
                : "mx-auto w-full max-w-[1024px] px-4 pt-6 pb-28 lg:px-8 lg:pt-8 lg:pb-16"
            }
          >
            <PageMotion>{children}</PageMotion>
          </main>
        </div>

        {/* Phone bottom menu */}
        {emergencyFullscreen ? null : (
          <nav
            aria-label="Main"
            className="fixed inset-x-0 bottom-[var(--keyboard-inset)] z-30 border-t border-[var(--border)] bg-[var(--surface)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] lg:hidden"
          >
        <ul className="mx-auto grid max-w-[560px] grid-cols-5">
          {NAV.map((item) => {
            const active = item.match(pathname);
            const Icon = item.icon;
            const emergency = item.label === "Emergency";
            const badge = badgeFor(item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  aria-label={badge > 0 ? navAriaLabel(item.label, badge) : undefined}
                  className={phoneItem}
                >
                  <span
                    className={cn(
                      "relative flex h-8 w-12 items-center justify-center rounded-full transition-colors",
                      active ? "bg-[var(--sea-tint)]" : "group-hover:bg-[var(--muted)]",
                    )}
                  >
                    <Icon
                      aria-hidden="true"
                      className={cn("size-[22px]", emergency && "text-[var(--emergency)]")}
                    />
                    {badge > 0 ? (
                      <CountBadge count={badge} className="absolute -top-1 -right-2" />
                    ) : null}
                  </span>
                  {item.label}
                </Link>
              </li>
            );
          })}
          <li>
            <Sheet
              open={menuOpen}
              onOpenChange={(open) => {
                setMenuOpen(open);
                if (open) {
                  setPendingSignOut(false);
                  setPendingInstall(false);
                }
              }}
              onOpenChangeComplete={(open) => {
                if (open) return;
                if (pendingSignOut) {
                  setPendingSignOut(false);
                  setSignOutOpen(true);
                } else if (pendingInstall) {
                  setPendingInstall(false);
                  setInstallOpen(true);
                }
              }}
            >
              <SheetTrigger
                render={
                  <button type="button" aria-label="More" className={phoneItem}>
                    <span
                      className={cn(
                        "relative flex h-8 w-12 items-center justify-center rounded-full transition-colors",
                        moreActive ? "bg-[var(--sea-tint)]" : "group-hover:bg-[var(--muted)]",
                      )}
                    >
                      <Ellipsis aria-hidden="true" className="size-[22px]" />
                    </span>
                    More
                  </button>
                }
              />
              <SheetContent
                side="bottom"
                showCloseButton={false}
                className="max-h-[85svh] gap-0 rounded-t-[var(--r-card)] border-t border-[var(--border)] bg-[var(--surface)] p-0 text-[var(--primary)] shadow-none"
              >
                <SheetHeader className="flex-row items-center justify-between gap-3 border-b border-[var(--border)] px-4 pt-4 pb-3">
                  <div>
                    <SheetTitle className="font-[family-name:var(--fh)] text-[length:var(--t-section)] leading-tight font-extrabold text-[var(--primary)]">
                      Menu
                    </SheetTitle>
                    <SheetDescription className="sr-only">
                      Pages and sign out.
                    </SheetDescription>
                  </div>
                  <SheetClose
                    aria-label="Close menu"
                    className="inline-flex size-11 shrink-0 items-center justify-center rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--surface)] text-[var(--primary)] hover:bg-[var(--muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
                  >
                    <X aria-hidden="true" className="size-5" />
                  </SheetClose>
                </SheetHeader>
                <div className="grid gap-1 overflow-y-auto px-3 py-3 pb-[calc(12px+env(safe-area-inset-bottom))]">
                  <Link
                    href="/app/timeline"
                    onClick={closeMenuForLink}
                    aria-label={unreadTimeline > 0 ? navAriaLabel("Timeline", unreadTimeline) : undefined}
                    className={sheetRow}
                  >
                    <Clock aria-hidden="true" className="size-5 shrink-0" />
                    <span className="min-w-0 flex-1">Timeline</span>
                    {unreadTimeline > 0 ? <CountBadge count={unreadTimeline} /> : null}
                    <ChevronRight
                      aria-hidden="true"
                      className="size-5 shrink-0 text-[var(--muted-foreground)]"
                    />
                  </Link>
                  <Link href="/app/guides" onClick={closeMenuForLink} className={sheetRow}>
                    <BookOpen aria-hidden="true" className="size-5 shrink-0" />
                    <span className="min-w-0 flex-1">Guides</span>
                    <ChevronRight
                      aria-hidden="true"
                      className="size-5 shrink-0 text-[var(--muted-foreground)]"
                    />
                  </Link>
                  <Link href="/app/card" onClick={closeMenuForLink} className={sheetRow}>
                    <IdCard aria-hidden="true" className="size-5 shrink-0" />
                    <span className="min-w-0 flex-1">My card</span>
                    <ChevronRight
                      aria-hidden="true"
                      className="size-5 shrink-0 text-[var(--muted-foreground)]"
                    />
                  </Link>
                  <Link href="/app/settings" onClick={closeMenuForLink} className={sheetRow}>
                    <Settings aria-hidden="true" className="size-5 shrink-0" />
                    <span className="min-w-0 flex-1">Settings</span>
                    <ChevronRight
                      aria-hidden="true"
                      className="size-5 shrink-0 text-[var(--muted-foreground)]"
                    />
                  </Link>
                  <button type="button" onClick={chooseInstall} className={sheetRow}>
                    <Smartphone aria-hidden="true" className="size-5 shrink-0" />
                    <span className="min-w-0 flex-1">Install the app</span>
                    <ChevronRight
                      aria-hidden="true"
                      className="size-5 shrink-0 text-[var(--muted-foreground)]"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={chooseSignOut}
                    className={cn(sheetRow, "text-left text-[var(--emergency-pressed)]")}
                  >
                    <LogOut aria-hidden="true" className="size-5 shrink-0" />
                    <span className="min-w-0 flex-1">Sign out</span>
                    <ChevronRight aria-hidden="true" className="size-5 shrink-0" />
                  </button>
                </div>
              </SheetContent>
            </Sheet>
          </li>
        </ul>
          </nav>
        )}

        {emergencyFullscreen ? null : (
          <>
            <InstallGuideDialog open={installOpen} onOpenChange={setInstallOpen} />

            <Dialog open={signOutOpen} onOpenChange={setSignOutOpen}>
              <DialogPopup>
                <div className="sheet-box">
                  <DialogTitle className="text-[length:var(--t-section)]">Sign out?</DialogTitle>
                  <DialogDescription>
                    This clears your private data on this device and signs you out. You will need
                    to sign in again.
                  </DialogDescription>
                  <div className="mt-4 grid gap-2 min-[420px]:grid-cols-2">
                    <SignOutButton
                      fullWidth
                      className="border border-[var(--border)] bg-[var(--surface)]"
                    />
                    <DialogClose className={cn(buttonVariants({ variant: "outline" }), "w-full")}>
                      Cancel
                    </DialogClose>
                  </div>
                </div>
              </DialogPopup>
            </Dialog>
          </>
        )}

      {hidden && !hideExempt ? (
        <button
          type="button"
          onClick={() => setHidden(false)}
          aria-label="Pronoia is hidden. Tap to show."
          className={cn(
            "fixed inset-x-0 top-16 bottom-0 z-[95] flex flex-col items-center justify-center gap-2 bg-[var(--bg)] px-4 text-center text-[var(--primary)] transition-[left] duration-200 ease-[var(--ease)] motion-reduce:transition-none",
            railCollapsed ? "lg:left-[76px]" : "lg:left-[252px]",
          )}
        >
          <span className="font-[family-name:var(--fh)] text-[length:var(--t-section)] font-extrabold">
            Pronoia is hidden.
          </span>
          <span className="text-[length:var(--base)] font-bold">Tap to show.</span>
        </button>
      ) : null}

        {emergencyFullscreen ? null : (
          <IdleLock
            enabled={idleLock?.enabled ?? false}
            minutes={idleLock?.minutes ?? 5}
            localNumber={localNumber}
          />
        )}
      </div>
    </AppChromeContext.Provider>
  );
}
