import type { Metadata } from "next";
import { LegalList, LegalPage, LegalSection } from "@/components/public/legal-page";

export const metadata: Metadata = {
  title: "Cookies · Pronoia",
  description: "Pronoia uses only essential cookies: no advertising, no tracking.",
};

export default function CookiesPage() {
  return (
    <LegalPage title="Cookies">
      <LegalSection heading="Only what is needed">
        <LegalList
          items={[
            "Pronoia uses only the cookies it needs to keep you signed in and secure.",
            "No advertising and no tracking. That is why there is no cookie banner to click through.",
          ]}
        />
      </LegalSection>

      <LegalSection heading="What they are used for">
        <LegalList
          items={[
            "Keeping you signed in between pages, so you do not have to sign in again on every screen.",
            "Remembering the security checks on your account, such as two-step verification and the idle lock.",
            "Nothing is stored on your device for advertising, analytics or profiling.",
          ]}
        />
      </LegalSection>

      <LegalSection heading="Other storage on your phone">
        <p>
          First-aid steps, your emergency card and your local emergency numbers are kept on your
          phone so they work without a signal. They stay on your device.
        </p>
      </LegalSection>

      <LegalSection heading="More">
        <p>
          Read the{" "}
          <a className="legal-link" href="/privacy">
            privacy policy
          </a>{" "}
          for what is stored and who can see it, or the{" "}
          <a className="legal-link" href="/terms">
            terms of use
          </a>
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
