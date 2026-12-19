/*
 * The guides inside the app (UI-BRIEF section 10): six first-aid protocols to
 * read calmly ahead of time and seven short how-to guides. First-aid wording
 * follows the same plain steps as engine/first-aid.ts and common first-aid
 * guidance (Resuscitation Council, Red Cross, St John Ambulance); sources are
 * credited in the README.
 */
export const GUIDE_OPENED_STORAGE_KEY = "pronoia-guide-opened";
export const SHORT_LOOK_DISMISSED_STORAGE_KEY = "pronoia-short-look-dismissed";

export type FirstAidGuideKey =
  | "bleeding"
  | "choking"
  | "chest_pain"
  | "allergic_reaction"
  | "seizure"
  | "stroke";

export type FirstAidTileKey =
  | "bleeding"
  | "choking"
  | "chest_pain"
  | "allergic_reaction"
  | "seizure";

export type FirstAidGuide = {
  key: FirstAidGuideKey;
  title: string;
  summary: string;
  steps: readonly string[];
  /** The emergency tile used for the same fixed record-warning rules. */
  tile: FirstAidTileKey | null;
  outcome: "bleeding" | "watch";
};

export const FIRST_AID_GUIDES: readonly FirstAidGuide[] = [
  {
    key: "bleeding",
    title: "Bleeding",
    summary: "Stop the bleeding by pressing firmly and keeping the pressure on.",
    steps: [
      "Call for an ambulance and put the phone on speaker.",
      "Press firmly on the wound with a clean cloth or your hand.",
      "Keep pressing without letting go.",
      "If blood soaks through, add another cloth on top and keep pressing.",
      "Keep pressing until help arrives. Do not remove the first cloth.",
    ],
    tile: "bleeding",
    outcome: "bleeding",
  },
  {
    key: "choking",
    title: "Choking",
    summary: "Help clear the airway. Act fast if they cannot breathe.",
    steps: [
      "Call for an ambulance and put the phone on speaker.",
      "If they can cough, encourage them to keep coughing.",
      "If they cannot speak, cough or breathe, lean them forward and stand behind them.",
      "Give 5 sharp back blows between the shoulder blades.",
      "If it is still stuck, give 5 abdominal thrusts.",
      "Keep alternating 5 back blows and 5 thrusts until help arrives or they can breathe.",
    ],
    tile: "choking",
    outcome: "watch",
  },
  {
    key: "chest_pain",
    title: "Chest pain",
    summary: "Call for help now and keep them calm and still.",
    steps: [
      "Call for an ambulance now and put the phone on speaker.",
      "Sit them down and keep them calm and still.",
      "Loosen tight clothing around the neck and chest.",
      "Do not give them anything to eat or drink unless a clinician tells you to.",
      "If they become unresponsive and stop breathing normally, start CPR.",
    ],
    tile: "chest_pain",
    outcome: "watch",
  },
  {
    key: "allergic_reaction",
    title: "Allergic reaction",
    summary: "Call for help now if the face, lips or throat swell, or breathing gets hard.",
    steps: [
      "Call for an ambulance now and put the phone on speaker.",
      "Remove the cause if you can do so safely.",
      "Help them use their own adrenaline auto-injector if they have one and know how to use it.",
      "Keep them sitting up if they are breathless, or lying down with legs raised if they feel faint.",
      "If they become unresponsive and stop breathing normally, start CPR.",
    ],
    tile: "allergic_reaction",
    outcome: "watch",
  },
  {
    key: "seizure",
    title: "Seizure",
    summary: "Keep them safe from injury and time the seizure.",
    steps: [
      "Call for an ambulance and put the phone on speaker.",
      "Clear hard objects away and cushion their head.",
      "Do not hold them down and do not put anything in their mouth.",
      "Time the seizure from when it starts.",
      "When it stops, roll them onto their side and check their breathing.",
      "Stay with them until help arrives or they are fully awake.",
    ],
    tile: "seizure",
    outcome: "watch",
  },
  {
    key: "stroke",
    title: "Stroke",
    summary: "Call for help now and note the time the symptoms started.",
    steps: [
      "Call for an ambulance now and put the phone on speaker.",
      "Check for a drooping face, a weak arm or slurred speech.",
      "Note the time the symptoms started. This matters for treatment.",
      "Keep them sitting or lying comfortably and still.",
      "Do not give them anything to eat or drink. Watch their breathing until help arrives.",
    ],
    tile: null,
    outcome: "watch",
  },
];

export function getFirstAidGuide(key: string): FirstAidGuide | null {
  return FIRST_AID_GUIDES.find((guide) => guide.key === key) ?? null;
}

export type HowToGuideKey =
  | "how-your-card-works"
  | "add-pronoia-to-your-home-screen"
  | "how-the-paramedic-gets-the-code"
  | "make-the-card-your-lock-screen-picture"
  | "how-the-quick-log-reads-a-sentence"
  | "set-up-your-response-team"
  | "switch-on-two-step-sign-in"
  | "send-your-record-to-your-doctor";

export type GuideFrameData = {
  title: string;
  lines: readonly string[];
};

export type HowToStep = {
  title: string;
  text: string;
  frame?: GuideFrameData;
};

export type GuideLink = {
  href: string;
  label: string;
};

export type HowToGuide = {
  key: HowToGuideKey;
  title: string;
  summary: string;
  steps: readonly HowToStep[];
  link: GuideLink;
  relatedLinks?: readonly GuideLink[];
};

export const HOW_TO_GUIDES: readonly HowToGuide[] = [
  {
    key: "how-your-card-works",
    title: "How your card works",
    summary:
      "Your card shows only what you ticked. It starts Protected, with first aid and a call button for strangers.",
    steps: [
      {
        title: "Tick what shows",
        text: 'On your card, tap Edit what shows and tick the items you want on it. Only ticked items show; anything skipped reads "Not answered".',
        frame: {
          title: "What shows on your card",
          lines: ["Blood group", "Allergies", "Medicines", "Your card preview"],
        },
      },
      {
        title: "Protected by default",
        text: "Your card starts Protected. Your response team, responders or hospitals with a code, and doctor links can see your details. A stranger who scans sees first aid and the call button.",
        frame: {
          title: "Protected card",
          lines: ["First aid", "Emergency call button", "Paramedic code box"],
        },
      },
      {
        title: "Open mode if you choose it",
        text: "You can switch to Open in Privacy settings. Anyone who scans your card QR then sees what you ticked.",
        frame: {
          title: "Who can see my card",
          lines: ["Protected (recommended)", "Open", "Save"],
        },
      },
      {
        title: "The QR opens your card page",
        text: "The QR on your card opens your card page. It shows first aid and the call button first. It never holds your full record or a paramedic code.",
      },
      {
        title: "Print or save it",
        text: "Print the card, save it as your lock-screen or home-screen picture, or keep it in the app.",
      },
    ],
    link: { href: "/app/card", label: "Open your card" },
    relatedLinks: [
      {
        href: "/app/settings/privacy#card-scan",
        label: "Edit what shows",
      },
    ],
  },
  {
    key: "add-pronoia-to-your-home-screen",
    title: "Add Pronoia to your home screen",
    summary:
      "Add Pronoia to your home screen, then set your emergency card picture on your lock screen or home screen.",
    steps: [
      {
        title: "On Android",
        text: "Open Chrome, tap the browser menu, then tap Add to Home screen or Install app.",
        frame: {
          title: "Chrome menu",
          lines: ["Add to Home screen", "Install app"],
        },
      },
      {
        title: "On iPhone",
        text: "Open Safari, tap Share, then tap Add to Home Screen.",
        frame: {
          title: "Safari Share",
          lines: ["Share", "Add to Home Screen"],
        },
      },
      {
        title: "Open it like an app",
        text: "Look for the Pronoia icon on your home screen and open it once. Your card and first aid stay ready offline.",
      },
      {
        title: "Save your card picture",
        text: "Open your card and tap Save lock-screen picture or Save home-screen picture.",
      },
      {
        title: "Set it as your wallpaper",
        text: "On iPhone use Settings, then Wallpaper. On Android open the picture, tap More, then Set as wallpaper.",
      },
    ],
    link: { href: "/app/card", label: "Open your card" },
  },
  {
    key: "how-the-paramedic-gets-the-code",
    title: "How the paramedic gets the code",
    summary:
      "Make a 3+3 paramedic code on your Emergency screen. The paramedic uses it to open your full record.",
    steps: [
      {
        title: "Open Emergency and answer",
        text: 'On your phone, open Emergency and answer the questions. When the level is Urgent or Dire, tap "Show the paramedic code".',
        frame: {
          title: "Emergency screen",
          lines: ["Urgent or Dire", "Show the paramedic code", "482 913 + QR"],
        },
      },
      {
        title: "Share the 3+3 code",
        text: "The code is six digits shown 3+3, for example 482 913, with a QR beside it. It lasts 30 minutes, works once, and locks after five wrong tries. You can show a new one any time.",
        frame: {
          title: "Paramedic code",
          lines: ["482 913", "Expires in 29:59", "Show a new code"],
        },
      },
      {
        title: "The paramedic opens your record",
        text: "They scan the QR to open the responder page, or go to the responder page on their own phone and type the 3+3 code. They then see your full record, the SAMPLE history and a handover report they can download.",
        frame: {
          title: "Responder",
          lines: ["Full record", "SAMPLE history", "Download handover"],
        },
      },
      {
        title: "Every opening is logged",
        text: "You see every opening in Settings > Privacy and on your Timeline.",
      },
      {
        title: "If they scan your card QR instead",
        text: "With your card Protected, they see first aid and the call button, and a box to enter the paramedic code. They cannot see your medical details without the code.",
      },
      {
        title: "Only for this emergency",
        text: "The code is only for this emergency. Do not share it otherwise.",
      },
    ],
    link: { href: "/app/emergency", label: "Open the emergency screen" },
    relatedLinks: [
      { href: "/responder", label: "Open the responder page" },
      { href: "/app/settings/privacy#access-log", label: "See who opened your record" },
    ],
  },
  {
    key: "make-the-card-your-lock-screen-picture",
    title: "Make the card your lock-screen picture",
    summary: "Save the card picture, then set it as your lock screen or home screen.",
    steps: [
      {
        title: "Save a picture",
        text: "Open your card and tap Save lock-screen picture or Save home-screen picture.",
        frame: {
          title: "Your emergency card",
          lines: [
            "Save lock-screen picture",
            "Save home-screen picture",
            "Make a new card QR code",
          ],
        },
      },
      {
        title: "Keep the image on your phone",
        text: "Your phone saves the picture or opens the share sheet. Save the image to Photos.",
      },
      {
        title: "Set it on iPhone",
        text: "Open Settings, then Wallpaper, and choose the card picture as your Lock Screen or Home Screen.",
      },
      {
        title: "Set it on Android",
        text: "Open the picture, tap More, then Set as wallpaper.",
      },
    ],
    link: { href: "/app/card", label: "Open your card" },
  },
  {
    key: "how-the-quick-log-reads-a-sentence",
    title: "How the quick log reads a sentence",
    summary: "One sentence in, simple entries out. Anything it cannot read is shown back.",
    steps: [
      {
        title: "Write or say one sentence",
        text: "Open Daily and type one sentence, or tap the microphone and say it.",
        frame: {
          title: "Log your day",
          lines: ["Ran 5 km in 28 minutes, 2 eggs", "Log it"],
        },
      },
      {
        title: "It looks for fixed patterns",
        text: "It reads activities with a distance or time, foods from the fixed list, and water.",
      },
      {
        title: "Check what was filed",
        text: "It shows Filed with each entry. Tap That's right, or Fix to edit the sentence.",
      },
      {
        title: "Anything it cannot read stays unread",
        text: "Unread words are shown back in muted italic. Fix the words and send it again.",
      },
    ],
    link: { href: "/app/daily", label: "Open Daily" },
  },
  {
    key: "set-up-your-response-team",
    title: "Set up your response team",
    summary: "Add the people and services to contact in an emergency, in the order you want them alerted.",
    steps: [
      {
        title: "Open your response team",
        text: "Go to Settings, then Emergency, then Response team.",
        frame: {
          title: "Response team",
          lines: ["Contacts in alert order", "Add to your response team", "Save entry"],
        },
      },
      {
        title: "Add a contact",
        text: "Add a first name, phone and relationship. Add a doctor, hospital or insurer too if you have one.",
      },
      {
        title: "Set the alert order",
        text: "Use the up and down arrows to move contacts into the order you want them alerted.",
      },
      {
        title: "Add at least one contact",
        text: "The security checklist shows this done once you have a contact saved.",
      },
    ],
    link: { href: "/app/settings/emergency", label: "Open Emergency settings" },
  },
  {
    key: "switch-on-two-step-sign-in",
    title: "Switch on two-step sign-in",
    summary: "Two-step adds a six-digit authenticator code when you sign in.",
    steps: [
      {
        title: "Open two-step settings",
        text: "Go to Settings, then Security, then Two-step verification.",
        frame: {
          title: "Two-step verification",
          lines: ["Turn on two-step", "Authenticator QR code", "Six-digit authenticator code"],
        },
      },
      {
        title: "Add it to an authenticator app",
        text: "Scan the authenticator QR code with an authenticator app, or type the secret key in by hand.",
      },
      {
        title: "Enter the six-digit authenticator code",
        text: "Enter the code the app shows to finish. Two-step is now on.",
      },
      {
        title: "Save your recovery codes",
        text: "Eight recovery codes are shown once. Save or download them now; they will not be shown again.",
      },
      {
        title: "Sharing and export unlock",
        text: "Sharing changes, download and delete ask for two-step first. Turn it on here to use them.",
      },
    ],
    link: { href: "/app/settings/security/two-step", label: "Open two-step settings" },
  },
  {
    key: "send-your-record-to-your-doctor",
    title: "Send your record to your doctor",
    summary:
      "Send the summary yourself from your email app, or make a doctor link in Privacy settings.",
    steps: [
      {
        title: "Open Mail my doc",
        text: "Go to Record, then Send my record to my doctor.",
        frame: {
          title: "Send my record to my doctor",
          lines: ["Choose your doctor", "Summary preview", "Open my email app"],
        },
      },
      {
        title: "Check what is sent",
        text: "Choose a doctor from your response team, or type a name and email address. The preview is the handover summary built at that moment. Only what is shown is sent; nothing is sent automatically.",
      },
      {
        title: "Send it yourself",
        text: "Tap Open my email app, then press Send there. Or use Copy the summary or Download as a file. Pronoia does not send email.",
      },
      {
        title: "Or make a doctor link",
        text: "Go to Settings, Privacy and sharing, Doctor links. Two-step verification must be on. Give the doctor the link and the 3+3 doctor code; it works once for 15 minutes.",
      },
      {
        title: "Keep your record up to date",
        text: "Open Record and check your body, essentials, medicines and conditions are current. If a doctor uses the request page, their request appears in Doctor requests.",
      },
    ],
    link: { href: "/app/record/mail", label: "Open Mail my doc" },
    relatedLinks: [
      { href: "/app/settings/privacy#doctor-links", label: "Open Doctor links" },
      { href: "/doctor/request", label: "Open the doctor request page" },
    ],
  },
];

export function getHowToGuide(key: string): HowToGuide | null {
  return HOW_TO_GUIDES.find((guide) => guide.key === key) ?? null;
}
