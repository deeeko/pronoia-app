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
import { UseLikeApp } from "@/components/landing/use-like-app";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

async function isSignedIn(): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return Boolean(user);
  } catch {
    return false;
  }
}

export default async function Home() {
  const signedIn = await isSignedIn();

  return (
    <LandingProvider>
      <BrandDefs />
      <a className="skip" href="#main">
        Skip to the content
      </a>
      <SiteHeader signedIn={signedIn} />
      <main id="top">
        <Hero signedIn={signedIn} />
        <Statement />
        <ServicesSection />
        <EmergencyCardSection />
        <ResponseTeam />
        <Anywhere />
        <Promises />
        <UseLikeApp />
      </main>
      <SiteFooter />
      <Panels signedIn={signedIn} />
      <RevealBoot />
    </LandingProvider>
  );
}
