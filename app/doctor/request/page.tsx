import type { Metadata } from "next";
import { DoctorRequestForm } from "@/components/doctor/doctor-request-form";
import { PublicShell } from "@/components/public/public-shell";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Ask for a record · Pronoia",
  robots: { index: false, follow: false },
};

function firstParam(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

export default async function DoctorRequestPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const ownerToken = firstParam(params.owner)?.trim() || null;
  return (
    <PublicShell>
      <DoctorRequestForm ownerToken={ownerToken} />
    </PublicShell>
  );
}
