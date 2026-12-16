import type { Metadata } from "next";
import { PublicShell } from "@/components/public/public-shell";
import { HelpFlow } from "@/components/public/help-flow";

export const metadata: Metadata = {
  title: "Emergency help · Pronoia",
  description:
    "Emergency help with no account. The local emergency number for where you are, from your location or your country.",
};

export default function HelpPage() {
  return (
    <PublicShell>
      <HelpFlow />
    </PublicShell>
  );
}
