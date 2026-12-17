import { DataRow, NotAnswered } from "@/components/ui/data-row";
import { SignOutButton } from "@/components/public/sign-out-button";
import { getMyIdentity } from "@/lib/data/profile";

export default async function SettingsPage() {
  const identity = await getMyIdentity();

  return (
    <div className="grid gap-5">
      <section
        aria-labelledby="acctH"
        className="grid gap-3 rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
      >
        <h2 id="acctH" className="text-[length:var(--t-card)]">
          Account
        </h2>
        <div>
          <DataRow label="Name">{identity?.full_name || <NotAnswered />}</DataRow>
          <DataRow label="Email" className="border-b-0">
            {identity?.email || <NotAnswered />}
          </DataRow>
        </div>
        <div className="flex justify-start">
          <SignOutButton className="border border-[var(--border)] bg-[var(--surface)]" />
        </div>
      </section>
    </div>
  );
}
