"use client";

import * as React from "react";
import { MapPin, Volume2 } from "lucide-react";
import {
  GLOBAL_PACK,
  PACKS,
  placeNameFromPosition,
  type RegionPack,
} from "@/lib/regions";
import {
  callTakerReadout,
  type EmergencyTileKey,
  type WhoIsHurt,
} from "@/engine/emergency";
import { PRACTICE_CASE } from "@/engine/practice";
import { speakText, speechSupported } from "./speech";
import type { GeoCoords } from "@/lib/places";
import { useOnline } from "@/components/ui/app-shell";

type LocationStatus = "idle" | "locating" | "ready" | "error";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]";
const bigButton = `flex min-h-16 w-full items-center justify-center gap-2.5 rounded-[var(--r-btn)] px-4 font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold transition-transform hover:-translate-y-0.5 active:scale-[0.97] ${focusRing}`;
const outlineButton = `${bigButton} border-[1.5px] border-[var(--text)] bg-[var(--surface)] text-[var(--primary)]`;
const primaryButton = `${bigButton} bg-[var(--primary)] text-[var(--surface)] disabled:pointer-events-none disabled:opacity-50`;

export function CallTakerScreen({
  pack,
  onPackChange,
  who,
  tiles,
  initialLandmark,
  coords,
  onCoordsChange,
  onBack,
  onNext,
  practice = false,
  voiceSpeed = 1,
  voiceAllowed = true,
}: {
  pack: RegionPack;
  onPackChange: (pack: RegionPack) => void;
  who: WhoIsHurt;
  tiles: EmergencyTileKey[];
  initialLandmark?: string;
  coords: GeoCoords | null;
  onCoordsChange: (coords: GeoCoords | null) => void;
  onBack: () => void;
  onNext: () => void;
  practice?: boolean;
  voiceSpeed?: number;
  voiceAllowed?: boolean;
}) {
  const [status, setStatus] = React.useState<LocationStatus>("idle");
  const [place, setPlace] = React.useState<string | null>(null);
  const [lookingUp, setLookingUp] = React.useState(false);
  const [locationNote, setLocationNote] = React.useState<string | null>(null);
  const [landmark, setLandmark] = React.useState(initialLandmark ?? "");
  const [canSpeak, setCanSpeak] = React.useState(false);
  const online = useOnline();

  React.useEffect(() => {
    setCanSpeak(speechSupported());
  }, []);

  const useLocation = () => {
    setLocationNote(null);
    setPlace(null);
    if (!("geolocation" in navigator)) {
      setStatus("error");
      onCoordsChange(null);
      setLocationNote(
        "This device cannot share a location. You can still type a landmark and choose the country.",
      );
      return;
    }

    setStatus("locating");
    try {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const lat = position.coords.latitude;
          const lon = position.coords.longitude;
          const accuracy = position.coords.accuracy;
          onCoordsChange({ lat, lon, accuracy });
          setStatus("ready");
          if (!online) {
            setLookingUp(false);
            setLocationNote("You are offline. The coordinates are shown instead.");
            return;
          }
          setLookingUp(true);
          let name: string | null = null;
          try {
            name = await placeNameFromPosition(lat, lon);
          } catch {
            name = null;
          }
          setLookingUp(false);
          if (name) {
            setPlace(name);
          } else {
            setLocationNote(
              "Could not turn the location into a place name. The coordinates are shown instead.",
            );
          }
        },
        () => {
          setStatus("error");
          onCoordsChange(null);
          setLocationNote(
            "Location is off, refused or not available. You can still type a landmark and choose the country.",
          );
        },
        { timeout: 10000, maximumAge: 600000 },
      );
    } catch {
      setStatus("error");
      onCoordsChange(null);
      setLocationNote(
        "Location is off, refused or not available. You can still type a landmark and choose the country.",
      );
    }
  };

  const locationWords = place ?? (coords ? `${coords.lat.toFixed(4)}, ${coords.lon.toFixed(4)}` : null);
  const readout = callTakerReadout({
    who,
    tiles,
    location: locationWords,
    landmark,
    country: pack.country,
    localNumber: pack.numbers.main,
  });

  const options = [...PACKS, GLOBAL_PACK];

  return (
    <div className="mx-auto grid w-full max-w-[640px] gap-4">
      <section
        aria-labelledby="callTakerHeading"
        className="rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
      >
        <h2 id="callTakerHeading" className="text-[length:var(--t-section)]">
          Tell the call-taker
        </h2>
        {practice ? (
          <p className="mt-2 rounded-[var(--r-btn)] border-l-4 border-[var(--text)] bg-[var(--leaf-tint)] px-3 py-2 text-[length:var(--t-small)] font-bold text-[var(--primary)]">
            Practice case: {PRACTICE_CASE.line}. Invented case and sample vitals.
          </p>
        ) : null}

        <div className="mt-4 grid gap-3">
          <button
            type="button"
            onClick={useLocation}
            disabled={status === "locating"}
            className={outlineButton}
          >
            <MapPin aria-hidden="true" className="size-5" />
            {status === "locating" ? "Finding you…" : "Use my location"}
          </button>

          {coords ? (
            <div className="rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--bg)] p-4">
              {lookingUp ? (
                <p className="font-bold">Looking up the place name…</p>
              ) : place ? (
                <p className="font-bold">{place}</p>
              ) : (
                <p className="num font-[family-name:var(--fm)] text-[length:var(--t-card)] font-medium">
                  {coords.lat.toFixed(4)}, {coords.lon.toFixed(4)}
                </p>
              )}
              <p className="mt-2 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                Accuracy: about {Math.max(1, Math.round(coords.accuracy))} metres.
              </p>
            </div>
          ) : null}
          {practice && coords ? (
            <p className="text-[length:var(--t-small)] font-bold text-[var(--text)]">
              This would share your location. Nothing is sent in practice.
            </p>
          ) : null}

          {locationNote ? (
            <p role="status" className="text-[length:var(--t-small)] font-bold text-[var(--text)]">
              {locationNote}
            </p>
          ) : null}
          {!online ? (
            <p className="text-[length:var(--t-small)] font-bold text-[var(--text)]">
              You are offline. Location names cannot be looked up, but your landmark and the numbers still work.
            </p>
          ) : null}
        </div>

        <label className="mt-4 grid gap-1.5">
          <span className="font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold">
            Near a landmark?
          </span>
          <input
            value={landmark}
            onChange={(event) => setLandmark(event.target.value)}
            placeholder="Type it here"
            className="h-12 w-full rounded-[var(--r-btn)] border-[1.5px] border-[var(--input)] bg-[var(--surface)] px-3 text-[length:var(--base)] text-[var(--primary)] focus-visible:border-2 focus-visible:border-[var(--text)] focus-visible:outline-none"
          />
        </label>

        <label className="mt-4 grid gap-1.5">
          <span className="font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold">
            Country
          </span>
          <select
            value={pack.code}
            onChange={(event) => {
              const next = options.find((item) => item.code === event.target.value);
              if (next) onPackChange(next);
            }}
            className="h-12 w-full rounded-[var(--r-btn)] border-[1.5px] border-[var(--input)] bg-[var(--surface)] px-3 text-[length:var(--base)] text-[var(--primary)] focus-visible:border-2 focus-visible:border-[var(--text)] focus-visible:outline-none"
          >
            {options.map((item) => (
              <option key={item.code} value={item.code}>
                {item.country}
              </option>
            ))}
          </select>
        </label>

        <div className="mt-4 rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--bg)] p-4">
          <h3 className="text-[length:var(--t-card)]">Read this to the call-taker</h3>
          <p className="mt-2">{readout}</p>
          {canSpeak && voiceAllowed ? (
            <button
              type="button"
              onClick={() => speakText(readout, { rate: voiceSpeed, emergency: true })}
              className={`${outlineButton} mt-3`}
            >
              <Volume2 aria-hidden="true" className="size-5" />
              Read it aloud
            </button>
          ) : canSpeak && !voiceAllowed ? (
            <p className="mt-3 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
              Spoken replies are off in settings. You can read the words yourself.
            </p>
          ) : (
            <p className="mt-3 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
              This browser cannot read aloud. You can read the words yourself.
            </p>
          )}
        </div>

        <div className="mt-4 grid gap-3">
          <button type="button" onClick={onNext} className={primaryButton}>
            Next: nearest place
          </button>
          <button type="button" onClick={onBack} className={outlineButton}>
            Back
          </button>
        </div>
      </section>
    </div>
  );
}
