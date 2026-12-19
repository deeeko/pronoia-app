import type { Metadata } from "next";
import { LegalList, LegalPage, LegalSection } from "@/components/public/legal-page";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy policy - Pronoia",
  description:
    "How Pronoia handles your health record, who can see it, and what never happens. In plain words.",
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy, in plain words">
      <p>
        Pronoia keeps your medical record, your day and your emergency information in one place.
        Pronoia is the controller of that information. This page says what is stored, where it is
        kept, who can see it, how long it stays and what never happens.
      </p>

      <LegalSection heading="What is stored">
        <LegalList
          items={[
            "Your account: the name and email address that Google shares when you sign in, and your photo from Google or a photo you choose. Nothing else comes from Google.",
            "Your medical record: who you are, your body measures, your emergency essentials (blood group, allergies, medicines, conditions, implants and devices, pregnancy), and the history, lifestyle, people and wishes you choose to add.",
            "Your day: the activities, meals, sleep, readings and pulse scans you log.",
            "Lab values you type in, the scores worked out from them, and the dates you confirmed your essentials.",
            "Your emergency card: what you chose to show, the card code, and the log of who opened your card or record and when.",
            "Emergencies: what happened, your answers, the first-aid steps shown, and the times.",
            "People you add to your response team, the links you send, doctor requests, your consent record and security events.",
          ]}
        />
      </LegalSection>

      <LegalSection heading="Where it is stored">
        <p>
          Your record is stored in the Supabase database. The app runs on Vercel hosting. Access logs
          are kept with your record.
        </p>
      </LegalSection>

      <LegalSection heading="Who processes it">
        <LegalList
          items={[
            "Vercel: hosting the app.",
            "Supabase: database and sign-in.",
            "Google: sign-in only. Google gives Pronoia your name, email and photo, and never receives your health data.",
            "OpenStreetMap Nominatim, Overpass and OSRM: for location, place names and routes when you use them.",
          ]}
        />
      </LegalSection>

      <LegalSection heading="How long it is kept">
        <p>
          Your record is kept until you delete it. Access logs are kept with the record and are
          deleted with it.
        </p>
      </LegalSection>

      <LegalSection heading="Who can see it">
        <LegalList
          items={[
            "Only you, until you choose to share.",
            "A stranger who scans your emergency card sees only the essentials you chose to show. Nothing else opens.",
            "The full record opens only for a verified responder, with the code made for that emergency, for a limited time. The code ends with the emergency.",
            "Your response team, once they confirm, sees only the card details you chose to share. Nothing else from your record.",
            "Your doctor sees only the summary you choose to send, and only with the code you give them yourself.",
            "Every time one of these views opens your information, it is written to your access log, and you are told.",
          ]}
        />
      </LegalSection>

      <LegalSection heading="Your rights">
        <p>
          You can see your record, export everything, delete your account, and withdraw your consent
          at any time from Settings.
        </p>
      </LegalSection>

      <LegalSection heading="How deletion works">
        <p>
          Deleting your account takes one tap in Settings. It removes your record, logs, shared links,
          emergency card and response-team invites.
        </p>
      </LegalSection>

      <LegalSection heading="What never happens">
        <LegalList
          items={[
            "No analytics, no trackers, no advertising, and your data is never sold.",
            "Your health data never goes to Google. Google gives Pronoia only your name, email and photo.",
            "Health data is never written to logs.",
            "Your name and email address are stored apart from your health data and linked only by a random number.",
            "Lab reports are cleaned of personal details on your phone before they are read, and the file is never stored.",
            "Messaging content never leaves your phone. Only a hashed contact, a time, a direction and a length bucket are kept.",
            "Your location is used only with your permission. You can turn it off and set your country by hand at any time.",
            "Whether a situation is dire is decided by fixed rules.",
          ]}
        />
      </LegalSection>

      <LegalSection heading="When your record leaves">
        <p>
          Your record is sent only when you send it, or when you approve a doctor&apos;s request.
          A doctor link expires, and the owner can cancel it. Mail my doc opens your own email app
          with a summary you can read first. A copy someone already has cannot be recalled.
        </p>
      </LegalSection>

      <LegalSection heading="Adults only">
        <p>
          Pronoia accounts are for adults 18 or older. Emergency help works for anyone without an
          account.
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

      <LegalSection heading="Contact us">
        <p>
          Questions about your data or this policy can be sent to{" "}
          <a className="legal-link" href={`mailto:${CONTACT_EMAIL}`}>
            {CONTACT_EMAIL}
          </a>
          . Emergency help works without an account.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
