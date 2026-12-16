import type { Metadata } from "next";
import { LegalList, LegalPage, LegalSection } from "@/components/public/legal-page";

export const metadata: Metadata = {
  title: "Privacy policy · Pronoia",
  description:
    "How Pronoia handles your health record, who can see it, and what never happens. In plain words.",
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy, in plain words">
      <p>
        Pronoia keeps your medical record, your day and your emergency information in one place.
        This page says what is stored, who can see it, and what never happens.
      </p>

      <LegalSection heading="What is stored">
        <LegalList
          items={[
            "Your account: the name, email address and photo that Google shares when you sign in. Nothing else comes from Google.",
            "Your medical record: who you are, your body measures, your emergency essentials (blood group, allergies, medicines, conditions, implants and devices, pregnancy), and the history, lifestyle, people and wishes you choose to add.",
            "Your day: the activities, meals, sleep, readings and pulse scans you log.",
            "Lab values you type in, the scores worked out from them, and the dates you confirmed your essentials.",
            "Emergencies: what happened, your answers, the first-aid steps shown, and the times.",
            "People you add to your response team, the links you send, and the log of who opened your record and when.",
          ]}
        />
      </LegalSection>

      <LegalSection heading="Who can see it">
        <LegalList
          items={[
            "Only you, until you choose to share.",
            "A stranger who scans your emergency card sees only the essentials you chose to show. Nothing else opens.",
            "The full record opens only for a verified responder, with the code made for that emergency, for a limited time. The code ends with the emergency.",
            "Your response team sees your live location and how you are, and the code the paramedic needs. Nothing else from your record.",
            "Your doctor sees only the summary you choose to send, and only with the code you give them yourself.",
            "Every time one of these views opens your information, it is written to your access log, and you are told.",
          ]}
        />
      </LegalSection>

      <LegalSection heading="What never happens">
        <LegalList
          items={[
            "No advertising, no selling your data, and no tracking.",
            "Your health data never goes to Google. Google gives Pronoia only your name, email and photo.",
            "Your name and email address are stored apart from your health data and linked only by a random number.",
            "Lab reports are cleaned of personal details on your phone before they are read, and the file is never stored.",
            "Messaging content never leaves your phone. Only a hashed contact, a time, a direction and a length bucket are kept.",
            "Your location is used only with your permission. You can turn it off and set your country by hand at any time.",
            "Whether a situation is dire is decided by fixed rules, never by a model.",
          ]}
        />
      </LegalSection>

      <LegalSection heading="When your record leaves">
        <p>
          Your record is sent only when you send it, or when you approve a doctor&apos;s request.
          The email carries a link that expires, and the owner can cancel it. A copy someone has
          already downloaded cannot be recalled.
        </p>
      </LegalSection>

      <LegalSection heading="Your data is yours">
        <p>
          You can download everything, or delete your account and all its data, at any time. When
          you delete your account, the record, the logs and the links are removed.
        </p>
      </LegalSection>

      <LegalSection heading="Cookies">
        <p>
          Pronoia uses only the cookies it needs to keep you signed in and secure. There are no
          advertising or tracking cookies. Read the{" "}
          <a className="legal-link" href="/cookies">
            cookie notice
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection heading="Questions">
        <p>
          Questions about your data can be sent from Settings, under About, once you have an
          account. Emergency help works without an account.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
