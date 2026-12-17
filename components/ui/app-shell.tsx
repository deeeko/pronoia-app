"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, House, IdCard, Settings, Siren } from "lucide-react";
import { Wordmark } from "@/components/landing/wordmark";
import { SignOutButton } from "@/components/public/sign-out-button";
import { cn } from "@/lib/utils";

/*
 * The app shell (UI-BRIEF section 2):
 * - top bar on every owner screen: logo tile (32px) and the screen title on the
 *   left; the red Emergency button and the local emergency number in small DM
 *   Mono on the right. The red button never asks for a code or a sign-in.
 * - bottom menu on phones: Home, Record, Daily, Emergency. Settings is reached
 *   from Home's top right.
 * - left rail with the wordmark on laptops.
 * - a slim offline band under the top bar when there is no connection.
 */

const NAV = [
  { href: "/app", label: "Home", icon: House, match: (p: string) => p === "/app" },
  { href: "/app/record", label: "Record", icon: IdCard, match: (p: string) => p.startsWith("/app/record") },
  { href: "/app/daily", label: "Daily", icon: Activity, match: (p: string) => p.startsWith("/app/daily") },
  { href: "/app/emergency", label: "Emergency", icon: Siren, match: (p: string) => p.startsWith("/app/emergency") },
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

  return (
    <div className="min-h-svh bg-[var(--bg)] text-[var(--primary)]">
      {/* Laptop left rail */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[240px] flex-col border-r border-[var(--border)] bg-[var(--surface)] px-5 py-6 lg:flex">
        <Link href="/app" className="flex min-h-11 items-center gap-2.5" aria-label="Pronoia, Home">
          <svg viewBox="0 0 1024 1024" aria-hidden="true" className="size-8 shrink-0">
            <use href="#logo" />
          </svg>
          <Wordmark align overlap={0.13} className="w-[132px]" />
        </Link>
        <nav aria-label="Main" className="mt-8 grid gap-1">
          {NAV.map((item) => {
            const active = item.match(pathname);
            const Icon = item.icon;
            const emergency = item.label === "Emergency";
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-12 items-center gap-3 rounded-[var(--r-btn)] px-3 font-[var(--fh)] text-[length:var(--base)] font-extrabold transition-colors",
                  active && "bg-[var(--sea-tint)]",
                  !active && "hover:bg-[var(--muted)]",
                  emergency && "text-[var(--primary)]",
                )}
              >
                <Icon
                  aria-hidden="true"
                  className={cn("size-5", emergency && "text-[var(--emergency)]")}
                />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto grid gap-3">
          <Link
            href="/app/emergency"
            className="flex min-h-12 items-center justify-center gap-2 rounded-[var(--r-btn)] bg-[var(--emergency)] px-4 font-[var(--fh)] text-[length:var(--base)] font-extrabold text-[var(--emergency-foreground)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
          >
            <Siren aria-hidden="true" className="size-5" />
            Emergency
          </Link>
          <p className="text-center text-[length:var(--t-small)] text-[var(--muted-foreground)]">
            Local number <span className="font-[var(--fm)] font-medium">{localNumber}</span>
          </p>
          <SignOutButton className="w-full justify-start" />
          {showSettings ? (
            <Link
              href="/app/settings"
              className="flex min-h-11 items-center gap-3 rounded-[var(--r-btn)] px-3 font-[var(--fh)] text-[length:var(--t-small)] font-extrabold hover:bg-[var(--muted)]"
            >
              <Settings aria-hidden="true" className="size-5" />
              Settings
            </Link>
          ) : null}
        </div>
      </aside>

      <div className="lg:pl-[240px]">
        {/* Top bar */}
        <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--surface)_94%,transparent)] backdrop-blur-sm">
          <div className="mx-auto flex h-16 w-full max-w-[960px] items-center gap-3 px-4">
            <Link href="/app" aria-label="Pronoia, Home" className="flex min-h-11 min-w-11 items-center justify-center gap-2.5 lg:hidden">
              <svg viewBox="0 0 1024 1024" aria-hidden="true" className="size-8 shrink-0">
                <use href="#logo" />
              </svg>
            </Link>
            <h1 className="min-w-0 flex-1 truncate font-[var(--fh)] text-[length:var(--t-card)] leading-tight font-extrabold">
              {screenTitle}
            </h1>
            {showSettings && pathname === "/app" ? (
              <Link
                href="/app/settings"
                aria-label="Settings"
                className="inline-flex size-11 items-center justify-center rounded-[var(--r-btn)] hover:bg-[var(--muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
              >
                <Settings aria-hidden="true" className="size-5" />
              </Link>
            ) : null}
            <div className="flex flex-col items-end lg:hidden">
              <Link
                href="/app/emergency"
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[var(--r-btn)] bg-[var(--emergency)] px-3.5 font-[var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--emergency-foreground)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
              >
                <Siren aria-hidden="true" className="size-4" />
                Emergency
              </Link>
              <span className="mt-0.5 pr-1 font-[var(--fm)] text-[11px] leading-none font-medium text-[var(--muted-foreground)] [font-feature-settings:'tnum'_1,'zero'_1]">
                {localNumber}
              </span>
            </div>
          </div>
          <OfflineBand />
        </header>

        <main className="mx-auto w-full max-w-[960px] px-4 pt-5 pb-28 lg:px-8 lg:pt-8 lg:pb-16">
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
                  className={cn(
                    "flex min-h-16 flex-col items-center justify-center gap-1 px-1 font-[var(--fh)] text-[length:var(--t-small)] leading-none font-extrabold transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--ring)]",
                    active ? "bg-[var(--sea-tint)]" : "hover:bg-[var(--muted)]",
                    emergency && "text-[var(--primary)]",
                  )}
                >
                  <Icon
                    aria-hidden="true"
                    className={cn("size-6", emergency && "text-[var(--emergency)]")}
                  />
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
