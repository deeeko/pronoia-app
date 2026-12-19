import type { Metadata } from "next";
import { CalculatorsView } from "@/components/public/calculators-view";
import { PublicShell } from "@/components/public/public-shell";

export const metadata: Metadata = {
  title: "Emergency calculators — Pronoia",
  robots: { index: false, follow: false },
};

export default function CalculatorsPage() {
  return (
    <PublicShell>
      <CalculatorsView />
    </PublicShell>
  );
}
