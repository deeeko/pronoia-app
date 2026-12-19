import test from "node:test";
import assert from "node:assert/strict";
import {
  EMERGENCY_TILES,
  RULE_SET_REVIEWED,
  RULE_SET_VERSION,
  callTakerReadout,
  careClock,
  checkCrisis,
  checkKeywords,
  getEmergencyUrgency,
  questionsForEmergency,
  recordWarnings,
  type EmergencyAnswers,
  type EmergencyRecord,
  type EmergencyTileKey,
  type EmergencyUrgencyLevel,
} from "./emergency";
import {
  breathingHeading,
  breathingResultText,
  breathingTapInstruction,
  checkNowLabel,
  crisisDangerLine,
  emergencyUrgencyNext,
  firstAidOutcomeFor,
  firstAidQuestionText,
  gettingWorseLabel,
  gettingWorseNote,
  nowWorseNote,
  recordWarningText,
  tileQuestionText,
  urgencyReasonText,
  type RecordWarningKey,
  type UrgencyReasonKey,
  type WhoIsHurt,
} from "./wording";

test("the 12 tiles are in the brief's order", () => {
  assert.deepEqual(
    EMERGENCY_TILES.map((tile) => tile.key),
    [
      "bleeding",
      "burn",
      "choking",
      "chest_pain",
      "fall",
      "road_crash",
      "allergic_reaction",
      "seizure",
      "breathing_difficulty",
      "fainting",
      "poisoning",
      "broken_bone",
    ],
  );
  assert.equal(EMERGENCY_TILES.length, 12);
  for (const tile of EMERGENCY_TILES) {
    assert.ok(tile.label.length > 0);
    assert.ok(tile.icon);
  }
});

test("keyword check finds words with exact positions", () => {
  const text = "There is bleeding from a cut on my arm.";
  const hits = checkKeywords(text);
  const bleeding = hits.find((hit) => hit.tile === "bleeding");
  assert.ok(bleeding);
  assert.deepEqual(
    bleeding.matches.map((match) => match.word),
    ["bleeding", "cut"],
  );
  for (const match of bleeding.matches) {
    assert.equal(text.slice(match.start, match.end), match.word);
  }
});

test("keyword check is case-insensitive, whole-word and handles plurals and possessives", () => {
  const text = "CHEST PAINS and pressure in my chest. Allergy's reaction, burns and cuts.";
  const hits = checkKeywords(text);
  assert.ok(hits.some((hit) => hit.tile === "chest_pain"));
  const chest = hits.find((hit) => hit.tile === "chest_pain");
  assert.deepEqual(
    chest?.matches.map((match) => match.word),
    ["CHEST PAINS", "pressure in my chest"],
  );
  assert.ok(hits.some((hit) => hit.tile === "allergic_reaction"));
  assert.ok(hits.some((hit) => hit.tile === "burn"));
  assert.ok(hits.some((hit) => hit.tile === "bleeding"));

  const none = checkKeywords("I feel fine, scuttlebutt.");
  assert.deepEqual(none, []);
});

test("keyword check does not guess from partial words", () => {
  assert.deepEqual(checkKeywords("The scuttlebutt is bloody."), []);
});

test("questions use subject-aware first-aid wording and stay between 3 and 5", () => {
  const base = questionsForEmergency({ who: "me", tiles: [] });
  assert.deepEqual(
    base.map((item) => item.id),
    ["awake", "breathing", "bleeding"],
  );
  assert.equal(base[0].question, "Are you awake?");
  assert.equal(base[1].question, "Are you breathing normally?");
  assert.equal(base[2].question, "Are you bleeding badly?");

  const meWithTiles = questionsForEmergency({ who: "me", tiles: ["chest_pain"] });
  assert.deepEqual(
    meWithTiles.map((item) => item.id),
    ["awake", "breathing", "bleeding", "chest_sweating"],
  );
  assert.equal(meWithTiles[3].question, "Are you sweating or pale?");

  const meWithFall = questionsForEmergency({ who: "me", tiles: ["fall"] });
  assert.equal(
    meWithFall.find((item) => item.id === "multiple")?.question,
    "Is anyone else hurt?",
  );

  const other = questionsForEmergency({
    who: "someone_else",
    tiles: ["allergic_reaction"],
  });
  assert.equal(other.length, 5);
  assert.ok(other.some((item) => item.id === "multiple"));
  assert.equal(other[4].id, "allergy_swelling");
  assert.equal(
    other.find((item) => item.id === "multiple")?.question,
    "Is there more than one person hurt?",
  );
  assert.equal(other[0].question, "Is the person awake?");

  const manyTiles: EmergencyTileKey[] = [
    "bleeding",
    "burn",
    "choking",
    "chest_pain",
    "fall",
  ];
  const capped = questionsForEmergency({ who: "me", tiles: manyTiles });
  assert.equal(capped.length, 5);
});

test("dire situations always come out top", () => {
  const direCases: {
    name: string;
    tiles: EmergencyTileKey[];
    answers: Record<string, "yes" | "no" | "not_sure">;
  }[] = [
    { name: "not breathing", tiles: [], answers: { breathing: "no" } },
    {
      name: "choking and cannot speak",
      tiles: ["choking"],
      answers: { choking_speak: "no" },
    },
    {
      name: "chest pain with sweating",
      tiles: ["chest_pain"],
      answers: { chest_sweating: "yes" },
    },
    {
      name: "severe allergic reaction",
      tiles: ["allergic_reaction"],
      answers: { allergy_swelling: "yes" },
    },
    { name: "heavy bleeding", tiles: ["bleeding"], answers: { bleeding: "yes" } },
    { name: "unresponsive", tiles: [], answers: { awake: "no" } },
  ];

  for (const item of direCases) {
    const result = getEmergencyUrgency({
      who: "me",
      tiles: item.tiles,
      answers: item.answers,
    });
    assert.equal(result.level, "dire", item.name);
    assert.ok(result.reason.length > 0);
    assert.ok(result.next.length > 0);
  }

  const both = getEmergencyUrgency({
    who: "me",
    tiles: ["chest_pain"],
    answers: { chest_sweating: "yes", multiple: "yes", awake: "not_sure" },
  });
  assert.equal(both.level, "dire");
});

test("urgent, soon and self-care levels follow the fixed rules", () => {
  const urgent = getEmergencyUrgency({
    who: "me",
    tiles: ["chest_pain"],
    answers: { awake: "yes", breathing: "yes", bleeding: "no", chest_sweating: "no" },
  });
  assert.equal(urgent.level, "urgent");

  const soon = getEmergencyUrgency({
    who: "me",
    tiles: ["fall"],
    answers: { awake: "yes", breathing: "yes", bleeding: "no", fall_head: "no" },
  });
  assert.equal(soon.level, "soon");

  const selfCare = getEmergencyUrgency({
    who: "me",
    tiles: ["burn"],
    answers: { awake: "yes", breathing: "yes", bleeding: "no", burn_large: "no" },
  });
  assert.equal(selfCare.level, "self-care");

  const otherSelfCare = getEmergencyUrgency({
    who: "someone_else",
    tiles: ["burn"],
    answers: { awake: "yes", breathing: "yes", bleeding: "no", burn_large: "no" },
  });
  assert.equal(otherSelfCare.level, "soon");
});

const CLINICAL_SCENARIOS: {
  name: string;
  text: string;
  answers: EmergencyAnswers;
  expected: EmergencyUrgencyLevel;
}[] = [
  { name: "chest pain", text: "I have chest pain", answers: {}, expected: "urgent" },
  {
    name: "chest pain with sweating",
    text: "I have chest pain and I am sweating",
    answers: { chest_sweating: "yes" },
    expected: "dire",
  },
  {
    name: "breathing difficulty",
    text: "I have difficulty breathing",
    answers: {},
    expected: "urgent",
  },
  {
    name: "severe breathing difficulty",
    text: "I have difficulty breathing",
    answers: { breathing_sentences: "no" },
    expected: "dire",
  },
  { name: "choking", text: "I am choking", answers: {}, expected: "urgent" },
  {
    name: "choking and cannot speak",
    text: "I am choking",
    answers: { choking_speak: "no" },
    expected: "dire",
  },
  {
    name: "choking, not sure if they can speak",
    text: "I am choking",
    answers: { choking_speak: "not_sure" },
    expected: "dire",
  },
  {
    name: "allergic reaction",
    text: "I have a severe allergic reaction",
    answers: {},
    expected: "urgent",
  },
  {
    name: "severe allergic reaction",
    text: "I have a severe allergic reaction",
    answers: { allergy_swelling: "yes" },
    expected: "dire",
  },
  {
    name: "heavy bleeding",
    text: "There is heavy bleeding",
    answers: { bleeding: "yes" },
    expected: "dire",
  },
  {
    name: "bleeding, not sure how bad",
    text: "I am bleeding",
    answers: { bleeding: "not_sure" },
    expected: "urgent",
  },
  {
    name: "unresponsive",
    text: "The person is unresponsive",
    answers: { awake: "no" },
    expected: "dire",
  },
  {
    name: "seizure",
    text: "He is having a seizure",
    answers: {},
    expected: "urgent",
  },
  {
    name: "seizure over 5 minutes",
    text: "He is having a seizure",
    answers: { seizure_long: "yes" },
    expected: "dire",
  },
  {
    name: "seizure that stopped",
    text: "He is having a seizure",
    answers: { seizure_long: "no" },
    expected: "urgent",
  },
  {
    name: "fainting during exercise",
    text: "I fainted during exercise",
    answers: { faint_exercise: "yes" },
    expected: "dire",
  },
  {
    name: "fainting",
    text: "I fainted during exercise",
    answers: {},
    expected: "urgent",
  },
  {
    name: "drowsy after poisoning",
    text: "I took too many tablets and feel drowsy",
    answers: { poison_drowsy: "yes" },
    expected: "dire",
  },
  {
    name: "poisoning",
    text: "I took too many tablets and feel drowsy",
    answers: {},
    expected: "urgent",
  },
  {
    name: "road crash",
    text: "There was a road crash",
    answers: {},
    expected: "urgent",
  },
  {
    name: "road crash with more than one person",
    text: "There was a car crash",
    answers: { multiple: "yes" },
    expected: "urgent",
  },
  {
    name: "fall with head injury",
    text: "I fell and hit my head",
    answers: { fall_head: "yes" },
    expected: "urgent",
  },
  {
    name: "fall without head injury",
    text: "I fell and hit my head",
    answers: { fall_head: "no" },
    expected: "soon",
  },
  {
    name: "large burn",
    text: "I have a burn",
    answers: { burn_large: "yes" },
    expected: "urgent",
  },
  {
    name: "small burn",
    text: "I have a small burn",
    answers: { burn_large: "no" },
    expected: "self-care",
  },
  {
    name: "minor bleeding",
    text: "I have a cut that is bleeding a little",
    answers: { bleeding: "no", bleeding_spurting: "no" },
    expected: "self-care",
  },
  {
    name: "broken bone",
    text: "I have a broken arm",
    answers: {},
    expected: "urgent",
  },
  {
    name: "not sure what happened",
    text: "I don't know what happened",
    answers: {},
    expected: "soon",
  },
];

test("clinical scenario table maps text and answers to the expected urgency level", () => {
  assert.equal(RULE_SET_VERSION, "1");
  assert.equal(RULE_SET_REVIEWED, "2026-12-18");
  assert.ok(CLINICAL_SCENARIOS.length >= 25);

  for (const scenario of CLINICAL_SCENARIOS) {
    const tiles = checkKeywords(scenario.text).map((hit) => hit.tile);
    const result = getEmergencyUrgency({
      who: "me",
      tiles,
      answers: scenario.answers,
    });
    assert.equal(result.level, scenario.expected, scenario.name);
  }
});

test("Pidgin, slang and typo keywords map to the right tile without guessing", () => {
  const expectations: [string, EmergencyTileKey][] = [
    ["dey bleed", "bleeding"],
    ["blood dey come", "bleeding"],
    ["no dey breathe", "choking"],
    ["chokin", "choking"],
    ["e faint", "fainting"],
    ["e don fall", "fall"],
    ["belly pain", "chest_pain"],
    ["chest dey pain", "chest_pain"],
    ["face swell", "allergic_reaction"],
    ["lips swell", "allergic_reaction"],
    ["e swell", "allergic_reaction"],
    ["e dey shake", "seizure"],
    ["breathin", "breathing_difficulty"],
    ["brething", "breathing_difficulty"],
    ["poisonin", "poisoning"],
    ["bone don break", "broken_bone"],
    ["chestpain", "chest_pain"],
  ];

  for (const [text, tile] of expectations) {
    const hits = checkKeywords(text);
    assert.ok(
      hits.some((hit) => hit.tile === tile),
      `${text} should map to ${tile}`,
    );
  }

  assert.deepEqual(checkKeywords("I swell with pride."), []);
  assert.deepEqual(checkKeywords("My belly is full."), []);
  assert.deepEqual(checkKeywords("The bell rang."), []);
  assert.deepEqual(checkKeywords("I feel fine and the scuttlebutt is harmless."), []);
});

test("not sure answers are not treated as safe", () => {
  const unsure = getEmergencyUrgency({
    who: "me",
    tiles: [],
    answers: { awake: "yes", breathing: "not_sure", bleeding: "no" },
  });
  assert.equal(unsure.level, "urgent");

  const unsureChoking = getEmergencyUrgency({
    who: "me",
    tiles: ["choking"],
    answers: { awake: "yes", breathing: "yes", bleeding: "no", choking_speak: "not_sure" },
  });
  assert.equal(unsureChoking.level, "dire");
});

const RECORD: EmergencyRecord = {
  medications: ["Warfarin"],
  allergies: [{ substance: "Penicillin", severity: "severe" }],
  conditions: ["Asthma"],
  pregnancy: "yes",
};

test("record warnings follow fixed rules only and match who is hurt", () => {
  const bleedingWarnings = recordWarnings(RECORD, {
    who: "me",
    tiles: ["bleeding"],
    outcome: "bleeding",
  });
  assert.ok(
    bleedingWarnings.includes(
      "From your record: you take a blood thinner, so bleeding may be harder to stop.",
    ),
  );
  assert.ok(bleedingWarnings.includes("From your record: you are pregnant. Tell the call-taker."));

  const allergyWarnings = recordWarnings(RECORD, {
    who: "me",
    tiles: ["allergic_reaction"],
    outcome: "watch",
  });
  assert.ok(
    allergyWarnings.some((line) =>
      line.startsWith("From your record: you have a severe allergy to Penicillin"),
    ),
  );

  const asthmaWarnings = recordWarnings(RECORD, {
    who: "me",
    tiles: ["breathing_difficulty"],
    outcome: "watch",
  });
  assert.ok(
    asthmaWarnings.includes(
      "From your record: you have asthma, so breathing trouble may be worse.",
    ),
  );

  const someoneElse = recordWarnings(RECORD, {
    who: "someone_else",
    tiles: ["bleeding"],
    outcome: "bleeding",
  });
  assert.ok(
    someoneElse.includes(
      "From the record: takes a blood thinner, so bleeding may be harder to stop.",
    ),
  );
  assert.ok(someoneElse.includes("From the record: pregnant. Tell the call-taker."));

  const withPronoia = recordWarnings(RECORD, {
    who: "with_pronoia",
    tiles: ["bleeding"],
    outcome: "bleeding",
  });
  assert.deepEqual(withPronoia, someoneElse);

  const noRecord = recordWarnings(null, {
    who: "me",
    tiles: ["bleeding"],
    outcome: "bleeding",
  });
  assert.deepEqual(noRecord, []);
});

test("call-taker read-out says who, what, where, landmark and the number", () => {
  const readout = callTakerReadout({
    who: "me",
    tiles: ["bleeding", "chest_pain"],
    location: "12 Marina Road, Lagos",
    landmark: "near the blue gate",
    country: "Nigeria",
    localNumber: "112",
  });
  assert.ok(readout.startsWith("I am hurt."));
  assert.ok(readout.includes("What happened: bleeding, chest pain."));
  assert.ok(readout.includes("Where: 12 Marina Road, Lagos."));
  assert.ok(readout.includes("Landmark: near the blue gate."));
  assert.ok(readout.includes("Country: Nigeria."));
  assert.ok(readout.endsWith("Emergency number: 112."));

  const bare = callTakerReadout({
    who: "someone_else",
    tiles: [],
    location: null,
    landmark: null,
    country: null,
    localNumber: "911",
  });
  assert.ok(bare.startsWith("Someone else is hurt."));
  assert.ok(bare.includes("What happened: not sure what happened."));
  assert.ok(bare.includes("Where: not known yet."));
  assert.ok(bare.endsWith("Emergency number: 911."));
});

test("wording helper covers every question, reason and step for all three who values", () => {
  const whos: WhoIsHurt[] = ["me", "with_pronoia", "someone_else"];

  for (const who of whos) {
    const third = who !== "me";
    assert.equal(firstAidQuestionText("awake", who), third ? "Is the person awake?" : "Are you awake?");
    assert.equal(
      firstAidQuestionText("breathing", who),
      third ? "Are they breathing normally?" : "Are you breathing normally?",
    );
    assert.equal(
      firstAidQuestionText("bleeding", who),
      third ? "Are they bleeding badly?" : "Are you bleeding badly?",
    );
    assert.equal(
      firstAidQuestionText("multiple", who),
      third ? "Is there more than one person hurt?" : "Is anyone else hurt?",
    );
  }

  for (const tile of EMERGENCY_TILES) {
    const me = tileQuestionText(tile.key, "me");
    const third = tileQuestionText(tile.key, "someone_else");
    assert.ok(me.length > 0);
    assert.ok(third.length > 0);
    assert.notEqual(me, third, tile.key);
    assert.equal(tileQuestionText(tile.key, "with_pronoia"), third, tile.key);
  }

  const reasons: UrgencyReasonKey[] = [
    "not_breathing",
    "choking_cannot_speak",
    "chest_pain_sweating",
    "severe_allergic_reaction",
    "heavy_bleeding",
    "unresponsive",
    "seizure_long",
    "severe_breathing_difficulty",
    "fainted_exercise",
    "drowsy_poisoning",
    "unsure_awake",
    "unsure_breathing",
    "unsure_bleeding",
    "multiple_people",
    "chest_pain",
    "breathing_difficulty",
    "choking_can_speak",
    "allergic_reaction",
    "seizure",
    "poisoning",
    "road_crash",
    "broken_bone",
    "fainting",
    "fall_head",
    "burn_large",
    "bleeding_not_sure",
    "fall_no_head",
    "unknown",
    "small_burn",
    "minor_bleeding",
  ];
  for (const key of reasons) {
    const me = urgencyReasonText(key, "me");
    const third = urgencyReasonText(key, "someone_else");
    assert.ok(me.length > 0, key);
    assert.ok(third.length > 0, key);
    assert.equal(urgencyReasonText(key, "with_pronoia"), third, key);
    if (key !== "unknown") assert.notEqual(me, third, key);
  }
  assert.equal(urgencyReasonText("not_breathing", "me"), "You are not breathing.");
  assert.equal(urgencyReasonText("not_breathing", "someone_else"), "They are not breathing.");
  assert.equal(urgencyReasonText("heavy_bleeding", "me"), "You have heavy bleeding.");
  assert.equal(urgencyReasonText("heavy_bleeding", "with_pronoia"), "They have heavy bleeding.");

  for (const level of ["dire", "urgent", "soon", "self-care"] as const) {
    assert.ok(emergencyUrgencyNext(level, "me").length > 0);
    assert.equal(
      emergencyUrgencyNext(level, "with_pronoia"),
      emergencyUrgencyNext(level, "someone_else"),
    );
  }
  assert.match(emergencyUrgencyNext("urgent", "me"), /go to the nearest/);
  assert.match(emergencyUrgencyNext("urgent", "someone_else"), /take them/);

  const outcomes = {
    cpr: { breathing: "no" as const },
    recovery: { awake: "no" as const },
    bleeding: { awake: "yes" as const, breathing: "yes" as const, bleeding: "yes" as const },
    watch: { awake: "yes" as const, breathing: "yes" as const, bleeding: "no" as const },
  };
  for (const [id, answers] of Object.entries(outcomes)) {
    const me = firstAidOutcomeFor(answers, "me");
    const third = firstAidOutcomeFor(answers, "someone_else");
    assert.equal(me.id, id);
    assert.equal(third.id, id);
    assert.notDeepEqual(me.steps, third.steps, id);
    assert.deepEqual(firstAidOutcomeFor(answers, "with_pronoia").steps, third.steps, id);
  }
  assert.ok(
    firstAidOutcomeFor({ breathing: "no" }, "me").steps.includes(
      "Lie flat on your back on a firm surface.",
    ),
  );
  assert.ok(
    firstAidOutcomeFor({ breathing: "no" }, "someone_else").steps.includes(
      "Lay them flat on their back on a firm surface.",
    ),
  );
  assert.ok(
    firstAidOutcomeFor(
      { awake: "yes", breathing: "yes", bleeding: "yes" },
      "me",
    ).steps.some((step) => step.includes("If you can, press firmly on the wound")),
  );
  assert.equal(
    firstAidOutcomeFor(
      { awake: "yes", breathing: "yes", bleeding: "yes", multiple: "yes" },
      "me",
    ).note,
    "Someone else is hurt too. Ask someone else to call for more help.",
  );
  assert.equal(
    firstAidOutcomeFor(
      { awake: "yes", breathing: "yes", bleeding: "yes", multiple: "yes" },
      "someone_else",
    ).note,
    "More than one person is hurt. Ask someone else to call for more help.",
  );

  const warningKeys: RecordWarningKey[] = [
    "blood_thinner",
    "severe_allergy",
    "pregnant",
    "asthma",
    "epilepsy",
    "heart_condition",
  ];
  for (const key of warningKeys) {
    const me = recordWarningText(key, "me", "Penicillin");
    const third = recordWarningText(key, "someone_else", "Penicillin");
    assert.ok(me.startsWith("From your record:"), key);
    assert.ok(third.startsWith("From the record:"), key);
    assert.equal(recordWarningText(key, "with_pronoia", "Penicillin"), third, key);
  }
});

test("breathing, below-dire, crisis and screen labels follow who is hurt", () => {
  for (const who of ["me", "with_pronoia", "someone_else"] as const) {
    const third = who !== "me";
    assert.equal(breathingHeading(who), third ? "Count their breathing" : "Count your breathing");
    assert.equal(
      breathingTapInstruction(who),
      third ? "Tap once for each breath you see" : "Tap once for each breath you take",
    );
    assert.equal(gettingWorseLabel(who), third ? "It's getting worse" : "I'm getting worse");
    assert.equal(checkNowLabel(who), third ? "How are they now?" : "How are you now?");
    assert.equal(
      gettingWorseNote(who),
      third ? "You said it is getting worse." : "You said you are getting worse.",
    );
    assert.equal(
      nowWorseNote(who),
      third ? "Their answers are worse now." : "Your answers are worse now.",
    );
    assert.equal(
      crisisDangerLine(who, "112"),
      third ? "If someone is in immediate danger, call 112." : "If you are in danger, call 112.",
    );
    assert.equal(
      breathingResultText("slow", who).headline,
      third ? "Breathing is very slow." : "Your breathing is very slow.",
    );
    assert.equal(
      breathingResultText("fast", who).headline,
      third ? "Breathing is very fast." : "Your breathing is very fast.",
    );
    assert.equal(
      breathingResultText("none", who).headline,
      third ? "No breaths seen." : "No breaths counted.",
    );
    assert.equal(
      breathingResultText("normal", who).headline,
      third ? "Breathing looks normal for now." : "Your breathing looks normal for now.",
    );
  }
});

test("crisis keywords are fixed, whole-word and case-insensitive", () => {
  assert.ok(checkCrisis("I want to end my life."));
  assert.ok(checkCrisis("I am thinking about SUICIDE."));
  assert.ok(checkCrisis("I want to hurt myself."));
  assert.ok(checkCrisis("Someone is being abused."));
  assert.ok(checkCrisis("I was assaulted last night."));
  assert.equal(checkCrisis("I feel fine and no one is hurt."), null);
  assert.equal(checkCrisis("The scuttlebutt is harmless."), null);
  assert.equal(checkCrisis("I have a bad headache."), null);
});

test("care clock adds travel time against 60 minutes and changes wording over the hour", () => {
  const early = careClock(12, 5);
  assert.equal(early.totalMinutes, 17);
  assert.equal(early.overHour, false);
  assert.equal(early.label, "17 of 60 minutes");

  const exact = careClock(55, 5);
  assert.equal(exact.totalMinutes, 60);
  assert.equal(exact.overHour, false);
  assert.equal(exact.label, "60 of 60 minutes");

  const late = careClock(58, 5);
  assert.equal(late.totalMinutes, 63);
  assert.equal(late.overHour, true);
  assert.equal(late.label, "Past the first hour. Every minute counts.");

  const negative = careClock(-5, -2);
  assert.equal(negative.totalMinutes, 0);
  assert.equal(negative.label, "0 of 60 minutes");
});
