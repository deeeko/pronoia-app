import type { Metadata } from "next";
import { DoctorView } from "@/components/doctor/doctor-view";
import { PublicShell } from "@/components/public/public-shell";
import { getDoctorLinkStatus } from "@/lib/data/doctor";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Doctor access · Pronoia",
  robots: { index: false, follow: false },
};

export default async function DoctorLinkPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const clean = token.trim().toLowerCase();
  const status = await getDoctorLinkStatus(clean);
  const initialPhase = status === "active" ? "entry" : status;

  return (
    <PublicShell>
      <DoctorView token={clean} initialPhase={initialPhase} />
    </PublicShell>
  );
}
