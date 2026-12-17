import { DataRow, NotAnswered } from "@/components/ui/data-row";

export type ProfileEssentials = {
  blood_group: string;
  pregnancy: string;
  allergies_status: string;
  medications_status: string;
  conditions_status: string;
  devices_status: string;
};

export type EssentialCounts = {
  allergies: number;
  medications: number;
  conditions: number;
  devices: number;
};

const BLOOD_GROUPS: Record<string, string> = {
  "A+": "A+",
  "A-": "A−",
  "B+": "B+",
  "B-": "B−",
  "AB+": "AB+",
  "AB-": "AB−",
  "O+": "O+",
  "O-": "O−",
};

function bloodGroup(value: string) {
  if (value === "not_answered") return <NotAnswered />;
  if (value === "not_known") return "I don't know";
  return <span className="font-[family-name:var(--fm)] font-medium">{BLOOD_GROUPS[value] ?? value}</span>;
}

function pregnancy(value: string) {
  if (value === "yes") return "Yes";
  if (value === "no") return "No";
  return <NotAnswered />;
}

function listed(status: string, count: number, one: string, many: string) {
  if (status === "none") return "None";
  if (status === "listed") return `${count} ${count === 1 ? one : many}`;
  return <NotAnswered />;
}

/* The six emergency essentials as rows: label left, value right, "Not answered" in its style. */
export function EssentialsSummary({
  profile,
  counts,
}: {
  profile: ProfileEssentials;
  counts: EssentialCounts;
}) {
  return (
    <div>
      <DataRow label="Blood group">{bloodGroup(profile.blood_group)}</DataRow>
      <DataRow label="Allergies">
        {listed(profile.allergies_status, counts.allergies, "listed", "listed")}
      </DataRow>
      <DataRow label="Medicines">
        {listed(profile.medications_status, counts.medications, "listed", "listed")}
      </DataRow>
      <DataRow label="Conditions">
        {listed(profile.conditions_status, counts.conditions, "listed", "listed")}
      </DataRow>
      <DataRow label="Implants and devices">
        {listed(profile.devices_status, counts.devices, "listed", "listed")}
      </DataRow>
      <DataRow label="Pregnancy" className="border-b-0">
        {pregnancy(profile.pregnancy)}
      </DataRow>
    </div>
  );
}
