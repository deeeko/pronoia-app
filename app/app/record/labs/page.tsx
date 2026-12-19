import type { Metadata } from "next";
import Link from "next/link";
import { deleteLabResult, saveLabResult } from "@/app/app/record/labs/actions";
import { BiologicalAgeCard, FitnessAgeCard } from "@/components/app/labs-cards";
import { LabsManager } from "@/components/app/labs-manager";
import {
  ageInYears,
  biologicalAge,
  fitnessAge,
  latestLabValues,
} from "@/engine/labs";
import { getMyLabResults } from "@/lib/data/labs";
import { getMyBody, getMyIdentity, getMyProfile } from "@/lib/data/profile";
import { getMySettings } from "@/lib/data/settings";
import { packByCode } from "@/lib/regions";

export const metadata: Metadata = {
  title: "Labs · Pronoia",
};

const BACK_LINK =
  "inline-flex min-h-11 items-center rounded-[var(--r-btn)] font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline decoration-2 underline-offset-4 hover:decoration-[var(--health)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]";

function numberOrNull(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? number : null;
}

export default async function LabsPage() {
  const [results, identity, profile, body, settings] = await Promise.all([
    getMyLabResults(),
    getMyIdentity(),
    getMyProfile(),
    getMyBody(),
    getMySettings(),
  ]);

  const age = ageInYears(identity?.date_of_birth ?? null);
  const values = latestLabValues(results);
  const bio = biologicalAge({ chronologicalAge: age, values });
  const homeCountryUnits = packByCode(profile?.home_country ?? "").units;
  const fit = fitnessAge({
    chronologicalAge: age,
    sex: profile?.sex ?? null,
    waistCm: numberOrNull(body?.waist_cm),
    restingHeartRate: null,
    activityIndex: null,
  });

  return (
    <div className="mx-auto grid w-full max-w-[760px] gap-4 sm:gap-5">
      <Link href="/app/record" className={BACK_LINK}>
        Back to your record
      </Link>

      <header>
        <h1 className="text-[length:var(--t-title)] leading-[1.12]">Labs</h1>
        <p className="mt-2 text-[var(--muted-foreground)]">
          Add your blood results and see what they suggest. They stay private to you.
        </p>
      </header>

      <LabsManager
        initialResults={results}
        unitLab={settings.unitLab}
        homeCountryUnits={homeCountryUnits}
        saveLabResult={saveLabResult}
        deleteLabResult={deleteLabResult}
      />

      <BiologicalAgeCard result={bio} />
      <FitnessAgeCard result={fit} />
    </div>
  );
}
