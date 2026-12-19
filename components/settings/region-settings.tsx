"use client";

import * as React from "react";
import { saveHomeCountry, saveSettings } from "@/app/app/settings/actions";
import { useSaveStatus } from "@/components/join/save-status";
import { ShowMeHow } from "@/components/guides/show-me-how";
import { SettingsDeepLink } from "@/components/settings/settings-deep-link";
import {
  BackToSettings,
  InlineSelect,
  SettingsCard,
  ToggleRow,
} from "@/components/settings/ui";
import { DataRow } from "@/components/ui/data-row";
import { Notice } from "@/components/ui/notice";
import { GLOBAL_PACK, PACKS, packByCode, packCompleteness } from "@/lib/regions";
import {
  KEEP_PACK_STORAGE_KEY,
  UNIT_BODY_OPTIONS,
  UNIT_DISTANCE_OPTIONS,
  UNIT_LAB_OPTIONS,
  UNIT_TEMPERATURE_OPTIONS,
  USE_LOCATION_STORAGE_KEY,
  type PersonSettings,
  type SettingsPatch,
  type UnitBody,
  type UnitDistance,
  type UnitLab,
  type UnitTemperature,
} from "@/lib/settings";

const COUNTRY_OPTIONS = [...PACKS, GLOBAL_PACK];

export function RegionSettings({
  initial,
  homeCountry: initialHomeCountry,
  sample = false,
}: {
  initial: PersonSettings;
  homeCountry: string;
  sample?: boolean;
}) {
  const [homeCountry, setHomeCountry] = React.useState(initialHomeCountry.toUpperCase());
  const [currentCountry, setCurrentCountry] = React.useState<string | null>(
    initial.currentCountry,
  );
  const [unitLab, setUnitLab] = React.useState<UnitLab>(initial.unitLab);
  const [unitBody, setUnitBody] = React.useState<UnitBody>(initial.unitBody);
  const [unitDistance, setUnitDistance] = React.useState<UnitDistance>(initial.unitDistance);
  const [unitTemperature, setUnitTemperature] = React.useState<UnitTemperature>(
    initial.unitTemperature,
  );
  const [useLocation, setUseLocation] = React.useState(false);
  const [keepPack, setKeepPack] = React.useState(false);
  const [notice, setNotice] = React.useState<{ kind: "saved" | "error"; message: string } | null>(
    null,
  );
  const { state, run } = useSaveStatus();

  const activePack = packByCode(currentCountry ?? homeCountry);
  const completeness = packCompleteness(activePack);

  React.useEffect(() => {
    if (sample) return;
    const initialPack = packByCode(initial.currentCountry ?? initialHomeCountry);
    try {
      setUseLocation(window.localStorage.getItem(USE_LOCATION_STORAGE_KEY) === "true");
      setKeepPack(window.localStorage.getItem(KEEP_PACK_STORAGE_KEY) === initialPack.code);
    } catch {
      // Storage blocked: the choices still work for this visit.
    }
  }, [sample, initial.currentCountry, initialHomeCountry]);

  const persist = React.useCallback(
    async (patch: SettingsPatch) =>
      run(() => (sample ? Promise.resolve({ ok: true as const }) : saveSettings(patch))),
    [run, sample],
  );

  const changeHomeCountry = async (code: string) => {
    const previous = homeCountry;
    setHomeCountry(code);
    if (sample) {
      void run(() => Promise.resolve({ ok: true as const }));
      return;
    }
    const result = await run(() => saveHomeCountry(code));
    if (!result.ok) setHomeCountry(previous);
  };

  const changeCurrentCountry = async (value: string) => {
    const previous = currentCountry;
    const next = value === "auto" ? null : value;
    setCurrentCountry(next);
    const result = await persist({ currentCountry: next });
    if (!result.ok) {
      setCurrentCountry(previous);
      return;
    }
    if (keepPack && !sample) {
      try {
        window.localStorage.setItem(KEEP_PACK_STORAGE_KEY, packByCode(next ?? homeCountry).code);
      } catch {
        // Storage blocked: the choice still works for this visit.
      }
    }
  };

  const handleUseLocation = (next: boolean) => {
    setNotice(null);
    if (!next) {
      setUseLocation(false);
      if (!sample) {
        try {
          window.localStorage.removeItem(USE_LOCATION_STORAGE_KEY);
        } catch {
          // Storage blocked.
        }
      }
      void run(() => Promise.resolve({ ok: true as const }));
      return;
    }
    if (sample) {
      setUseLocation(true);
      void run(() => Promise.resolve({ ok: true as const }));
      return;
    }
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setNotice({
        kind: "error",
        message: "This device cannot share a location. You can still choose your current country by hand.",
      });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      () => {
        setUseLocation(true);
        try {
          window.localStorage.setItem(USE_LOCATION_STORAGE_KEY, "true");
        } catch {
          // Storage blocked: the choice still works for this visit.
        }
        void run(() => Promise.resolve({ ok: true as const }));
      },
      () => {
        setUseLocation(false);
        try {
          window.localStorage.removeItem(USE_LOCATION_STORAGE_KEY);
        } catch {
          // Storage blocked.
        }
        setNotice({
          kind: "error",
          message: "Location was refused. You can still choose your current country by hand.",
        });
      },
    );
  };

  const changeUnit = async (
    key: "unitLab" | "unitBody" | "unitDistance" | "unitTemperature",
    value: string,
  ) => {
    const previous =
      key === "unitLab"
        ? unitLab
        : key === "unitBody"
          ? unitBody
          : key === "unitDistance"
            ? unitDistance
            : unitTemperature;
    const setter =
      key === "unitLab"
        ? setUnitLab
        : key === "unitBody"
          ? setUnitBody
          : key === "unitDistance"
            ? setUnitDistance
            : setUnitTemperature;
    (setter as (value: string) => void)(value);
    const patch =
      key === "unitLab"
        ? { unitLab: value as UnitLab }
        : key === "unitBody"
          ? { unitBody: value as UnitBody }
          : key === "unitDistance"
            ? { unitDistance: value as UnitDistance }
            : { unitTemperature: value as UnitTemperature };
    const result = await persist(patch);
    if (!result.ok) (setter as (value: string) => void)(previous);
  };

  const changeKeepPack = (next: boolean) => {
    setNotice(null);
    setKeepPack(next);
    if (!sample) {
      try {
        if (next) window.localStorage.setItem(KEEP_PACK_STORAGE_KEY, activePack.code);
        else window.localStorage.removeItem(KEEP_PACK_STORAGE_KEY);
      } catch {
        // Storage blocked: the choice still works for this visit.
      }
    }
    void run(() => Promise.resolve({ ok: true as const }));
  };

  return (
    <div className="mx-auto grid w-full max-w-[720px] gap-4 lg:gap-5">
      <BackToSettings />
      <SettingsDeepLink />
      <SettingsCard title="Language and region" sample={sample} status={state}>
        <div className="grid gap-4">
          <div id="language" className="scroll-mt-24 grid gap-1.5">
            <InlineSelect id="language" label="Language" value="en" onChange={() => {}}>
              <option value="en">English</option>
            </InlineSelect>
            <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
              English is the only language the app speaks today.
            </p>
          </div>

          <div id="home-country" className="scroll-mt-24">
            <InlineSelect
              id="homeCountry"
              label="Home country"
              value={homeCountry}
              onChange={(value) => void changeHomeCountry(value)}
            >
              {COUNTRY_OPTIONS.map((pack) => (
                <option key={pack.code} value={pack.code}>
                  {pack.country}
                </option>
              ))}
            </InlineSelect>
            <ShowMeHow href="/app/guides/how-your-card-works" />
          </div>

          <div id="current-country" className="scroll-mt-24 grid gap-1.5">
            <InlineSelect
              id="currentCountry"
              label="Current country"
              value={currentCountry ?? "auto"}
              onChange={(value) => void changeCurrentCountry(value)}
            >
              <option value="auto">Automatic</option>
              {COUNTRY_OPTIONS.map((pack) => (
                <option key={pack.code} value={pack.code}>
                  {pack.country}
                </option>
              ))}
            </InlineSelect>
            <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
              Automatic uses where you are when the app needs it.
            </p>
          </div>

          <div id="location" className="scroll-mt-24">
            <ToggleRow
              label="Use my location"
              hint="Asks the browser for permission when turned on."
              checked={useLocation}
              onChange={handleUseLocation}
            />
          </div>

          <div id="units" className="scroll-mt-24 border-t border-[var(--border)] pt-4">
            <h3 className="font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold">
              Units
            </h3>
            <div className="mt-3 grid gap-3">
              <InlineSelect
                id="unitLab"
                label="Lab results"
                value={unitLab}
                onChange={(value) => void changeUnit("unitLab", value)}
              >
                {UNIT_LAB_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </InlineSelect>
              <InlineSelect
                id="unitBody"
                label="Height and weight"
                value={unitBody}
                onChange={(value) => void changeUnit("unitBody", value)}
              >
                {UNIT_BODY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </InlineSelect>
              <InlineSelect
                id="unitDistance"
                label="Distance"
                value={unitDistance}
                onChange={(value) => void changeUnit("unitDistance", value)}
              >
                {UNIT_DISTANCE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </InlineSelect>
              <InlineSelect
                id="unitTemperature"
                label="Temperature"
                value={unitTemperature}
                onChange={(value) => void changeUnit("unitTemperature", value)}
              >
                {UNIT_TEMPERATURE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </InlineSelect>
            </div>
          </div>

          <div id="region-pack" className="scroll-mt-24 border-t border-[var(--border)] pt-4">
            <h3 className="font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold">
              Region pack
            </h3>
            <p className="mt-1 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
              Active pack: <b className="font-semibold text-[var(--primary)]">{activePack.country}</b>{" "}
              (<span className="num">{activePack.code}</span>)
            </p>
            <div className="mt-2">
              <DataRow label="Pack completeness" mono>
                {completeness.score} of {completeness.max}
              </DataRow>
              <DataRow label="Emergency numbers" mono>
                {activePack.numbers.main}
              </DataRow>
              <DataRow label="First aid">
                {completeness.firstAid ? "Included" : "Missing"}
              </DataRow>
              <DataRow label="Helplines">
                {completeness.helplines
                  ? `${activePack.crisis?.length ?? 0} listed`
                  : "None listed"}
              </DataRow>
              <DataRow label="Complete">
                {activePack.complete && completeness.numbers ? "Yes" : "Not yet"}
              </DataRow>
              <DataRow label="Checked" className="border-b-0">
                {activePack.verified ? activePack.verified : "Not yet checked"}
              </DataRow>
            </div>
            <div className="mt-2">
              <ToggleRow
                label="Keep this pack on this phone"
                hint="Stores this pack on this device for offline use."
                checked={keepPack}
                onChange={changeKeepPack}
              />
            </div>
          </div>

          {notice ? (
            <Notice kind={notice.kind} role={notice.kind === "error" ? "alert" : "status"}>
              {notice.message}
            </Notice>
          ) : null}
        </div>
      </SettingsCard>
    </div>
  );
}
