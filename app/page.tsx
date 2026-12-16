import { Anywhere } from "@/components/landing/anywhere";
import { BrandDefs } from "@/components/landing/brand-defs";
import { EmergencyCardSection } from "@/components/landing/emergency-card-section";
import { Hero } from "@/components/landing/hero";
import { LandingProvider } from "@/components/landing/landing-context";
import { Panels } from "@/components/landing/panels";
import { Promises } from "@/components/landing/promises";
import { ResponseTeam } from "@/components/landing/response-team";
import { RevealBoot } from "@/components/landing/reveal-boot";
import { ServicesSection } from "@/components/landing/services/services-section";
import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/landing/site-header";
import { Statement } from "@/components/landing/statement";

export default function Home() {
  return (
    <LandingProvider>
      <BrandDefs />
      <a className="skip" href="#main">
        Skip to the content
      </a>
      <SiteHeader />
      <main id="top">
        <Hero />
        <Statement />
        <ServicesSection />
        <EmergencyCardSection />
        <ResponseTeam />
        <Anywhere />
        <Promises />
      </main>
      <SiteFooter />
      <Panels />
      <RevealBoot />
    </LandingProvider>
  );
}
