import { InstallAppRow } from "@/components/install/install-app-row";
import { SettingsDeepLink } from "@/components/settings/settings-deep-link";
import { BackToSettings, SettingsCard, SettingsLinkRow } from "@/components/settings/ui";
import { DataRow } from "@/components/ui/data-row";
import { BMI_FORMULA, WHTR_FORMULA } from "@/engine/body";
import { RULE_SET_REVIEWED, RULE_SET_VERSION } from "@/engine/emergency";
import type { RegionPack } from "@/lib/regions";
import { PROTOCOL_VERSIONS } from "@/lib/settings";

const SOURCES = [
  "Body-mass index: World Health Organization, Technical Report Series 894, 2000.",
  "Waist-to-height ratio: Ashwell M, Gunn P, Gibson S. Obesity Reviews, 2012.",
  "Resting energy: Mifflin et al., 1990.",
  "Activity energy: Compendium of Physical Activities.",
  "Weekly activity: World Health Organization guideline, 2020.",
  "Biological age: Levine et al., 2018 (PhenoAge).",
  "Fitness age: Nes et al. (HUNT fitness study).",
  "Camera pulse: Wang et al., 2017 (rPPG).",
  "Meal glucose curve: Bergman minimal model.",
  "Compression beat: resuscitation guidelines, 100 to 120 a minute.",
  "Glasgow Coma Scale: Teasdale and Jennett.",
  "Revised Trauma Score: Champion et al., 1989.",
  "Shock index: Allgöwer and Burri.",
  "Parkland formula: Baxter.",
  "Triage category: START protocol.",
  "Risk-equivalent years: Gompertz mortality law.",
];

export function AboutScreen({
  appVersion,
  pack,
  sample = false,
}: {
  appVersion: string;
  pack: RegionPack;
  sample?: boolean;
}) {
  return (
    <div className="mx-auto grid w-full max-w-[720px] gap-4 lg:gap-5">
      <BackToSettings />
      <SettingsDeepLink />

      <SettingsCard title="Home screen" sample={sample}>
        <InstallAppRow />
      </SettingsCard>

      <SettingsCard title="Privacy and terms" sample={sample}>
        <SettingsLinkRow id="privacy" href="/privacy" label="Privacy policy" />
        <SettingsLinkRow id="terms" href="/terms" label="Terms of use" />
      </SettingsCard>

      <SettingsCard title="Sources" id="sources">
        <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
          The papers and guidelines behind the formulas and rules.
        </p>
        <ul className="mt-2 grid list-disc gap-1.5 pl-5 text-[length:var(--t-small)]">
          {SOURCES.map((source) => (
            <li key={source}>{source}</li>
          ))}
        </ul>
      </SettingsCard>

      <SettingsCard title="Versions" id="versions">
        <DataRow label="App" mono>
          {appVersion}
        </DataRow>
        <DataRow label="Region pack" mono>
          {pack.code}
        </DataRow>
        <DataRow label="Pack status">
          {pack.complete ? "Complete" : "Not complete yet"}
          {pack.verified ? "" : " · not yet checked"}
        </DataRow>
        <DataRow label="Body formulas" mono>
          {BMI_FORMULA.version} / {WHTR_FORMULA.version}
        </DataRow>
        <DataRow label="Emergency rules" mono>
          {`v${RULE_SET_VERSION}, reviewed ${RULE_SET_REVIEWED}`}
        </DataRow>
        {PROTOCOL_VERSIONS.filter((item) => item.name !== "Emergency rules").map((item) => (
          <DataRow key={item.name} label={item.name} mono>
            {item.version}
          </DataRow>
        ))}
      </SettingsCard>
    </div>
  );
}
