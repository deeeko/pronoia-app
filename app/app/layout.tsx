import type { Metadata } from "next";
import { BrandDefs } from "@/components/landing/brand-defs";
import { AppShell } from "@/components/ui/app-shell";

export const metadata: Metadata = {
  title: "Pronoia",
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <BrandDefs />
      <AppShell>{children}</AppShell>
    </>
  );
}
