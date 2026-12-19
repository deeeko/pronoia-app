"use client";

import * as React from "react";
import Link from "next/link";
import { Ambulance, Flame, MapPin, Phone, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { PermissionAsk } from "@/components/ui/permission-ask";
import {
  DEFAULT_PACK,
  GLOBAL_PACK,
  PACKS,
  countryCodeFromPosition,
  packByCode,
  packFromTimezone,
  type RegionPack,
} from "@/lib/regions";

/*
 * /help: emergency help for someone else, with no account. Not personalised.
 * The local number comes from the phone's location (with permission) or from
 * the country picker. It sits inside the shared public header and footer.
 */
export function HelpFlow() {
  const [pack, setPack] = React.useState<RegionPack>(DEFAULT_PACK);
  const [askLocation, setAskLocation] = React.useState(false);
  const [locating, setLocating] = React.useState(false);
  const [locationNote, setLocationNote] = React.useState<string | null>(null);
  const [detected, setDetected] = React.useState(false);

  // Fallback when location is off: the phone's time zone and language settings.
  React.useEffect(() => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      setPack(packFromTimezone(tz, navigator.language));
    } catch {
      /* keep the default pack */
    }
  }, []);

  const useLocation = () => {
    setLocating(true);
    setLocationNote(null);
    if (!("geolocation" in navigator)) {
      setLocating(false);
      setAskLocation(false);
      setLocationNote("This device cannot share a location. Choose your country below.");
      return;
    }
    const refusedNote =
      "Location is off or refused, so choose your country below. Everything still works.";
    try {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          let code: string | null = null;
          try {
            code = await countryCodeFromPosition(pos.coords.latitude, pos.coords.longitude);
          } catch {
            code = null;
          }
          if (code) {
            setPack(packByCode(code));
            setDetected(true);
            setLocationNote(
              code === "ZZ"
                ? `You are outside the countries with a full pack, so ${GLOBAL_PACK.numbers.main} is shown.`
                : "Country set from your location. You can change it below.",
            );
          } else {
            setLocationNote("Pronoia could not tell the country from your location. Choose it below.");
          }
          setLocating(false);
          setAskLocation(false);
        },
        () => {
          setLocating(false);
          setAskLocation(false);
          setLocationNote(refusedNote);
        },
        { timeout: 10000, maximumAge: 600000 },
      );
    } catch {
      setLocating(false);
      setAskLocation(false);
      setLocationNote(refusedNote);
    }
  };

  const options = [...PACKS, GLOBAL_PACK];

  return (
    <div className="mx-auto grid w-full max-w-[640px] gap-6 lg:max-w-none lg:grid-cols-2 lg:items-start lg:gap-8">
      <div className="rounded-[var(--r-card)] bg-[var(--emergency)] px-4 py-4 text-[var(--emergency-foreground)] sm:px-5 lg:col-span-2">
        <h1 className="text-[length:var(--t-section)]">Emergency help</h1>
        <p className="text-[length:var(--t-small)]">Someone else is hurt. No account needed.</p>
      </div>

      <section aria-labelledby="callH" className="grid gap-3">
        <h2 id="callH" className="text-[length:var(--t-card)]">
          Call for help now
        </h2>
        <p className="text-[var(--muted-foreground)]">
          {pack.country === GLOBAL_PACK.country
            ? "Emergency number for where you are"
            : `Emergency number in ${pack.country}`}
        </p>
        <p className="font-[family-name:var(--fm)] text-[length:var(--t-display)] leading-none font-medium [font-feature-settings:'tnum'_1] tabular-nums">
          {pack.numbers.main}
        </p>
        <a
          className="flex min-h-16 w-full items-center justify-center gap-2.5 rounded-[var(--r-btn)] bg-[var(--emergency)] px-6 font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold text-[var(--emergency-foreground)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
          href={`tel:${pack.numbers.main}`}
        >
          <Phone aria-hidden="true" className="size-6" />
          Call {pack.numbers.main}
        </a>
        <p className="font-bold">Put the call on speaker.</p>
        <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
          The call-taker&apos;s instructions come first.
        </p>
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {(
            [
              ["Ambulance", pack.numbers.ambulance, Ambulance],
              ["Police", pack.numbers.police, Shield],
              ["Fire", pack.numbers.fire, Flame],
            ] as const
          ).map(([label, number, Icon]) => (
            <a
              key={label}
              href={`tel:${number}`}
              className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-[var(--r-btn)] bg-[var(--sea-tint)] px-2 py-3 text-center font-[family-name:var(--fh)] text-[length:var(--t-small)] leading-tight font-extrabold text-[var(--primary)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
            >
              <Icon aria-hidden="true" className="size-5" />
              {label}
              <span className="font-[family-name:var(--fm)] text-[length:var(--base)] font-medium">{number}</span>
            </a>
          ))}
        </div>
      </section>

      <div className="grid gap-6">
      <section
        aria-labelledby="whereH"
        className="grid gap-3 rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
      >
        <h2 id="whereH" className="text-[length:var(--t-card)]">
          Where are you?
        </h2>
        <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
          Your location is used only to pick the right emergency number. It is not stored.
        </p>
        {askLocation ? (
          <PermissionAsk
            title="Use your location for the local number?"
            why="Pronoia asks the browser once, picks the emergency number for your country, and forgets the position."
            allowLabel={locating ? "Finding you…" : "Use my location"}
            onAllow={useLocation}
            onDecline={() => {
              setAskLocation(false);
              setLocationNote("No problem. Choose your country below.");
            }}
          />
        ) : (
          <Button variant="outline" onClick={() => setAskLocation(true)} disabled={locating}>
            <MapPin aria-hidden="true" />
            Use my location
          </Button>
        )}
        {locationNote ? <Notice>{locationNote}</Notice> : null}
        <label className="grid gap-1.5">
          <span className="font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold">
            Country{detected ? " (set from your location)" : ""}
          </span>
          <select
            className="h-12 w-full rounded-[var(--r-btn)] border-[1.5px] border-[var(--input)] bg-[var(--surface)] px-3 text-[length:var(--base)] text-[var(--primary)] focus-visible:border-2 focus-visible:border-[var(--text)] focus-visible:outline-none"
            value={pack.code}
            onChange={(e) => {
              setPack(packByCode(e.target.value));
              setDetected(false);
            }}
          >
            {options.map((p) => (
              <option key={p.code} value={p.code}>
                {p.country}
              </option>
            ))}
          </select>
          <span className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
            {detected
              ? "Change it if it is wrong."
              : "Picked from your phone's time zone and language. Change it if it is wrong."}
          </span>
        </label>
      </section>

      <section
        aria-labelledby="stepsH"
        className="grid gap-3 rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
      >
        <h2 id="stepsH" className="text-[length:var(--t-card)]">
          First aid while help comes
        </h2>
        <p>
          Put the call on speaker and follow the call-taker&apos;s instructions first. Pronoia
          goes quiet during the call.
        </p>
      </section>

      <section
        aria-labelledby="toolsH"
        className="grid gap-3 rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
      >
        <h2 id="toolsH" className="text-[length:var(--t-card)]">
          Emergency calculators
        </h2>
        <p className="text-[length:var(--t-small)] leading-[1.4] text-[var(--muted-foreground)]">
          Glasgow Coma Scale, Revised Trauma Score, shock index and the Parkland burn formula.
        </p>
        <Link
          href="/calculators"
          className="inline-flex min-h-12 items-center justify-center rounded-[var(--r-btn)] border-[1.5px] border-[var(--text)] bg-[var(--surface)] px-4 font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold text-[var(--primary)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
        >
          Open the calculators
        </Link>
      </section>
      </div>
    </div>
  );
}
