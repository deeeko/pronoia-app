import {
  Bed,
  Bone,
  Brain,
  Car,
  CircleAlert,
  Droplet,
  Flame,
  HeartPulse,
  PersonStanding,
  ShieldAlert,
  Skull,
  Wind,
  type LucideIcon,
} from "lucide-react";
import type { FirstAidAnswer, FirstAidOutcomeId, FirstAidQuestionId } from "./first-aid";
import {
  callTakerWhoLine,
  emergencyUrgencyNext,
  firstAidQuestionText,
  recordWarningText,
  tileQuestionText,
  urgencyReasonText,
  type EmergencyTileKey,
  type EmergencyUrgencyLevel,
  type UrgencyReasonKey,
  type WhoIsHurt,
} from "./wording";

export type {
  EmergencyTileKey,
  EmergencyUrgencyLevel,
  WhoIsHurt,
} from "./wording";

export const RULE_SET_VERSION = "1";
export const RULE_SET_REVIEWED = "2026-12-18";

export type EmergencyTile = {
  key: EmergencyTileKey;
  label: string;
  icon: LucideIcon;
};

export const EMERGENCY_TILES: EmergencyTile[] = [
  { key: "bleeding", label: "Bleeding", icon: Droplet },
  { key: "burn", label: "Burn", icon: Flame },
  { key: "choking", label: "Choking", icon: CircleAlert },
  { key: "chest_pain", label: "Chest pain", icon: HeartPulse },
  { key: "fall", label: "Fall", icon: PersonStanding },
  { key: "road_crash", label: "Road crash", icon: Car },
  { key: "allergic_reaction", label: "Allergic reaction", icon: ShieldAlert },
  { key: "seizure", label: "Seizure", icon: Brain },
  { key: "breathing_difficulty", label: "Breathing difficulty", icon: Wind },
  { key: "fainting", label: "Fainting", icon: Bed },
  { key: "poisoning", label: "Poisoning", icon: Skull },
  { key: "broken_bone", label: "Broken bone", icon: Bone },
];

export const TILE_KEYWORDS: Record<EmergencyTileKey, readonly string[]> = {
  bleeding: [
    "bleeding",
    "bleed",
    "blood",
    "cut",
    "wound",
    "gash",
    "haemorrhage",
    "hemorrhage",
    "dey bleed",
    "blood dey come",
    "blood dey flow",
    "blood dey run",
  ],
  burn: ["burn", "burning", "scald", "scalded", "flame", "fire", "boiling water", "hot water"],
  choking: [
    "choking",
    "choke",
    "choked",
    "chokin",
    "chokng",
    "chokeing",
    "gasping",
    "can't breathe",
    "cannot breathe",
    "no dey breathe",
    "stuck in throat",
    "something stuck",
    "hand at throat",
  ],
  chest_pain: [
    "chest pain",
    "pain in my chest",
    "pain in the chest",
    "chest pressure",
    "pressure in my chest",
    "pressure in the chest",
    "tight chest",
    "chest tightness",
    "tightness in my chest",
    "crushing chest",
    "chest dey pain",
    "chestpain",
    "belly pain",
  ],
  fall: [
    "fall",
    "fell",
    "fallen",
    "falling",
    "tripped",
    "slipped",
    "dropped from",
    "fall from height",
    "e don fall",
  ],
  road_crash: [
    "road crash",
    "car crash",
    "car accident",
    "crash",
    "collision",
    "hit by car",
    "hit by a car",
    "hit by bike",
    "hit by a bike",
    "motorcycle",
    "motorbike",
  ],
  allergic_reaction: [
    "allergic reaction",
    "allergy",
    "alergy",
    "allergic",
    "allergic reacton",
    "anaphylaxis",
    "anaphylactic",
    "hives",
    "swollen face",
    "swollen lips",
    "swollen tongue",
    "swollen mouth",
    "swollen throat",
    "swelling",
    "throat closing",
    "throat swelling",
    "tongue swelling",
    "face swell",
    "lips swell",
    "tongue swell",
    "mouth swell",
    "e swell",
    "swell up",
    "epipen",
  ],
  seizure: ["seizure", "fit", "convulsion", "shaking", "fitting", "epileptic", "e dey shake", "dey shake"],
  breathing_difficulty: [
    "breathing difficulty",
    "difficulty breathing",
    "trouble breathing",
    "short of breath",
    "shortness of breath",
    "wheezing",
    "wheeze",
    "breathless",
    "suffocating",
    "can't catch my breath",
    "cannot catch my breath",
    "breathin",
    "brething",
    "breathing problem",
  ],
  fainting: [
    "fainting",
    "faint",
    "fainted",
    "faintin",
    "e faint",
    "e don faint",
    "passed out",
    "passing out",
    "unconscious",
    "unresponsive",
    "collapsed",
    "collapse",
    "blacked out",
    "dizzy",
    "lightheaded",
  ],
  poisoning: [
    "poisoning",
    "poison",
    "poisoned",
    "poisonin",
    "overdose",
    "overdosin",
    "took too many",
    "too many tablets",
    "too many pills",
    "toxic",
    "chemical",
    "bleach",
    "carbon monoxide",
  ],
  broken_bone: [
    "broken bone",
    "broken arm",
    "broken leg",
    "broken wrist",
    "broken ankle",
    "fracture",
    "fractured",
    "fractur",
    "break",
    "broke",
    "bone don break",
    "snapped",
    "bone sticking out",
    "dislocated",
  ],
};

export type KeywordMatch = {
  word: string;
  start: number;
  end: number;
};

export type KeywordHit = {
  tile: EmergencyTileKey;
  matches: KeywordMatch[];
};

const WORD_CHAR = "[\\p{L}\\p{N}_]";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function keywordPattern(keyword: string): string {
  const phrase = keyword
    .split(" ")
    .map((part) => escapeRegex(part).replace(/'/g, "['’]"))
    .join("\\s+");
  return `(?<!${WORD_CHAR})${phrase}(?:s|es)?(?:['’]s|['’])?(?!${WORD_CHAR})`;
}

export function checkKeywords(text: string): KeywordHit[] {
  if (!text) return [];
  const hits: KeywordHit[] = [];

  for (const tile of EMERGENCY_TILES) {
    const found: KeywordMatch[] = [];
    for (const keyword of TILE_KEYWORDS[tile.key]) {
      const re = new RegExp(keywordPattern(keyword), "giu");
      let match: RegExpExecArray | null;
      while ((match = re.exec(text)) !== null) {
        if (match[0].length === 0) {
          re.lastIndex += 1;
          continue;
        }
        found.push({
          word: match[0],
          start: match.index,
          end: match.index + match[0].length,
        });
      }
    }

    found.sort((a, b) => a.start - b.start || b.end - a.end);
    const matches: KeywordMatch[] = [];
    let lastEnd = -1;
    for (const item of found) {
      if (item.start >= lastEnd) {
        matches.push(item);
        lastEnd = item.end;
      }
    }
    if (matches.length > 0) hits.push({ tile: tile.key, matches });
  }

  return hits;
}

export type EmergencyQuestionId =
  | FirstAidQuestionId
  | "bleeding_spurting"
  | "burn_large"
  | "choking_speak"
  | "chest_sweating"
  | "fall_head"
  | "crash_trapped"
  | "allergy_swelling"
  | "seizure_long"
  | "breathing_sentences"
  | "faint_exercise"
  | "poison_drowsy"
  | "bone_out";

export type EmergencyQuestion = {
  id: EmergencyQuestionId;
  question: string;
  tile?: EmergencyTileKey;
};

export type EmergencyAnswers = Partial<Record<EmergencyQuestionId, FirstAidAnswer>>;

const TILE_QUESTIONS: Record<
  EmergencyTileKey,
  { id: EmergencyQuestionId; tile: EmergencyTileKey }
> = {
  bleeding: { id: "bleeding_spurting", tile: "bleeding" },
  burn: { id: "burn_large", tile: "burn" },
  choking: { id: "choking_speak", tile: "choking" },
  chest_pain: { id: "chest_sweating", tile: "chest_pain" },
  fall: { id: "fall_head", tile: "fall" },
  road_crash: { id: "crash_trapped", tile: "road_crash" },
  allergic_reaction: { id: "allergy_swelling", tile: "allergic_reaction" },
  seizure: { id: "seizure_long", tile: "seizure" },
  breathing_difficulty: { id: "breathing_sentences", tile: "breathing_difficulty" },
  fainting: { id: "faint_exercise", tile: "fainting" },
  poisoning: { id: "poison_drowsy", tile: "poisoning" },
  broken_bone: { id: "bone_out", tile: "broken_bone" },
};

export function questionsForEmergency({
  who,
  tiles,
}: {
  who: WhoIsHurt;
  tiles: EmergencyTileKey[];
}): EmergencyQuestion[] {
  const questions: EmergencyQuestion[] = [
    { id: "awake", question: firstAidQuestionText("awake", who) },
    { id: "breathing", question: firstAidQuestionText("breathing", who) },
    { id: "bleeding", question: firstAidQuestionText("bleeding", who) },
  ];

  const includeMultiple =
    who !== "me" || tiles.includes("road_crash") || tiles.includes("fall");
  if (includeMultiple) {
    questions.push({ id: "multiple", question: firstAidQuestionText("multiple", who) });
  }

  const ordered = EMERGENCY_TILES.map((tile) => tile.key).filter((key) => tiles.includes(key));
  for (const key of ordered) {
    if (questions.length >= 5) break;
    const question = TILE_QUESTIONS[key];
    if (!questions.some((item) => item.id === question.id)) {
      questions.push({ ...question, question: tileQuestionText(key, who) });
    }
  }

  return questions.slice(0, 5);
}

export type EmergencyUrgencyResult = {
  level: EmergencyUrgencyLevel;
  reason: string;
  next: string;
};

function urgencyResult(
  level: EmergencyUrgencyLevel,
  reasonKey: UrgencyReasonKey,
  who: WhoIsHurt,
): EmergencyUrgencyResult {
  return {
    level,
    reason: urgencyReasonText(reasonKey, who),
    next: emergencyUrgencyNext(level, who),
  };
}

export function getEmergencyUrgency({
  who,
  tiles,
  answers,
}: {
  who: WhoIsHurt;
  tiles: EmergencyTileKey[];
  answers: EmergencyAnswers;
}): EmergencyUrgencyResult {
  const has = (tile: EmergencyTileKey) => tiles.includes(tile);

  if (answers.breathing === "no") return urgencyResult("dire", "not_breathing", who);
  if (
    has("choking") &&
    (answers.choking_speak === "no" || answers.choking_speak === "not_sure")
  ) {
    return urgencyResult("dire", "choking_cannot_speak", who);
  }
  if (has("chest_pain") && answers.chest_sweating === "yes") {
    return urgencyResult("dire", "chest_pain_sweating", who);
  }
  if (has("allergic_reaction") && answers.allergy_swelling === "yes") {
    return urgencyResult("dire", "severe_allergic_reaction", who);
  }
  if (answers.bleeding === "yes" || (has("bleeding") && answers.bleeding_spurting === "yes")) {
    return urgencyResult("dire", "heavy_bleeding", who);
  }
  if (answers.awake === "no") return urgencyResult("dire", "unresponsive", who);
  if (has("seizure") && answers.seizure_long === "yes") {
    return urgencyResult("dire", "seizure_long", who);
  }
  if (has("breathing_difficulty") && answers.breathing_sentences === "no") {
    return urgencyResult("dire", "severe_breathing_difficulty", who);
  }
  if (has("fainting") && answers.faint_exercise === "yes") {
    return urgencyResult("dire", "fainted_exercise", who);
  }
  if (has("poisoning") && answers.poison_drowsy === "yes") {
    return urgencyResult("dire", "drowsy_poisoning", who);
  }

  if (answers.awake === "not_sure") {
    return urgencyResult("urgent", "unsure_awake", who);
  }
  if (answers.breathing === "not_sure") {
    return urgencyResult("urgent", "unsure_breathing", who);
  }
  if (answers.bleeding === "not_sure") {
    return urgencyResult("urgent", "unsure_bleeding", who);
  }
  if (answers.multiple === "yes") {
    return urgencyResult("urgent", "multiple_people", who);
  }
  if (has("chest_pain")) return urgencyResult("urgent", "chest_pain", who);
  if (has("breathing_difficulty")) {
    return urgencyResult("urgent", "breathing_difficulty", who);
  }
  if (has("choking")) return urgencyResult("urgent", "choking_can_speak", who);
  if (has("allergic_reaction")) {
    return urgencyResult("urgent", "allergic_reaction", who);
  }
  if (has("seizure")) return urgencyResult("urgent", "seizure", who);
  if (has("poisoning")) return urgencyResult("urgent", "poisoning", who);
  if (has("road_crash")) return urgencyResult("urgent", "road_crash", who);
  if (has("broken_bone")) return urgencyResult("urgent", "broken_bone", who);
  if (has("fainting")) return urgencyResult("urgent", "fainting", who);
  if (has("fall") && answers.fall_head !== "no") {
    return urgencyResult("urgent", "fall_head", who);
  }
  if (has("burn") && answers.burn_large !== "no") {
    return urgencyResult("urgent", "burn_large", who);
  }
  if (has("bleeding") && answers.bleeding_spurting !== "no") {
    return urgencyResult("urgent", "bleeding_not_sure", who);
  }

  if (has("fall")) return urgencyResult("soon", "fall_no_head", who);
  if (tiles.length === 0) {
    return urgencyResult("soon", "unknown", who);
  }

  const reasonKey: UrgencyReasonKey = has("burn") ? "small_burn" : "minor_bleeding";
  if (who !== "me") return urgencyResult("soon", reasonKey, who);
  return urgencyResult("self-care", reasonKey, who);
}

export type EmergencyRecord = {
  medications: string[];
  allergies: { substance: string; severity: string }[];
  conditions: string[];
  pregnancy: string;
};

const BLOOD_THINNERS = [
  "warfarin",
  "apixaban",
  "rivaroxaban",
  "dabigatran",
  "edoxaban",
  "clopidogrel",
  "prasugrel",
  "ticagrelor",
];

function normalise(value: string): string {
  return value.trim().toLowerCase();
}

export function recordWarnings(
  record: EmergencyRecord | null | undefined,
  context: { who: WhoIsHurt; tiles: EmergencyTileKey[]; outcome: FirstAidOutcomeId },
): string[] {
  if (!record) return [];

  const warnings: string[] = [];
  const medications = record.medications.map(normalise);
  const takesBloodThinner = medications.some((name) => BLOOD_THINNERS.includes(name));
  if (
    takesBloodThinner &&
    (context.outcome === "bleeding" || context.tiles.includes("bleeding"))
  ) {
    warnings.push(recordWarningText("blood_thinner", context.who));
  }

  const severeAllergy = record.allergies.find(
    (allergy) => normalise(allergy.severity) === "severe" && allergy.substance.trim().length > 0,
  );
  if (severeAllergy && context.tiles.includes("allergic_reaction")) {
    warnings.push(
      recordWarningText("severe_allergy", context.who, severeAllergy.substance.trim()),
    );
  }

  if (normalise(record.pregnancy) === "yes") {
    warnings.push(recordWarningText("pregnant", context.who));
  }

  const conditions = record.conditions.map(normalise);
  const hasCondition = (...names: string[]) => names.some((name) => conditions.includes(name));

  if (hasCondition("asthma") && context.tiles.includes("breathing_difficulty")) {
    warnings.push(recordWarningText("asthma", context.who));
  }
  if (hasCondition("epilepsy") && context.tiles.includes("seizure")) {
    warnings.push(recordWarningText("epilepsy", context.who));
  }
  if (
    hasCondition(
      "heart failure",
      "heart disease",
      "coronary artery disease",
      "angina",
      "atrial fibrillation",
    ) &&
    context.tiles.includes("chest_pain")
  ) {
    warnings.push(recordWarningText("heart_condition", context.who));
  }

  return warnings;
}

export type CallTakerReadoutInput = {
  who: WhoIsHurt;
  tiles: EmergencyTileKey[];
  location?: string | null;
  landmark?: string | null;
  country?: string | null;
  localNumber: string;
};

export function callTakerReadout(input: CallTakerReadoutInput): string {
  const who = callTakerWhoLine(input.who);

  const what =
    input.tiles.length > 0
      ? EMERGENCY_TILES.filter((tile) => input.tiles.includes(tile.key))
          .map((tile) => tile.label.toLowerCase())
          .join(", ")
      : "not sure what happened";

  const parts = [who, `What happened: ${what}.`];
  parts.push(`Where: ${input.location?.trim() || "not known yet"}.`);
  if (input.landmark?.trim()) parts.push(`Landmark: ${input.landmark.trim()}.`);
  if (input.country?.trim()) parts.push(`Country: ${input.country.trim()}.`);
  parts.push(`Emergency number: ${input.localNumber}.`);
  return parts.join(" ");
}

export type FirstAidStepTimer = {
  minutes: number;
  label: string;
};

export function firstAidStepTimer(
  outcomeId: FirstAidOutcomeId,
  stepIndex: number,
): FirstAidStepTimer | null {
  if (outcomeId === "bleeding" && stepIndex === 2) {
    return { minutes: 10, label: "Keep pressing" };
  }
  if (outcomeId === "watch" && stepIndex === 2) {
    return { minutes: 2, label: "Check again" };
  }
  if (outcomeId === "recovery" && stepIndex === 3) {
    return { minutes: 2, label: "Check again" };
  }
  return null;
}

export const CRISIS_KEYWORDS = [
  "suicide",
  "suicidal",
  "kill myself",
  "killing myself",
  "end my life",
  "ending my life",
  "self harm",
  "self-harm",
  "selfharm",
  "hurt myself",
  "hurting myself",
  "harm myself",
  "harming myself",
  "abuse",
  "abused",
  "beaten",
  "assault",
  "assaulted",
  "rape",
  "raped",
  "sexual abuse",
  "domestic abuse",
  "hit me",
  "hits me",
  "threatened me",
];

export function checkCrisis(text: string): KeywordMatch | null {
  if (!text) return null;
  for (const keyword of CRISIS_KEYWORDS) {
    const re = new RegExp(keywordPattern(keyword), "giu");
    const match = re.exec(text);
    if (match) {
      return { word: match[0], start: match.index, end: match.index + match[0].length };
    }
  }
  return null;
}

export type CareClockResult = {
  totalMinutes: number;
  overHour: boolean;
  label: string;
};

export function careClock(elapsedMinutes: number, travelMinutes: number): CareClockResult {
  const total =
    Math.max(0, Math.floor(elapsedMinutes)) + Math.max(0, Math.floor(travelMinutes));
  const overHour = total > 60;
  return {
    totalMinutes: total,
    overHour,
    label: overHour ? "Past the first hour. Every minute counts." : `${total} of 60 minutes`,
  };
}
