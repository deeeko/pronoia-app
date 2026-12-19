"use client";

import * as React from "react";
import Link from "next/link";
import { BookOpen, Calculator, Mic, MicOff, Phone, Volume2, VolumeX } from "lucide-react";
import { logEmergencyCheck, savePracticeDrill } from "@/app/app/emergency/actions";
import { useAppChrome } from "@/components/ui/app-shell";
import { Tile } from "@/components/ui/tag";
import { UrgencyBadge } from "@/components/ui/urgency-badge";
import { cn } from "@/lib/utils";
import type { RegionPack } from "@/lib/regions";
import { ANSWER_LABELS, FIRST_AID_ANSWERS, type FirstAidAnswer } from "@/engine/first-aid";
import type { BreathingResult } from "@/engine/breathing";
import {
  EMERGENCY_TILES,
  checkCrisis,
  checkKeywords,
  getEmergencyUrgency,
  questionsForEmergency,
  type EmergencyAnswers,
  type EmergencyRecord,
  type EmergencyTileKey,
  type EmergencyUrgencyLevel,
  type KeywordMatch,
  type WhoIsHurt,
} from "@/engine/emergency";
import {
  breathingHeading,
  checkNowLabel,
  emergencyUrgencyNext,
  gettingWorseLabel,
  gettingWorseNote,
  nowWorseNote,
} from "@/engine/wording";
import {
  PRACTICE_CASE,
  summarizePractice,
  type PracticeStepKey,
  type PracticeStepSpan,
  type PracticeSummary,
} from "@/engine/practice";
import { feedbackTap, feedbackUrgency } from "@/lib/feedback";
import type { GeoCoords } from "@/lib/places";
import { readKeepCardOnPhone, readOfflineCache } from "@/lib/offline";
import { shouldSpeak, type SpokenReplies } from "@/lib/settings";
import { BreathingCounter, type BreathingPreviewState } from "./breathing-counter";
import { CallScreen } from "./call-screen";
import { CallTakerScreen } from "./call-taker";
import { CareClock } from "./care-clock";
import { CrisisScreen } from "./crisis-screen";
import { EmergencyFirstAid } from "./first-aid-steps";
import { MapCard } from "./map-card";
import { NowCheck } from "./now-check";
import { ParamedicCodeCard } from "./paramedic-code-card";
import { PracticeBand } from "./practice-band";
import { PracticeDebrief, type PracticeSaveStatus } from "./practice-debrief";
import { stopSpeech } from "./speech";

type Screen =
  | "home"
  | "who"
  | "what"
  | "questions"
  | "urgency"
  | "breathing"
  | "call"
  | "calltaker"
  | "map"
  | "firstaid"
  | "crisis"
  | "debrief";

type SpeechResult = { isFinal: boolean; 0: { transcript: string } };
type SpeechEvent = {
  resultIndex: number;
  results: { length: number; [index: number]: SpeechResult };
};
type SpeechErrorEvent = { error?: string };
type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: SpeechEvent) => void) | null;
  onerror: ((event: SpeechErrorEvent) => void) | null;
  onend: (() => void) | null;
};
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognition(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export type EmergencyInitialState = {
  screen?: Screen;
  who?: WhoIsHurt;
  text?: string;
  tiles?: EmergencyTileKey[];
  answers?: EmergencyAnswers;
  questionIndex?: number;
  landmark?: string;
  debrief?: PracticeSummary | null;
  breathingResult?: BreathingResult | null;
};

const WHO_OPTIONS: { key: WhoIsHurt; label: string }[] = [
  { key: "me", label: "Me" },
  { key: "with_pronoia", label: "Someone with Pronoia" },
  { key: "someone_else", label: "Someone else" },
];

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]";
const bigButton =
  `flex min-h-16 w-full items-center justify-center rounded-[var(--r-btn)] px-4 font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold transition-transform hover:-translate-y-0.5 active:scale-[0.97] ${focusRing}`;
const outlineButton = `${bigButton} border-[1.5px] border-[var(--text)] bg-[var(--surface)] text-[var(--primary)]`;
const primaryButton = `${bigButton} bg-[var(--primary)] text-[var(--surface)] disabled:pointer-events-none disabled:opacity-50`;
const emergencyButton = `${bigButton} bg-[var(--emergency)] text-[var(--emergency-foreground)]`;

const URGENCY_RANK: Record<EmergencyUrgencyLevel, number> = {
  "self-care": 0,
  soon: 1,
  urgent: 2,
  dire: 3,
};

const PRACTICE_SCREEN_STEP: Partial<Record<Screen, PracticeStepKey>> = {
  who: "who",
  what: "what",
  questions: "questions",
  urgency: "urgency",
  call: "call",
  calltaker: "calltaker",
  map: "map",
  firstaid: "firstaid",
};

export function EmergencyFlow({
  pack: initialPack,
  record,
  sample = false,
  practice = false,
  initial,
  voiceSettings,
  breathingPreviewState,
  cardToken = null,
}: {
  pack: RegionPack;
  record: EmergencyRecord | null;
  sample?: boolean;
  practice?: boolean;
  initial?: EmergencyInitialState;
  voiceSettings?: { spokenReplies: SpokenReplies; voiceSpeed: number };
  breathingPreviewState?: BreathingPreviewState;
  cardToken?: string | null;
}) {
  const [practiceMode, setPracticeMode] = React.useState(practice);
  const [screen, setScreen] = React.useState<Screen>(initial?.screen ?? "home");
  const [who, setWho] = React.useState<WhoIsHurt | null>(initial?.who ?? null);
  const effectiveWho: WhoIsHurt = practiceMode ? "someone_else" : (who ?? "me");
  const [text, setText] = React.useState(initial?.text ?? "");
  const [tiles, setTiles] = React.useState<EmergencyTileKey[]>(initial?.tiles ?? []);
  const [answers, setAnswers] = React.useState<EmergencyAnswers>(initial?.answers ?? {});
  const [questionIndex, setQuestionIndex] = React.useState(initial?.questionIndex ?? 0);
  const [pack, setPack] = React.useState<RegionPack>(initialPack);
  const spokenReplies = voiceSettings?.spokenReplies ?? "emergencies";
  const voiceSpeed = voiceSettings?.voiceSpeed ?? 1;
  const voiceAllowed = shouldSpeak(spokenReplies, "emergency");
  const [voiceMuted, setVoiceMuted] = React.useState(!voiceAllowed);
  const voiceOn = voiceAllowed && !voiceMuted;
  const [landmark, setLandmark] = React.useState(initial?.landmark ?? "");
  const [coords, setCoords] = React.useState<GeoCoords | null>(null);
  const [startedAt, setStartedAt] = React.useState<number | null>(null);
  const [travelMinutes, setTravelMinutes] = React.useState<number | null>(null);
  const [escalated, setEscalated] = React.useState(false);
  const [levelNote, setLevelNote] = React.useState<string | null>(null);
  const [checkingNow, setCheckingNow] = React.useState(false);
  const [offlineCardNote, setOfflineCardNote] = React.useState(false);
  const [debrief, setDebrief] = React.useState<PracticeSummary | null>(initial?.debrief ?? null);
  const [breathingResult, setBreathingResult] = React.useState<BreathingResult | null>(
    initial?.breathingResult ?? null,
  );
  const [breathingReturnScreen, setBreathingReturnScreen] = React.useState<"urgency" | "firstaid">(
    "urgency",
  );
  const [practiceStartedAt, setPracticeStartedAt] = React.useState<number | null>(null);
  const [drillSaveStatus, setDrillSaveStatus] = React.useState<PracticeSaveStatus>("idle");
  const [drillSaveError, setDrillSaveError] = React.useState<string | null>(null);
  const emergencyLoggedRef = React.useRef(false);

  const practiceSpansRef = React.useRef<PracticeStepSpan[]>([]);
  const activePracticeStepRef = React.useRef<PracticeStepKey | null>(null);
  const practiceStepStartedAtRef = React.useRef<number | null>(null);
  const firstWordsAtRef = React.useRef<number | null>(null);
  const firstInstructionAtRef = React.useRef<number | null>(null);

  const [micSupported, setMicSupported] = React.useState(false);
  const [listening, setListening] = React.useState(false);
  const [micNote, setMicNote] = React.useState<string | null>(null);
  const recognitionRef = React.useRef<SpeechRecognitionLike | null>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const overlayRef = React.useRef<HTMLDivElement>(null);
  const lastUrgencyCueRef = React.useRef<string | null>(null);
  const appChrome = useAppChrome();
  const emergencyActive = screen !== "home";

  React.useEffect(() => {
    appChrome?.setEmergencyFullscreen(emergencyActive);
    return () => appChrome?.setEmergencyFullscreen(false);
  }, [appChrome, emergencyActive]);

  React.useEffect(() => {
    setMicSupported(getSpeechRecognition() !== null);
    setStartedAt(Date.now());
    const firstScreen = initial?.screen ?? "home";
    if (practice && firstScreen !== "home" && firstScreen !== "debrief") {
      setPracticeStartedAt(Date.now());
    }
    return () => {
      recognitionRef.current?.abort();
    };
  }, [initial?.screen, practice]);

  React.useEffect(() => {
    if (!practiceMode) return;
    const step = PRACTICE_SCREEN_STEP[screen] ?? null;
    if (step && step === activePracticeStepRef.current && practiceStepStartedAtRef.current !== null) {
      return;
    }
    const now = Date.now();

    if (activePracticeStepRef.current && practiceStepStartedAtRef.current !== null) {
      practiceSpansRef.current.push({
        step: activePracticeStepRef.current,
        startedAt: practiceStepStartedAtRef.current,
        endedAt: now,
      });
    }

    if (step) {
      activePracticeStepRef.current = step;
      practiceStepStartedAtRef.current = now;
      if (step === "firstaid" && firstInstructionAtRef.current === null) {
        firstInstructionAtRef.current = now;
      }
    } else {
      activePracticeStepRef.current = null;
      practiceStepStartedAtRef.current = null;
    }
  }, [screen, practiceMode]);

  React.useEffect(() => {
    if (screen === "call" || !voiceOn) stopSpeech();
  }, [screen, voiceOn]);

  React.useEffect(() => {
    if (sample) return;
    const update = () => {
      if (typeof navigator === "undefined" || navigator.onLine) {
        setOfflineCardNote(false);
        return;
      }
      const cached = readOfflineCache();
      if (cached) setPack(cached.pack as RegionPack);
      setOfflineCardNote(!readKeepCardOnPhone() || !cached?.card);
    };
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, [sample]);

  const hits = React.useMemo(() => checkKeywords(text), [text]);
  const matches = React.useMemo(() => {
    const all = hits.flatMap((hit) => hit.matches);
    all.sort((a, b) => a.start - b.start || b.end - a.end);
    const merged: KeywordMatch[] = [];
    let lastEnd = -1;
    for (const item of all) {
      if (item.start >= lastEnd) {
        merged.push(item);
        lastEnd = item.end;
      }
    }
    return merged;
  }, [hits]);

  const segments = React.useMemo(() => {
    const out: React.ReactNode[] = [];
    let position = 0;
    matches.forEach((match, index) => {
      if (match.start > position) {
        out.push(
          <React.Fragment key={`text-${index}`}>{text.slice(position, match.start)}</React.Fragment>,
        );
      }
      out.push(
        <mark
          key={`mark-${index}`}
          className="rounded-[3px] bg-[var(--red-tint)] text-transparent underline decoration-[var(--emergency)] decoration-2 underline-offset-2"
        >
          {text.slice(match.start, match.end)}
        </mark>,
      );
      position = match.end;
    });
    if (position < text.length) {
      out.push(<React.Fragment key="text-end">{text.slice(position)}</React.Fragment>);
    }
    return out;
  }, [matches, text]);

  const questions = React.useMemo(
    () => questionsForEmergency({ who: effectiveWho, tiles }),
    [effectiveWho, tiles],
  );
  const safeQuestionIndex = Math.min(questionIndex, Math.max(questions.length - 1, 0));
  const currentQuestion = questions[safeQuestionIndex];
  const baseUrgency = React.useMemo(
    () => getEmergencyUrgency({ who: effectiveWho, tiles, answers }),
    [effectiveWho, tiles, answers],
  );
  const urgency = React.useMemo(() => {
    let next = escalated
      ? {
          ...baseUrgency,
          level: "dire" as const,
          next: emergencyUrgencyNext("dire", effectiveWho),
        }
      : baseUrgency;

    if (
      breathingResult?.warning &&
      breathingResult.level &&
      URGENCY_RANK[next.level] < URGENCY_RANK[breathingResult.level]
    ) {
      next = {
        ...next,
        level: breathingResult.level,
        next: emergencyUrgencyNext(breathingResult.level, effectiveWho),
        reason: breathingResult.headline,
      };
    }
    return next;
  }, [baseUrgency, escalated, breathingResult, effectiveWho]);

  React.useEffect(() => {
    if (screen !== "urgency") {
      lastUrgencyCueRef.current = null;
      return;
    }
    if (lastUrgencyCueRef.current === urgency.level) return;
    lastUrgencyCueRef.current = urgency.level;
    feedbackUrgency(urgency.level, { sound: voiceOn });
  }, [screen, urgency.level, voiceOn]);

  React.useEffect(() => {
    if (sample || practiceMode) return;
    if (screen !== "urgency") return;
    if (emergencyLoggedRef.current) return;
    emergencyLoggedRef.current = true;
    const what = text.trim() || urgency.reason?.trim() || "Urgency reached";
    void logEmergencyCheck(what);
  }, [practiceMode, sample, screen, text, urgency.reason]);

  const handleTravelTime = React.useCallback((minutes: number | null) => {
    setTravelMinutes(minutes);
  }, []);

  const chooseWho = (value: WhoIsHurt) => {
    feedbackTap({ sound: voiceOn });
    setWho(value);
    setScreen("what");
  };

  const toggleTile = (key: EmergencyTileKey) => {
    feedbackTap({ sound: voiceOn });
    setTiles((prev) => {
      if (prev.includes(key)) return prev.filter((item) => item !== key);
      return EMERGENCY_TILES.map((tile) => tile.key).filter(
        (tileKey) => tileKey === key || prev.includes(tileKey),
      );
    });
  };

  const startListening = () => {
    const Ctor = getSpeechRecognition();
    if (!Ctor) {
      setMicSupported(false);
      setMicNote("Voice typing is not available in this browser. Type what happened instead.");
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }

    setMicNote(null);
    const recognition = new Ctor();
    recognition.lang = (typeof navigator !== "undefined" && navigator.language) || "en";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      let transcript = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (result.isFinal) transcript += result[0].transcript;
      }
      const clean = transcript.trim();
      if (clean) {
        if (practiceMode && firstWordsAtRef.current === null) {
          firstWordsAtRef.current = Date.now();
        }
        setText((prev) => (prev.trim() ? `${prev.trim()} ${clean}` : clean));
      }
    };
    recognition.onerror = (event) => {
      const code = event.error ?? "";
      if (code === "not-allowed" || code === "service-not-allowed") {
        setMicNote("Microphone was refused. You can type what happened instead.");
      } else if (code === "no-speech") {
        setMicNote("No speech was heard. Try again or type what happened instead.");
      } else {
        setMicNote("Voice typing did not work. You can type what happened instead.");
      }
      setListening(false);
    };
    recognition.onend = () => {
      setListening(false);
      recognitionRef.current = null;
    };

    recognitionRef.current = recognition;
    setListening(true);
    try {
      recognition.start();
    } catch {
      setListening(false);
      recognitionRef.current = null;
      setMicNote("Voice typing did not start. You can type what happened instead.");
    }
  };

  const goToQuestions = () => {
    feedbackTap({ sound: voiceOn });
    if (checkCrisis(text)) {
      setScreen("crisis");
      return;
    }
    setQuestionIndex(0);
    setScreen("questions");
  };

  const answerQuestion = (answer: FirstAidAnswer) => {
    if (!currentQuestion) return;
    feedbackTap({ sound: voiceOn });
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: answer }));
    if (safeQuestionIndex < questions.length - 1) {
      setQuestionIndex(safeQuestionIndex + 1);
    } else {
      setScreen("urgency");
    }
  };

  const backFromQuestion = () => {
    if (safeQuestionIndex > 0) setQuestionIndex(safeQuestionIndex - 1);
    else setScreen("what");
  };

  const resetFlowState = () => {
    recognitionRef.current?.abort();
    stopSpeech();
    setWho(null);
    setText("");
    setTiles([]);
    setAnswers({});
    setQuestionIndex(0);
    setPack(initialPack);
    setLandmark("");
    setMicNote(null);
    setListening(false);
    setCoords(null);
    setTravelMinutes(null);
    setEscalated(false);
    setLevelNote(null);
    setCheckingNow(false);
    setBreathingResult(null);
    setBreathingReturnScreen("urgency");
    setStartedAt(Date.now());
    emergencyLoggedRef.current = false;
  };

  const clearPracticeTracking = (startAt: number | null) => {
    practiceSpansRef.current = [];
    activePracticeStepRef.current = null;
    practiceStepStartedAtRef.current = null;
    firstWordsAtRef.current = null;
    firstInstructionAtRef.current = null;
    setPracticeStartedAt(startAt);
    setDebrief(null);
    setDrillSaveStatus("idle");
    setDrillSaveError(null);
  };

  const persistDrill = async (totalMs: number) => {
    if (sample) return;
    setDrillSaveStatus("saving");
    setDrillSaveError(null);
    try {
      const result = await savePracticeDrill(totalMs);
      if (result.ok) {
        setDrillSaveStatus("saved");
      } else {
        setDrillSaveStatus("error");
        setDrillSaveError(result.error);
      }
    } catch {
      setDrillSaveStatus("error");
      setDrillSaveError("This drill wasn't saved to your timeline. Check your connection and try again.");
    }
  };

  const finishPractice = () => {
    if (!practiceMode) return;
    const now = Date.now();
    if (activePracticeStepRef.current && practiceStepStartedAtRef.current !== null) {
      practiceSpansRef.current.push({
        step: activePracticeStepRef.current,
        startedAt: practiceStepStartedAtRef.current,
        endedAt: now,
      });
      activePracticeStepRef.current = null;
      practiceStepStartedAtRef.current = null;
    }
    const summary = summarizePractice({
      startedAt: practiceStartedAt ?? startedAt ?? now,
      finishedAt: now,
      stepSpans: practiceSpansRef.current,
      firstWordsAt: firstWordsAtRef.current,
      firstInstructionAt: firstInstructionAtRef.current,
    });
    setDebrief(summary);
    setScreen("debrief");
    void persistDrill(summary.totalMs);
  };

  const restart = () => {
    resetFlowState();
    if (practiceMode) clearPracticeTracking(null);
    setScreen("home");
  };

  const startPractice = () => {
    setPracticeStartedAt(Date.now());
    setScreen("who");
  };

  const switchToReal = () => {
    resetFlowState();
    clearPracticeTracking(null);
    setPracticeMode(false);
    setScreen("who");
  };

  const tryPracticeAgain = () => {
    resetFlowState();
    clearPracticeTracking(Date.now());
    setPracticeMode(true);
    setScreen("who");
  };

  const retrySaveDrill = () => {
    if (debrief) void persistDrill(debrief.totalMs);
  };

  const openBreathing = (from: "urgency" | "firstaid") => {
    setBreathingReturnScreen(from);
    setScreen("breathing");
  };

  const handleBreathingResult = React.useCallback((result: BreathingResult | null) => {
    setBreathingResult(result);
  }, []);

  const gettingWorse = () => {
    setEscalated(true);
    setLevelNote(gettingWorseNote(effectiveWho));
    setCheckingNow(false);
  };

  const nowCheckComplete = (checked: EmergencyAnswers) => {
    const merged = { ...answers, ...checked };
    const nextUrgency = getEmergencyUrgency({ who: effectiveWho, tiles, answers: merged });
    if (URGENCY_RANK[nextUrgency.level] > URGENCY_RANK[baseUrgency.level]) {
      setLevelNote(nowWorseNote(effectiveWho));
    }
    setAnswers(merged);
    setCheckingNow(false);
  };

  const canContinue = tiles.length > 0 || text.trim().length > 0;

  return (
    <div
      className={cn(
        "mx-auto grid w-full max-w-[640px] gap-4",
        emergencyActive
          ? "fixed inset-0 z-[55] content-start overflow-y-auto bg-[var(--bg)] px-4 pt-[calc(16px+env(safe-area-inset-top))] pb-[calc(104px+env(safe-area-inset-bottom))]"
          : "pb-24 lg:pb-4",
      )}
    >
      {practiceMode && screen !== "call" ? (
        <PracticeBand
          onThisIsReal={switchToReal}
          stickyTopClass={emergencyActive ? "top-0" : "top-16"}
        />
      ) : null}

      {sample ? (
        <div className="rounded-[var(--r-btn)] bg-[var(--leaf-tint)] px-4 py-3 text-center font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)]">
          Sample preview. This is invented data, not a real person.
        </div>
      ) : null}

      {offlineCardNote ? (
        <p
          role="status"
          className="rounded-[var(--r-btn)] border-l-4 border-[var(--text)] bg-[var(--leaf-tint)] px-3 py-2 text-[length:var(--t-small)] font-bold text-[var(--primary)]"
        >
          No signal. First aid and the numbers still work.
        </p>
      ) : null}

      {screen !== "call" && screen !== "crisis" && screen !== "debrief" && screen !== "who" ? (
        <div className="rounded-[var(--r-card)] bg-[var(--emergency)] px-4 py-4 text-[var(--emergency-foreground)] sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[length:var(--t-section)]">Emergency</h2>
            <div className="flex flex-wrap items-center gap-2">
              <span className="num rounded-[6px] bg-[var(--emergency-pressed)] px-2 py-1 text-[length:var(--t-small)] leading-none font-medium">
                {pack.numbers.main}
              </span>
              {emergencyActive ? (
                <button
                  type="button"
                  onClick={restart}
                  className={`inline-flex min-h-16 items-center justify-center rounded-[var(--r-btn)] border border-[color-mix(in_srgb,var(--emergency-foreground)_55%,transparent)] px-3 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--emergency-foreground)] underline underline-offset-4 ${focusRing}`}
                >
                  Exit
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {emergencyActive && (screen === "crisis" || screen === "debrief") ? (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={restart}
            className={`inline-flex min-h-16 items-center justify-center rounded-[var(--r-btn)] px-3 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline underline-offset-4 ${focusRing}`}
          >
            Exit
          </button>
        </div>
      ) : null}

      {screen === "home" ? (
        <section
          aria-labelledby="emergencyHomeHeading"
          className="rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
        >
          <h2 id="emergencyHomeHeading" className="text-[length:var(--t-section)]">
            {practiceMode ? "Practice drill" : "Start here"}
          </h2>
          <p className="mt-2 text-[var(--muted-foreground)]">
            {practiceMode
              ? "Go through the same steps with an invented casualty. Nothing is real and no one is alerted."
              : "Start first aid now, or read a guide calmly ahead of time."}
          </p>
          {practiceMode ? (
            <div className="mt-4 rounded-[var(--r-btn)] border border-[var(--border)] bg-[var(--bg)] p-4">
              <p className="font-bold">{PRACTICE_CASE.line}.</p>
              <p className="mt-1 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                {PRACTICE_CASE.vitalsLine}
              </p>
            </div>
          ) : null}
          <div className="mt-4 grid gap-3">
            {practiceMode ? (
              <button type="button" onClick={startPractice} className={primaryButton}>
                Start practice
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setScreen("who")}
                  className={emergencyButton}
                >
                  Start
                </button>
                <Link href="/app/emergency?practice=1" className={outlineButton}>
                  Practise a drill
                </Link>
              </>
            )}
            <Link href="/app/guides/first-aid" className={outlineButton}>
              <BookOpen aria-hidden="true" className="size-5" />
              First-aid guides
            </Link>
            <Link href="/calculators?from=emergency" className={outlineButton}>
              <Calculator aria-hidden="true" className="size-5" />
              Emergency calculators
            </Link>
          </div>
        </section>
      ) : null}

      {screen === "who" ? (
        <section aria-label="Who is hurt" className="grid gap-4">
          <div className="rounded-[var(--r-card)] bg-[var(--emergency)] px-4 py-5 text-[var(--emergency-foreground)] sm:px-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h2 className="text-[length:var(--t-section)]">Emergency</h2>
              {emergencyActive ? (
                <button
                  type="button"
                  onClick={restart}
                  className={`inline-flex min-h-16 items-center justify-center rounded-[var(--r-btn)] border border-[color-mix(in_srgb,var(--emergency-foreground)_55%,transparent)] px-3 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--emergency-foreground)] underline underline-offset-4 ${focusRing}`}
                >
                  Exit
                </button>
              ) : null}
            </div>
            <p className="num mt-4 font-[family-name:var(--fm)] text-[length:var(--t-display)] leading-none font-medium [font-feature-settings:'tnum'_1] tabular-nums">
              {pack.numbers.main}
            </p>
          </div>

          <div className="grid gap-3">
            {WHO_OPTIONS.map((option) => (
              <button
                key={option.key}
                type="button"
                onClick={() => chooseWho(option.key)}
                className={outlineButton}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className="grid justify-items-center gap-1">
            <Link
              href="/app/emergency?practice=1"
              className={`inline-flex min-h-16 items-center justify-center rounded-[var(--r-btn)] px-3 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline underline-offset-4 ${focusRing}`}
            >
              Practise a drill
            </Link>
            <Link
              href="/app/guides/first-aid"
              className={`inline-flex min-h-16 items-center justify-center rounded-[var(--r-btn)] px-3 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] underline underline-offset-4 ${focusRing}`}
            >
              First-aid guides
            </Link>
          </div>
        </section>
      ) : null}

      {screen === "what" ? (
        <section
          aria-labelledby="whatHeading"
          className="rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
        >
          <h2 id="whatHeading" className="text-[length:var(--t-section)]">
            What happened?
          </h2>
          {who === "with_pronoia" ? (
            <p className="mt-3 rounded-[var(--r-btn)] border-l-4 border-[var(--text)] bg-[var(--leaf-tint)] px-3 py-2 text-[length:var(--t-small)] font-bold text-[var(--primary)]">
              They have a Pronoia card. If you can, scan the code on it to open their card.
            </p>
          ) : null}

          <div className="mt-4 grid gap-3">
            <div className="grid gap-2">
              <button
                type="button"
                onClick={startListening}
                disabled={!micSupported}
                className={`${outlineButton} disabled:pointer-events-none disabled:opacity-50`}
              >
                {listening ? (
                  <MicOff aria-hidden="true" className="size-5" />
                ) : (
                  <Mic aria-hidden="true" className="size-5" />
                )}
                {listening ? "Stop voice typing" : "Use voice typing"}
              </button>
              {!micSupported ? (
                <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                  Voice typing is not available in this browser. Type what happened instead.
                </p>
              ) : null}
              {micNote ? (
                <p role="status" className="text-[length:var(--t-small)] font-bold text-[var(--text)]">
                  {micNote}
                </p>
              ) : null}
            </div>

            <div className="relative rounded-[var(--r-btn)] border-[1.5px] border-[var(--input)] bg-[var(--surface)] focus-within:border-2 focus-within:border-[var(--text)]">
              <div
                ref={overlayRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden px-3 py-3 font-[family-name:var(--fb)] text-[length:var(--base)] leading-[1.55] break-words whitespace-pre-wrap text-transparent"
              >
                {segments}
              </div>
              <textarea
                ref={textareaRef}
                value={text}
                onChange={(event) => {
                  if (practiceMode && event.target.value.trim() && firstWordsAtRef.current === null) {
                    firstWordsAtRef.current = Date.now();
                  }
                  setText(event.target.value);
                }}
                onScroll={(event) => {
                  if (overlayRef.current) {
                    overlayRef.current.scrollTop = event.currentTarget.scrollTop;
                    overlayRef.current.scrollLeft = event.currentTarget.scrollLeft;
                  }
                }}
                rows={4}
                aria-label="What happened"
                placeholder="Describe what happened in your own words."
                className="relative block min-h-[132px] w-full resize-y rounded-[var(--r-btn)] bg-transparent px-3 py-3 font-[family-name:var(--fb)] text-[length:var(--base)] leading-[1.55] text-[var(--text)] caret-[var(--text)] outline-none placeholder:text-[var(--muted-foreground)]"
              />
            </div>
            <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
              Type in your own words, or tap the tiles that match.
            </p>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {EMERGENCY_TILES.map((tile) => {
                const Icon = tile.icon;
                return (
                  <Tile
                    key={tile.key}
                    icon={<Icon />}
                    label={tile.label}
                    selected={tiles.includes(tile.key)}
                    onClick={() => toggleTile(tile.key)}
                    className="w-full px-2 text-[length:var(--t-small)]"
                  />
                );
              })}
            </div>

            <button
              type="button"
              onClick={goToQuestions}
              disabled={!canContinue}
              className={primaryButton}
            >
              Next
            </button>
            <button type="button" onClick={() => setScreen("who")} className={outlineButton}>
              Back
            </button>
          </div>
        </section>
      ) : null}

      {screen === "questions" && currentQuestion ? (
        <section
          aria-labelledby="questionHeading"
          className="rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
        >
          <p className="text-[length:var(--t-small)] font-bold text-[var(--muted-foreground)]">
            Question {safeQuestionIndex + 1} of {questions.length}
          </p>
          <h2 id="questionHeading" className="mt-2 text-[length:var(--t-section)]">
            {currentQuestion.question}
          </h2>
          <div className="mt-4 grid gap-3">
            {FIRST_AID_ANSWERS.map((answer) => {
              const selected = answers[currentQuestion.id] === answer;
              return (
                <button
                  key={answer}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => answerQuestion(answer)}
                  className={
                    selected
                      ? `${bigButton} border-2 border-[var(--text)] bg-[var(--sea-tint)] text-[var(--primary)]`
                      : outlineButton
                  }
                >
                  {ANSWER_LABELS[answer]}
                </button>
              );
            })}
            <button type="button" onClick={backFromQuestion} className={outlineButton}>
              Back
            </button>
          </div>
        </section>
      ) : null}

      {screen === "urgency" ? (
        <section
          aria-labelledby="urgencyHeading"
          className="rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
        >
          <h2 id="urgencyHeading" className="text-[length:var(--t-section)]">
            What to do now
          </h2>
          <div className="mt-4">
            <UrgencyBadge level={urgency.level} />
          </div>
          <p className="mt-4 text-[length:var(--t-card)] font-bold">{urgency.reason}</p>
          {levelNote ? (
            <p className="mt-3 rounded-[var(--r-btn)] border-l-4 border-[var(--text)] bg-[var(--leaf-tint)] px-3 py-2 text-[length:var(--t-small)] font-bold text-[var(--primary)]">
              {levelNote}
            </p>
          ) : null}
          {breathingResult?.warning ? (
            <p className="mt-3 rounded-[var(--r-btn)] border-l-4 border-[var(--text)] bg-[var(--leaf-tint)] px-3 py-2 text-[length:var(--t-small)] font-bold text-[var(--primary)]">
              {breathingResult.headline} {breathingResult.message}
            </p>
          ) : null}
          <div className="mt-4 rounded-[var(--r-btn)] bg-[var(--bg)] p-4">
            <p className="text-[length:var(--t-small)] font-bold text-[var(--muted-foreground)]">
              What happens next
            </p>
            <p className="mt-1">{urgency.next}</p>
          </div>
          <div className="mt-4 grid gap-3">
            <button type="button" onClick={() => setScreen("call")} className={emergencyButton}>
              Call for help now
            </button>
            {urgency.level !== "dire" ? (
              <BelowDireButtons
                who={effectiveWho}
                onGettingWorse={gettingWorse}
                onCheckNow={() => setCheckingNow(true)}
              />
            ) : null}
            <button
              type="button"
              onClick={() => openBreathing("urgency")}
              className={outlineButton}
            >
              {breathingHeading(effectiveWho)}
            </button>
            <button type="button" onClick={restart} className={outlineButton}>
              Start again
            </button>
          </div>
        </section>
      ) : null}

      {screen === "calltaker" ? (
        <CallTakerScreen
          pack={pack}
          onPackChange={setPack}
          who={effectiveWho}
          tiles={tiles}
          initialLandmark={landmark}
          coords={coords}
          onCoordsChange={setCoords}
          onBack={() => setScreen("call")}
          onNext={() => setScreen("map")}
          practice={practiceMode}
          voiceSpeed={voiceSpeed}
          voiceAllowed={voiceAllowed}
        />
      ) : null}

      {screen === "map" || screen === "firstaid" ? (
        <CareClock startedAt={startedAt} travelMinutes={travelMinutes} />
      ) : null}

      {screen === "map" ? (
        <MapCard
          pack={pack}
          level={urgency.level}
          coords={coords}
          onCoordsChange={setCoords}
          onTravelTime={handleTravelTime}
          onBack={() => setScreen("calltaker")}
          onNext={() => setScreen("firstaid")}
          sample={sample}
          practice={practiceMode}
        />
      ) : null}

      {screen === "firstaid" ? (
        <>
          {levelNote ? (
            <div className="mx-auto grid w-full max-w-[640px] gap-2">
              <UrgencyBadge level={urgency.level} />
              <p className="rounded-[var(--r-btn)] border-l-4 border-[var(--text)] bg-[var(--leaf-tint)] px-3 py-2 text-[length:var(--t-small)] font-bold text-[var(--primary)]">
                {levelNote}
              </p>
            </div>
          ) : null}
          <EmergencyFirstAid
            answers={answers}
            record={practiceMode || effectiveWho !== "me" ? null : record}
            who={effectiveWho}
            tiles={tiles}
            pack={pack}
            practice={practiceMode}
            onBack={() => setScreen("map")}
            onRestart={restart}
            onFinish={finishPractice}
            voiceOn={voiceOn}
            voiceSpeed={voiceSpeed}
          />
          {urgency.level !== "dire" ? (
            <div className="mx-auto grid w-full max-w-[640px] gap-3">
              <BelowDireButtons
                who={effectiveWho}
                onGettingWorse={gettingWorse}
                onCheckNow={() => setCheckingNow(true)}
              />
            </div>
          ) : null}
          <div className="mx-auto grid w-full max-w-[640px] gap-3">
            <button
              type="button"
              onClick={() => openBreathing("firstaid")}
              className={outlineButton}
            >
              {breathingHeading(effectiveWho)}
            </button>
          </div>
        </>
      ) : null}

      {screen === "breathing" ? (
        <BreathingCounter
          who={effectiveWho}
          onBack={() => setScreen(breathingReturnScreen)}
          onResult={handleBreathingResult}
          sample={sample}
          previewState={breathingPreviewState}
        />
      ) : null}

      {!practiceMode &&
      (screen === "urgency" || screen === "firstaid") &&
      (urgency.level === "urgent" || urgency.level === "dire") ? (
        <ParamedicCodeCard cardToken={cardToken} sample={sample} />
      ) : null}

      {screen === "debrief" && debrief ? (
        <PracticeDebrief
          summary={debrief}
          sample={sample}
          saveStatus={drillSaveStatus}
          saveError={drillSaveError}
          onTryAgain={tryPracticeAgain}
          onRetrySave={retrySaveDrill}
        />
      ) : null}

      {screen === "call" ? (
        <CallScreen
          pack={pack}
          practice={practiceMode}
          onThisIsReal={switchToReal}
          onBack={() => setScreen("urgency")}
          onNext={() => setScreen("calltaker")}
          onExit={restart}
        />
      ) : null}

      {screen === "crisis" ? (
        <CrisisScreen
          pack={pack}
          who={effectiveWho}
          practice={practiceMode}
          onNotMe={() => {
            setText("");
            setScreen("what");
          }}
          onBack={() => setScreen("what")}
        />
      ) : null}

      {checkingNow ? (
        <NowCheck
          who={effectiveWho}
          onCancel={() => setCheckingNow(false)}
          onComplete={nowCheckComplete}
        />
      ) : null}

      <aside
        className={cn(
          "fixed inset-x-0 z-[70] border-t border-[var(--border)] bg-[var(--surface)] px-4 py-2",
          emergencyActive
            ? "bottom-[var(--keyboard-inset)] pb-[calc(8px+env(safe-area-inset-bottom))]"
            : "bottom-[calc(72px+env(safe-area-inset-bottom)+var(--keyboard-inset))] lg:bottom-0",
        )}
      >
        <div className="mx-auto flex w-full max-w-[640px] items-center justify-between gap-3">
          {practiceMode ? (
            <button
              type="button"
              className={`flex min-h-16 items-center gap-2 rounded-[var(--r-btn)] px-2 font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold text-[var(--primary)] underline underline-offset-4 ${focusRing}`}
            >
              <Phone aria-hidden="true" className="size-5" />
              This would call {pack.numbers.main}
            </button>
          ) : (
            <a
              href={`tel:${pack.numbers.main}`}
              className={`flex min-h-16 items-center gap-2 font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold text-[var(--primary)] underline underline-offset-4 ${focusRing} rounded-[var(--r-btn)] px-2`}
            >
              <Phone aria-hidden="true" className="size-5" />
              Call {pack.numbers.main}
            </a>
          )}
          <button
            type="button"
            aria-pressed={!voiceOn}
            onClick={() => {
              if (voiceAllowed) setVoiceMuted((prev) => !prev);
            }}
            disabled={!voiceAllowed}
            className={`flex min-h-16 items-center gap-2 rounded-[var(--r-btn)] border-[1.5px] border-[var(--text)] px-3 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] disabled:opacity-60 ${focusRing}`}
          >
            {voiceOn ? (
              <Volume2 aria-hidden="true" className="size-5" />
            ) : (
              <VolumeX aria-hidden="true" className="size-5" />
            )}
            {voiceOn ? "Voice on" : "Muted"}
          </button>
        </div>
      </aside>
    </div>
  );
}

function BelowDireButtons({
  who,
  onGettingWorse,
  onCheckNow,
}: {
  who: WhoIsHurt;
  onGettingWorse: () => void;
  onCheckNow: () => void;
}) {
  return (
    <>
      <button
        type="button"
        onClick={onGettingWorse}
        className={`${bigButton} border-[1.5px] border-[var(--emergency)] bg-[var(--surface)] text-[var(--primary)]`}
      >
        {gettingWorseLabel(who)}
      </button>
      <button type="button" onClick={onCheckNow} className={outlineButton}>
        {checkNowLabel(who)}
      </button>
    </>
  );
}
