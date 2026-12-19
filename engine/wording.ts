import {
  chooseFirstAidOutcome,
  type FirstAidAnswers,
  type FirstAidOutcome,
  type FirstAidOutcomeId,
  type FirstAidQuestionId,
} from "./first-aid";

export type WhoIsHurt = "me" | "with_pronoia" | "someone_else";

export type EmergencyTileKey =
  | "bleeding"
  | "burn"
  | "choking"
  | "chest_pain"
  | "fall"
  | "road_crash"
  | "allergic_reaction"
  | "seizure"
  | "breathing_difficulty"
  | "fainting"
  | "poisoning"
  | "broken_bone";

export type EmergencyUrgencyLevel = "dire" | "urgent" | "soon" | "self-care";

function pick(who: WhoIsHurt, second: string, third: string): string {
  return who === "me" ? second : third;
}

export function firstAidQuestionText(id: FirstAidQuestionId, who: WhoIsHurt): string {
  switch (id) {
    case "awake":
      return pick(who, "Are you awake?", "Is the person awake?");
    case "breathing":
      return pick(who, "Are you breathing normally?", "Are they breathing normally?");
    case "bleeding":
      return pick(who, "Are you bleeding badly?", "Are they bleeding badly?");
    case "multiple":
      return pick(who, "Is anyone else hurt?", "Is there more than one person hurt?");
  }
}

export function tileQuestionText(tile: EmergencyTileKey, who: WhoIsHurt): string {
  switch (tile) {
    case "bleeding":
      return pick(
        who,
        "Is your blood spurting or soaking through cloth?",
        "Is the blood spurting or soaking through cloth?",
      );
    case "burn":
      return pick(who, "Is the burn bigger than your hand?", "Is the burn bigger than their hand?");
    case "choking":
      return pick(who, "Can you speak or cough?", "Can they speak or cough?");
    case "chest_pain":
      return pick(who, "Are you sweating or pale?", "Are they sweating or pale?");
    case "fall":
      return pick(who, "Did you hit your head?", "Did they hit their head?");
    case "road_crash":
      return pick(who, "Are you trapped in the vehicle?", "Are they trapped in the vehicle?");
    case "allergic_reaction":
      return pick(
        who,
        "Is your face, lips or throat swelling?",
        "Is their face, lips or throat swelling?",
      );
    case "seizure":
      return pick(
        who,
        "Has your seizure lasted more than five minutes?",
        "Has the seizure lasted more than five minutes?",
      );
    case "breathing_difficulty":
      return pick(who, "Can you speak in full sentences?", "Can they speak in full sentences?");
    case "fainting":
      return pick(
        who,
        "Did you faint during exercise or with chest pain?",
        "Did they faint during exercise or with chest pain?",
      );
    case "poisoning":
      return pick(who, "Are you drowsy or confused?", "Are they drowsy or confused?");
    case "broken_bone":
      return pick(
        who,
        "Is the bone sticking out through your skin?",
        "Is the bone sticking out through their skin?",
      );
  }
}

export type UrgencyReasonKey =
  | "not_breathing"
  | "choking_cannot_speak"
  | "chest_pain_sweating"
  | "severe_allergic_reaction"
  | "heavy_bleeding"
  | "unresponsive"
  | "seizure_long"
  | "severe_breathing_difficulty"
  | "fainted_exercise"
  | "drowsy_poisoning"
  | "unsure_awake"
  | "unsure_breathing"
  | "unsure_bleeding"
  | "multiple_people"
  | "chest_pain"
  | "breathing_difficulty"
  | "choking_can_speak"
  | "allergic_reaction"
  | "seizure"
  | "poisoning"
  | "road_crash"
  | "broken_bone"
  | "fainting"
  | "fall_head"
  | "burn_large"
  | "bleeding_not_sure"
  | "fall_no_head"
  | "unknown"
  | "small_burn"
  | "minor_bleeding";

export function urgencyReasonText(key: UrgencyReasonKey, who: WhoIsHurt): string {
  switch (key) {
    case "not_breathing":
      return pick(who, "You are not breathing.", "They are not breathing.");
    case "choking_cannot_speak":
      return pick(
        who,
        "You are choking and cannot speak.",
        "They are choking and cannot speak.",
      );
    case "chest_pain_sweating":
      return pick(
        who,
        "You have chest pain with sweating.",
        "They have chest pain with sweating.",
      );
    case "severe_allergic_reaction":
      return pick(
        who,
        "You have a severe allergic reaction.",
        "They have a severe allergic reaction.",
      );
    case "heavy_bleeding":
      return pick(who, "You have heavy bleeding.", "They have heavy bleeding.");
    case "unresponsive":
      return pick(who, "You are unresponsive.", "They are unresponsive.");
    case "seizure_long":
      return pick(
        who,
        "Your seizure has lasted more than five minutes.",
        "Their seizure has lasted more than five minutes.",
      );
    case "severe_breathing_difficulty":
      return pick(
        who,
        "You have severe breathing difficulty.",
        "They have severe breathing difficulty.",
      );
    case "fainted_exercise":
      return pick(
        who,
        "You fainted during exercise or with chest pain.",
        "They fainted during exercise or with chest pain.",
      );
    case "drowsy_poisoning":
      return pick(
        who,
        "You are drowsy or confused after poisoning.",
        "They are drowsy or confused after poisoning.",
      );
    case "unsure_awake":
      return pick(who, "Not sure if you are awake.", "Not sure if they are awake.");
    case "unsure_breathing":
      return pick(
        who,
        "Not sure if you are breathing normally.",
        "Not sure if they are breathing normally.",
      );
    case "unsure_bleeding":
      return pick(
        who,
        "Not sure how badly you are bleeding.",
        "Not sure how badly they are bleeding.",
      );
    case "multiple_people":
      return pick(who, "Someone else is hurt too.", "More than one person is hurt.");
    case "chest_pain":
      return pick(who, "You have chest pain.", "They have chest pain.");
    case "breathing_difficulty":
      return pick(who, "You have breathing difficulty.", "They have breathing difficulty.");
    case "choking_can_speak":
      return pick(
        who,
        "You are choking, but you can speak or cough.",
        "They are choking, but they can speak or cough.",
      );
    case "allergic_reaction":
      return pick(who, "You have an allergic reaction.", "They have an allergic reaction.");
    case "seizure":
      return pick(who, "You have had a seizure.", "They have had a seizure.");
    case "poisoning":
      return pick(who, "You may have poisoning.", "They may have poisoning.");
    case "road_crash":
      return pick(who, "You were in a road crash.", "They were in a road crash.");
    case "broken_bone":
      return pick(who, "You may have a broken bone.", "They may have a broken bone.");
    case "fainting":
      return pick(who, "You fainted.", "They fainted.");
    case "fall_head":
      return pick(
        who,
        "You fell and may have a head injury.",
        "They fell and may have a head injury.",
      );
    case "burn_large":
      return pick(
        who,
        "Your burn is larger than your hand.",
        "Their burn is larger than their hand.",
      );
    case "bleeding_not_sure":
      return pick(
        who,
        "You are bleeding, but not sure how bad.",
        "They are bleeding, but not sure how bad.",
      );
    case "fall_no_head":
      return pick(
        who,
        "You fell, but did not hit your head.",
        "They fell, but did not hit their head.",
      );
    case "unknown":
      return "Not sure what happened.";
    case "small_burn":
      return pick(who, "You have a small burn.", "They have a small burn.");
    case "minor_bleeding":
      return pick(who, "You have minor bleeding.", "They have minor bleeding.");
  }
}

export function emergencyUrgencyNext(level: EmergencyUrgencyLevel, who: WhoIsHurt): string {
  switch (level) {
    case "dire":
      return "Call for help now. Stay on the line and follow the call-taker's instructions.";
    case "urgent":
      return pick(
        who,
        "Call for help now or go to the nearest emergency department.",
        "Call for help now or take them to the nearest emergency department.",
      );
    case "soon":
      return pick(
        who,
        "See a doctor or clinic within a day. Call for help if anything gets worse.",
        "Take them to a doctor or clinic within a day. Call for help if anything gets worse.",
      );
    case "self-care":
      return pick(
        who,
        "Rest and watch. Call for help if anything gets worse.",
        "Help them rest and watch. Call for help if anything gets worse.",
      );
  }
}

const FIRST_AID_TEXT: Record<
  "me" | "other",
  Record<FirstAidOutcomeId, { title: string; steps: readonly string[] }>
> = {
  me: {
    cpr: {
      title: "CPR",
      steps: [
        "Call for an ambulance and put the phone on speaker.",
        "Lie flat on your back on a firm surface.",
        "If someone is with you, ask them to push hard and fast in the centre of your chest, 100 to 120 times a minute.",
        "Keep going until help arrives or you breathe normally again.",
      ],
    },
    recovery: {
      title: "Recovery position",
      steps: [
        "Call for an ambulance and put the phone on speaker.",
        "Lie on your side.",
        "Tilt your head back a little so you can breathe.",
        "Stay on your side until help arrives.",
      ],
    },
    bleeding: {
      title: "Stop the bleeding",
      steps: [
        "Call for an ambulance and put the phone on speaker.",
        "If you can, press firmly on the wound with a clean cloth or your hand.",
        "Keep pressing without letting go.",
        "If blood soaks through, add another cloth on top and keep pressing.",
      ],
    },
    watch: {
      title: "Stay calm and watch",
      steps: [
        "Call for an ambulance if you are worried.",
        "Stay still and keep calm.",
        "Check that you are awake and breathing normally.",
        "If you get worse, call an ambulance now.",
      ],
    },
  },
  other: {
    cpr: {
      title: "CPR",
      steps: [
        "Call for an ambulance and put the phone on speaker.",
        "Lay them flat on their back on a firm surface.",
        "Push hard and fast in the centre of the chest, 100 to 120 times a minute.",
        "Keep going until help arrives or they breathe normally again.",
      ],
    },
    recovery: {
      title: "Recovery position",
      steps: [
        "Call for an ambulance and put the phone on speaker.",
        "Kneel beside them and roll them onto their side.",
        "Tilt their head back a little so they can breathe.",
        "Stay with them and check their breathing until help arrives.",
      ],
    },
    bleeding: {
      title: "Stop the bleeding",
      steps: [
        "Call for an ambulance and put the phone on speaker.",
        "Press firmly on the wound with a clean cloth or your hand.",
        "Keep pressing without letting go.",
        "If blood soaks through, add another cloth on top and keep pressing.",
      ],
    },
    watch: {
      title: "Stay with them and watch",
      steps: [
        "Call for an ambulance if you are worried.",
        "Stay with them and keep them still.",
        "Check they are awake and breathing normally.",
        "If they get worse, call an ambulance now.",
      ],
    },
  },
};

export function multiplePeopleNote(who: WhoIsHurt): string {
  return pick(
    who,
    "Someone else is hurt too. Ask someone else to call for more help.",
    "More than one person is hurt. Ask someone else to call for more help.",
  );
}

export function firstAidOutcomeFor(answers: FirstAidAnswers, who: WhoIsHurt): FirstAidOutcome {
  const outcome = chooseFirstAidOutcome(answers);
  const text = FIRST_AID_TEXT[who === "me" ? "me" : "other"][outcome.id];
  return {
    id: outcome.id,
    title: text.title,
    steps: [...text.steps],
    ...(answers.multiple === "yes" ? { note: multiplePeopleNote(who) } : {}),
  };
}

export type RecordWarningKey =
  | "blood_thinner"
  | "severe_allergy"
  | "pregnant"
  | "asthma"
  | "epilepsy"
  | "heart_condition";

export function recordWarningText(
  key: RecordWarningKey,
  who: WhoIsHurt,
  detail = "",
): string {
  switch (key) {
    case "blood_thinner":
      return pick(
        who,
        "From your record: you take a blood thinner, so bleeding may be harder to stop.",
        "From the record: takes a blood thinner, so bleeding may be harder to stop.",
      );
    case "severe_allergy":
      return pick(
        who,
        `From your record: you have a severe allergy to ${detail}, so a reaction may get worse fast.`,
        `From the record: has a severe allergy to ${detail}, so a reaction may get worse fast.`,
      );
    case "pregnant":
      return pick(
        who,
        "From your record: you are pregnant. Tell the call-taker.",
        "From the record: pregnant. Tell the call-taker.",
      );
    case "asthma":
      return pick(
        who,
        "From your record: you have asthma, so breathing trouble may be worse.",
        "From the record: has asthma, so breathing trouble may be worse.",
      );
    case "epilepsy":
      return pick(
        who,
        "From your record: you have epilepsy, so a seizure may be expected.",
        "From the record: has epilepsy, so a seizure may be expected.",
      );
    case "heart_condition":
      return pick(
        who,
        "From your record: you have a heart condition, so chest pain may be serious.",
        "From the record: has a heart condition, so chest pain may be serious.",
      );
  }
}

export function callTakerWhoLine(who: WhoIsHurt): string {
  if (who === "me") return "I am hurt.";
  if (who === "with_pronoia") return "Someone with a Pronoia card is hurt.";
  return "Someone else is hurt.";
}

export function breathingHeading(who: WhoIsHurt): string {
  return pick(who, "Count your breathing", "Count their breathing");
}

export function breathingTapInstruction(who: WhoIsHurt): string {
  return pick(who, "Tap once for each breath you take", "Tap once for each breath you see");
}

export function breathingReadyText(who: WhoIsHurt): string {
  return `${breathingTapInstruction(who)}. Keep going for 15 seconds.`;
}

export type BreathingTextStatus = "incomplete" | "none" | "slow" | "normal" | "fast";

export function breathingResultText(
  status: BreathingTextStatus,
  who: WhoIsHurt,
): { headline: string; message: string } {
  switch (status) {
    case "incomplete":
      return {
        headline: "Keep going for the full 15 seconds.",
        message: "Finish the count to work out breaths per minute.",
      };
    case "none":
      return {
        headline: pick(who, "No breaths counted.", "No breaths seen."),
        message: "Call for help now and follow the call-taker.",
      };
    case "slow":
      return {
        headline: pick(who, "Your breathing is very slow.", "Breathing is very slow."),
        message: "Call for help now and follow the call-taker.",
      };
    case "fast":
      return {
        headline: pick(who, "Your breathing is very fast.", "Breathing is very fast."),
        message: "Call for help now and follow the call-taker.",
      };
    case "normal":
      return {
        headline: pick(
          who,
          "Your breathing looks normal for now.",
          "Breathing looks normal for now.",
        ),
        message: "Keep watching.",
      };
  }
}

export function gettingWorseLabel(who: WhoIsHurt): string {
  return pick(who, "I'm getting worse", "It's getting worse");
}

export function checkNowLabel(who: WhoIsHurt): string {
  return pick(who, "How are you now?", "How are they now?");
}

export function gettingWorseNote(who: WhoIsHurt): string {
  return pick(who, "You said you are getting worse.", "You said it is getting worse.");
}

export function nowWorseNote(who: WhoIsHurt): string {
  return pick(who, "Your answers are worse now.", "Their answers are worse now.");
}

export function crisisDangerLine(who: WhoIsHurt, localNumber: string): string {
  return pick(
    who,
    `If you are in danger, call ${localNumber}.`,
    `If someone is in immediate danger, call ${localNumber}.`,
  );
}

export function crisisNotMeLabel(who: WhoIsHurt): string {
  return pick(who, "This is not about me", "This is not about them");
}
