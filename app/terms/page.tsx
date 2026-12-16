import type { Metadata } from "next";
import { LegalList, LegalPage, LegalSection } from "@/components/public/legal-page";

export const metadata: Metadata = {
  title: "Terms of use · Pronoia",
  description: "The rules for using Pronoia: first-aid guidance and estimates, not a diagnosis.",
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use, in plain words">
      <p>
        These are the rules for using Pronoia. They are written plainly on purpose. By using
        Pronoia you agree to them.
      </p>

      <LegalSection heading="What Pronoia is">
        <LegalList
          items={[
            "Pronoia gives first-aid guidance and estimates, not a diagnosis. It does not replace emergency services.",
            "In an emergency, call your local number. The call-taker's instructions come first, and Pronoia goes quiet during the call.",
            "What a person in danger is told comes from fixed rules a clinician can read, not from a model. Nothing on an emergency screen is improvised.",
            "Scores such as biological age are estimates and are shown with their range. Fitness age is shown in words, not as a number.",
          ]}
        />
      </LegalSection>

      <LegalSection heading="Your account">
        <LegalList
          items={[
            "Accounts are for adults, checked from your date of birth.",
            "Emergency help for someone else works for anyone, with no account.",
            "Two-step verification is optional. Until it is switched on, sharing, mailing and exporting your record are locked.",
            "The red button, the first-aid steps, the local numbers and the emergency card never ask for a code.",
          ]}
        />
      </LegalSection>

      <LegalSection heading="Practice and calculators">
        <LegalList
          items={[
            "A practice drill never alerts anyone and never writes to your real record. The drill appears on your timeline as a drill.",
            "Clinical calculators appear only in the responder view.",
          ]}
        />
      </LegalSection>

      <LegalSection heading="Your data">
        <p>
          Your data is yours. You can download it or delete your account and all its data at any
          time. Read the{" "}
          <a className="legal-link" href="/privacy">
            privacy policy
          </a>{" "}
          for what is stored and who can see it.
        </p>
      </LegalSection>

      <LegalSection heading="Changes">
        <p>
          If these terms change, the date at the top of this page changes with them. If a change
          matters to you, Pronoia tells you before it takes effect.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
