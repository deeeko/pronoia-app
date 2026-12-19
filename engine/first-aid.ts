export type FirstAidAnswer = "yes" | "no" | "not_sure";

export type FirstAidQuestionId = "awake" | "breathing" | "bleeding" | "multiple";

export type FirstAidAnswers = Partial<Record<FirstAidQuestionId, FirstAidAnswer>>;

export const FIRST_AID_ANSWERS: readonly FirstAidAnswer[] = ["yes", "no", "not_sure"];

export const ANSWER_LABELS: Record<FirstAidAnswer, string> = {
  yes: "Yes",
  no: "No",
  not_sure: "Not sure",
};

export const FIRST_AID_QUESTIONS: { id: FirstAidQuestionId; question: string }[] = [
  { id: "awake", question: "Is the person awake?" },
  { id: "breathing", question: "Are they breathing normally?" },
  { id: "bleeding", question: "Are they bleeding badly?" },
  { id: "multiple", question: "Is there more than one person hurt?" },
];

export type FirstAidOutcomeId = "cpr" | "recovery" | "bleeding" | "watch";

export type FirstAidOutcome = {
  id: FirstAidOutcomeId;
  title: string;
  steps: string[];
  note?: string;
};

export const FIRST_AID_OUTCOMES: Record<FirstAidOutcomeId, FirstAidOutcome> = {
  cpr: {
    id: "cpr",
    title: "CPR",
    steps: [
      "Call for an ambulance and put the phone on speaker.",
      "Lay them flat on their back on a firm surface.",
      "Push hard and fast in the centre of the chest, 100 to 120 times a minute.",
      "Keep going until help arrives or they breathe normally again.",
    ],
  },
  recovery: {
    id: "recovery",
    title: "Recovery position",
    steps: [
      "Call for an ambulance and put the phone on speaker.",
      "Kneel beside them and roll them onto their side.",
      "Tilt their head back a little so they can breathe.",
      "Stay with them and check their breathing until help arrives.",
    ],
  },
  bleeding: {
    id: "bleeding",
    title: "Stop the bleeding",
    steps: [
      "Call for an ambulance and put the phone on speaker.",
      "Press firmly on the wound with a clean cloth or your hand.",
      "Keep pressing without letting go.",
      "If blood soaks through, add another cloth on top and keep pressing.",
    ],
  },
  watch: {
    id: "watch",
    title: "Stay with them and watch",
    steps: [
      "Call for an ambulance if you are worried.",
      "Stay with them and keep them still.",
      "Check they are awake and breathing normally.",
      "If they get worse, call an ambulance now.",
    ],
  },
};

export const FIRST_AID_CALL_NOTE = "The call-taker's instructions come first.";

export const MULTIPLE_PEOPLE_NOTE =
  "More than one person is hurt. Ask someone else to call for more help.";

export function chooseFirstAidOutcome(answers: FirstAidAnswers): FirstAidOutcome {
  let outcome: FirstAidOutcome;

  if (answers.breathing === "no") {
    outcome = FIRST_AID_OUTCOMES.cpr;
  } else if (answers.awake === "no" || answers.awake === "not_sure") {
    outcome = FIRST_AID_OUTCOMES.recovery;
  } else if (answers.bleeding === "yes") {
    outcome = FIRST_AID_OUTCOMES.bleeding;
  } else {
    outcome = FIRST_AID_OUTCOMES.watch;
  }

  if (answers.multiple === "yes") {
    return { ...outcome, note: MULTIPLE_PEOPLE_NOTE };
  }
  return outcome;
}
