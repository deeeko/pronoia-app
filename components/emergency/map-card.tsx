"use client";

import * as React from "react";
import { MapPin, Phone } from "lucide-react";
import type { RegionPack } from "@/lib/regions";
import type { EmergencyUrgencyLevel } from "@/engine/emergency";
import { useOnline } from "@/components/ui/app-shell";
import { Skeleton } from "@/components/ui/skeleton";
import {
  findNearestPlaces,
  mapsLinkAt,
  mapsSearchLink,
  routeLink,
  type GeoCoords,
  type NearestPlace,
  type PlaceKind,
} from "@/lib/places";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]";
const bigButton = `flex min-h-16 w-full items-center justify-center gap-2.5 rounded-[var(--r-btn)] px-4 font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold transition-transform hover:-translate-y-0.5 active:scale-[0.97] ${focusRing}`;
const outlineButton = `${bigButton} border-[1.5px] border-[var(--text)] bg-[var(--surface)] text-[var(--primary)]`;
const primaryButton = `${bigButton} bg-[var(--primary)] text-[var(--surface)] disabled:pointer-events-none disabled:opacity-50`;
const linkButton =
  "inline-flex min-h-12 items-center gap-2 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline underline-offset-4";

const SAMPLE_COORDS: GeoCoords = { lat: 6.5244, lon: 3.3792, accuracy: 20 };

const SAMPLE_PLACES: Record<PlaceKind, NearestPlace[]> = {
  hospital: [
    {
      name: "Sample General Hospital",
      lat: 6.532,
      lon: 3.386,
      distanceMeters: 1200,
      durationSeconds: 300,
    },
    {
      name: "Sample Central Clinic",
      lat: 6.541,
      lon: 3.394,
      distanceMeters: 2400,
      durationSeconds: 540,
    },
  ],
  pharmacy: [
    {
      name: "Sample Community Pharmacy",
      lat: 6.528,
      lon: 3.384,
      distanceMeters: 600,
      durationSeconds: 180,
    },
    {
      name: "Sample Corner Pharmacy",
      lat: 6.536,
      lon: 3.392,
      distanceMeters: 1500,
      durationSeconds: 360,
    },
  ],
};

function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

function formatTravel(durationSeconds: number | null): string {
  if (durationSeconds == null) return "Travel time not available";
  const minutes = Math.max(1, Math.round(durationSeconds / 60));
  return `About ${minutes} minute${minutes === 1 ? "" : "s"}`;
}

export function MapCard({
  pack,
  level,
  coords,
  onCoordsChange,
  onTravelTime,
  onBack,
  onNext,
  sample = false,
  practice = false,
}: {
  pack: RegionPack;
  level: EmergencyUrgencyLevel;
  coords: GeoCoords | null;
  onCoordsChange: (coords: GeoCoords | null) => void;
  onTravelTime: (minutes: number | null) => void;
  onBack: () => void;
  onNext: () => void;
  sample?: boolean;
  practice?: boolean;
}) {
  const kind: PlaceKind = level === "dire" || level === "urgent" ? "hospital" : "pharmacy";
  const label = kind === "hospital" ? "hospital" : "pharmacy";
  const failureLine = `Couldn't find a ${label} nearby. Open your maps app instead.`;

  const [loading, setLoading] = React.useState(false);
  const [places, setPlaces] = React.useState<NearestPlace[]>([]);
  const [error, setError] = React.useState<string | null>(null);
  const [locationFailed, setLocationFailed] = React.useState(false);
  const [locating, setLocating] = React.useState(false);
  const online = useOnline();

  React.useEffect(() => {
    if (sample) {
      onTravelTime(5);
      return;
    }
    if (!online) {
      setLoading(false);
      setPlaces([]);
      setError(null);
      onTravelTime(null);
      return;
    }
    if (!coords) {
      setPlaces([]);
      setLoading(false);
      setError(null);
      onTravelTime(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setPlaces([]);
    onTravelTime(null);
    findNearestPlaces({ lat: coords.lat, lon: coords.lon, kind })
      .then((results) => {
        if (cancelled) return;
        setPlaces(results);
        const first = results[0]?.durationSeconds;
        onTravelTime(typeof first === "number" ? Math.max(1, Math.round(first / 60)) : null);
        if (results.length === 0) setError(failureLine);
      })
      .catch(() => {
        if (cancelled) return;
        setPlaces([]);
        setError(failureLine);
        onTravelTime(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [coords, failureLine, kind, onTravelTime, online, sample]);

  const useLocation = () => {
    setLocationFailed(false);
    if (!("geolocation" in navigator)) {
      setLocationFailed(true);
      return;
    }
    setLocating(true);
    try {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocating(false);
          setLocationFailed(false);
          onCoordsChange({
            lat: position.coords.latitude,
            lon: position.coords.longitude,
            accuracy: position.coords.accuracy,
          });
        },
        () => {
          setLocating(false);
          setLocationFailed(true);
        },
        { timeout: 10000, maximumAge: 600000 },
      );
    } catch {
      setLocating(false);
      setLocationFailed(true);
    }
  };

  const shownPlaces = sample ? SAMPLE_PLACES[kind] : places;
  const fromCoords = coords ?? (sample ? SAMPLE_COORDS : null);
  const nearbyMapsHref = fromCoords
    ? mapsLinkAt(fromCoords.lat, fromCoords.lon)
    : mapsSearchLink(`${label} near me`);

  return (
    <div className="mx-auto grid w-full max-w-[640px] gap-4">
      <section
        aria-labelledby="mapHeading"
        className="rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
      >
        <h2 id="mapHeading" className="text-[length:var(--t-section)]">
          Nearest {label}
        </h2>
        {sample ? (
          <p className="mt-2 text-[length:var(--t-small)] font-bold text-[var(--muted-foreground)]">
            Sample places and times.
          </p>
        ) : null}
        {!sample && !online ? (
          <div className="mt-2 grid gap-2">
            <p className="text-[length:var(--t-small)] font-bold text-[var(--text)]">
              {failureLine}
            </p>
            <a
              href={nearbyMapsHref}
              target="_blank"
              rel="noreferrer"
              className={linkButton}
            >
              <MapPin aria-hidden="true" className="size-5" />
              Open your maps app
            </a>
            <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
              You are offline. Call {pack.numbers.main} or go on to first aid.
            </p>
          </div>
        ) : null}

        {!sample && !coords ? (
          <div className="mt-4 grid gap-3">
            <button
              type="button"
              onClick={useLocation}
              disabled={locating}
              className={outlineButton}
            >
              <MapPin aria-hidden="true" className="size-5" />
              {locating ? "Finding you..." : "Use my location"}
            </button>
            <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
              We need your location to find the nearest {label}. You can still go on to first aid.
            </p>
            {locationFailed ? (
              <div role="status" className="grid gap-2">
                <p className="text-[length:var(--t-small)] font-bold text-[var(--text)]">
                  {failureLine}
                </p>
                <a
                  href={mapsSearchLink(`${label} near me`)}
                  target="_blank"
                  rel="noreferrer"
                  className={linkButton}
                >
                  <MapPin aria-hidden="true" className="size-5" />
                  Open your maps app
                </a>
              </div>
            ) : null}
            {practice ? (
              <button type="button" className={outlineButton}>
                <Phone aria-hidden="true" className="size-5" />
                This would call {pack.numbers.main}
              </button>
            ) : (
              <a href={`tel:${pack.numbers.main}`} className={outlineButton}>
                <Phone aria-hidden="true" className="size-5" />
                Call {pack.numbers.main}
              </a>
            )}
          </div>
        ) : null}

        {sample || coords ? (
          <div className="mt-4 grid gap-3">
            {!sample && loading ? (
              <div role="status" aria-live="polite" className="grid gap-3">
                <p className="font-bold">Finding the nearest {label}...</p>
                <div aria-hidden="true" className="grid gap-3">
                  {[0, 1].map((item) => (
                    <div
                      key={item}
                      className="rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--bg)] p-4"
                    >
                      <Skeleton className="h-5 w-2/3" />
                      <Skeleton className="mt-2 h-4 w-1/2" />
                      <Skeleton className="mt-3 h-4 w-24" />
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {!sample && error ? (
              <div className="grid gap-3">
                <p className="font-bold">{error}</p>
                <a
                  href={nearbyMapsHref}
                  target="_blank"
                  rel="noreferrer"
                  className={outlineButton}
                >
                  <MapPin aria-hidden="true" className="size-5" />
                  Open your maps app
                </a>
              </div>
            ) : null}

            {shownPlaces.length > 0 ? (
              <ul className="grid gap-3">
                {shownPlaces.map((place) => (
                  <li
                    key={`${place.name}-${place.lat}-${place.lon}`}
                    className="rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--bg)] p-4"
                  >
                    <p className="font-bold">{place.name}</p>
                    <p className="mt-1 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                      {formatDistance(place.distanceMeters)} · {formatTravel(place.durationSeconds)}
                    </p>
                    {fromCoords ? (
                      <a
                        href={routeLink(fromCoords, place)}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-3 inline-flex min-h-12 items-center font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline underline-offset-4"
                      >
                        Open route
                      </a>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : null}

            {!sample && coords && online && !loading && !error && places.length === 0 ? (
              <p className="text-[length:var(--t-small)] font-bold text-[var(--text)]">
                {failureLine}
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="mt-4 grid gap-3">
          <button type="button" onClick={onNext} className={primaryButton}>
            Next: first aid
          </button>
          <button type="button" onClick={onBack} className={outlineButton}>
            Back
          </button>
        </div>
      </section>
    </div>
  );
}
