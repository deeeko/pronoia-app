import type { Metadata } from "next";
import { LegalList, LegalPage, LegalSection } from "@/components/public/legal-page";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of use - Pronoia",
  description: "The rules for using Pronoia: first-aid guidance and estimates, not a diagnosis.",
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use, in plain words">
      <p>
        These are the rules for using Pronoia. They are written plainly on purpose. By using Pronoia
        you agree to them.
      </p>

      <LegalSection heading="What Pronoia is">
        <LegalList
          items={[
            "Pronoia helps you keep your medical record, your daily logs, your emergency card and first-aid guidance in one place.",
            "Pronoia gives first-aid guidance and estimates, not a diagnosis. It does not replace professional care.",
            "The information in Pronoia is for information only. Always use your own judgement and get professional care when you need it.",
            "In an emergency, call your local number. The call-taker's instructions come first, and Pronoia goes quiet during the call.",
            "What a person in danger is told comes from fixed rules a clinician can read. Nothing on an emergency screen is improvised.",
            "Scores such as biological age are estimates and are shown with their range. Fitness age is shown in words, not as a number.",
          ]}
        />
      </LegalSection>

      <LegalSection heading="Emergencies">
        <LegalList
          items={[
            "Emergency numbers come from official sources for your region.",
            "Pronoia does not replace emergency services and does not guarantee that a phone can connect to them.",
            "The red button, the first-aid steps, the local numbers and the emergency card never ask for a code.",
          ]}
        />
      </LegalSection>

      <LegalSection heading="Your account">
        <LegalList
          items={[
            "Accounts are for adults 18 or older.",
            "Emergency help for someone else works for anyone, with no account.",
            "Two-step verification is optional. Until it is switched on, sharing changes, doctor links and exporting your record are locked.",
          ]}
        />
      </LegalSection>

      <LegalSection heading="Acceptable use">
        <LegalList
          items={[
            "Use Pronoia for your own record, or for someone you are helping with their permission.",
            "Do not add another person's details without their permission.",
            "Do not use public links, card scans, doctor requests or response-team links to harass anyone, send false emergencies or break the service.",
            "Do not try to get around security, guess codes or open records you are not allowed to see.",
            "Do not rely on Pronoia as your only source of medical information or emergency help.",
          ]}
        />
      </LegalSection>

      <LegalSection heading="Practice and calculators">
        <LegalList
          items={[
            "A practice drill never alerts anyone and never writes to your real record. The drill appears on your timeline as a drill.",
            "Clinical calculators are tools for trained people, not a diagnosis.",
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

      <LegalSection heading="Contact us">
        <p>
          Questions about these terms can be sent to{" "}
          <a className="legal-link" href={`mailto:${CONTACT_EMAIL}`}>
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
