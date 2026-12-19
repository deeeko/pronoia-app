import type { Metadata } from "next";
import { ResponderView } from "@/components/responder/responder-view";
import { PublicShell } from "@/components/public/public-shell";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Responder — Pronoia",
  robots: { index: false, follow: false },
};

function firstParam(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

export default async function ResponderPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const cardToken = firstParam(params.t) ?? "";

  return (
    <PublicShell>
      <ResponderView cardToken={cardToken} />
    </PublicShell>
  );
}
