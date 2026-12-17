"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Clock, House, Settings, Siren, SquarePlus } from "lucide-react";
import { Wordmark } from "@/components/landing/wordmark";
import { cn } from "@/lib/utils";

/*
 * The app shell (UI-BRIEF section 2, approved design 07-dashboard):
 * - top bar on every owner screen: logo tile (32px, phones) and the screen title
 *   on the left; the red Emergency button with the local number as a DM Mono tag
 *   on the right. The red button never asks for a code or a sign-in. Home also
 *   has Settings at its top right.
 * - bottom menu on phones: Home, Record, Daily, Emergency.
 * - left rail on laptops: the wordmark on the dark band, the four plus Timeline,
 *   and Settings at the foot. The Guides link stays hidden until phase F
 *   (PHASE-B-DECISIONS 4). Sign out lives in Settings.
 * - a slim offline band under the top bar when there is no connection.
 */

const NAV = [
  { href: "/app", label: "Home", icon: House, match: (p: string) => p === "/app" },
  { href: "/app/record", label: "Record", icon: SquarePlus, match: (p: string) => p.startsWith("/app/record") },
  { href: "/app/daily", label: "Daily", icon: Activity, match: (p: string) => p.startsWith("/app/daily") },
  { href: "/app/emergency", label: "Emergency", icon: Siren, match: (p: string) => p.startsWith("/app/emergency") },
] as const;

const RAIL_EXTRA = [
  { href: "/app/timeline", label: "Timeline", icon: Clock, match: (p: string) => p.startsWith("/app/timeline") },
] as const;

function titleFor(pathname: string): string {
  if (pathname.startsWith("/app/record")) return "Record";
  if (pathname.startsWith("/app/daily")) return "Daily";
  if (pathname.startsWith("/app/emergency")) return "Emergency";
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

export function OfflineBand({ className }: { className?: string }) {
  const online = useOnline();
  if (online) return null;
  return (
    <div
      role="status"
      className={cn(
        "bg-[var(--primary)] px-4 py-2 text-center text-[length:var(--t-small)] font-bold text-[var(--bg)]",
        className,
      )}
    >
      Offline. First aid, your card and local numbers still work.
    </div>
  );
}

const railLink =
  "relative flex min-h-12 items-center gap-3 rounded-[var(--r-btn)] px-3 font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold text-[var(--on-dark)] transition-colors hover:bg-[color-mix(in_srgb,var(--on-dark)_9%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--highlight)]";
const railActive =
  "bg-[color-mix(in_srgb,var(--on-dark)_13%,transparent)] before:absolute before:top-2.5 before:bottom-2.5 before:-left-3.5 before:w-1 before:rounded-r-[3px] before:bg-[var(--highlight)] before:content-['']";

export function AppShell({
  children,
  title,
  localNumber = "112",
  showSettings = true,
}: {
  children: React.ReactNode;
  title?: string;
  localNumber?: string;
  showSettings?: boolean;
}) {
  const pathname = usePathname() ?? "/app";
  const screenTitle = title ?? titleFor(pathname);
  const settingsActive = pathname.startsWith("/app/settings");

  return (
    <div className="min-h-svh bg-[var(--bg)] text-[var(--primary)]">
      <a className="skip" href="#main">
        Skip to the content
      </a>

      {/* Laptop left rail, on the dark band */}
      <aside
        className="fixed inset-y-0 left-0 z-40 hidden w-[252px] flex-col px-3.5 pt-[22px] pb-[18px] text-[var(--on-dark)] lg:flex"
        style={{ background: "var(--band)" }}
      >
        <Link
          href="/app"
          className="block rounded-[var(--r-btn)] px-2.5 pt-1 pb-[26px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--highlight)]"
          aria-label="Pronoia, Home"
        >
          <Wordmark tone="light" overlap={0.13} className="block w-[150px]" />
        </Link>
        <nav aria-label="Main" className="grid gap-1">
          {[...NAV, ...RAIL_EXTRA].map((item) => {
            const active = item.match(pathname);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(railLink, active && railActive)}
              >
                <Icon aria-hidden="true" className="size-5" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        {showSettings ? (
          <div className="mt-auto grid gap-1 border-t border-[var(--line-dark)] pt-3.5">
            <Link
              href="/app/settings"
              aria-current={settingsActive ? "page" : undefined}
              className={cn(railLink, settingsActive && railActive)}
            >
              <Settings aria-hidden="true" className="size-5" />
              Settings
            </Link>
          </div>
        ) : null}
      </aside>

      <div className="lg:pl-[252px]">
        {/* Top bar */}
        <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--surface)_96%,transparent)]">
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
                /* Titles wrap only between words; below 360 the title is a little
                   smaller so a single word ("Timeline") still fits on its own line. */
                "min-w-0 flex-1 font-[family-name:var(--fh)] text-[length:var(--t-card)] leading-tight font-extrabold max-[359px]:text-[17px]",
                /* On Home at 320 wide there is no room beside Settings and the red
                   button: the title stays for screen readers but is not drawn. */
                showSettings && screenTitle === "Home" && "max-[359px]:[clip-path:inset(50%)]",
              )}
            >
              {screenTitle}
            </h1>
            {showSettings && screenTitle === "Home" ? (
              <Link
                href="/app/settings"
                aria-label="Settings"
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-[var(--r-btn)] hover:bg-[var(--sea-tint)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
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
          <OfflineBand />
        </header>

        <main id="main" className="mx-auto w-full max-w-[1024px] px-4 pt-6 pb-28 lg:px-8 lg:pt-8 lg:pb-16">
          {children}
        </main>
      </div>

      {/* Phone bottom menu */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border)] bg-[var(--surface)] pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="mx-auto grid max-w-[560px] grid-cols-4">
          {NAV.map((item) => {
            const active = item.match(pathname);
            const Icon = item.icon;
            const emergency = item.label === "Emergency";
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className="group flex min-h-16 flex-col items-center justify-center gap-1 px-1 font-[family-name:var(--fh)] text-[13px] leading-none font-extrabold focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--ring)]"
                >
                  <span
                    className={cn(
                      "flex h-8 w-12 items-center justify-center rounded-full transition-colors",
                      active ? "bg-[var(--sea-tint)]" : "group-hover:bg-[var(--muted)]",
                    )}
                  >
                    <Icon
                      aria-hidden="true"
                      className={cn("size-[22px]", emergency && "text-[var(--emergency)]")}
                    />
                  </span>
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
