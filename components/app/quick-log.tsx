"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Mic, MicOff } from "lucide-react";
import { saveQuickLog } from "@/app/app/daily/actions";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { Tag } from "@/components/ui/tag";
import { feedbackFiled } from "@/lib/feedback";
import {
  formatActivityLine,
  formatMealLine,
  readQuickLog,
  type QuickLogEntry,
  type QuickLogResult,
} from "@/engine/quick-log";
import type { CustomFood } from "@/lib/meals";
import { cn } from "@/lib/utils";

/*
 * The quick log (UI-BRIEF 5.1): one sentence by text or voice. The reader runs
 * on the phone at once, so the answer never waits on the network; the entries
 * are saved in the background, and the sentence is kept if saving fails.
 */
type SaveStatus = "idle" | "saving" | "saved" | "error";

export type QuickLogInitial = {
  text?: string;
  result?: QuickLogResult | null;
  filed?: boolean;
  confirmed?: boolean;
  status?: SaveStatus;
};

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

function speechLanguage(language?: string): string {
  const chosen = language?.trim();
  if (chosen) return chosen;
  if (typeof navigator !== "undefined" && navigator.language) return navigator.language;
  return "en";
}

function joinSpeech(base: string, speech: string): string {
  const left = base.trimEnd();
  const right = speech.trim();
  if (!left) return right;
  if (!right) return base;
  return `${left} ${right}`;
}

function needsSpace(previous: string, next: string): boolean {
  if (!previous || !next) return false;
  return !/\s$/.test(previous) && !/^\s/.test(next);
}

function EntryRow({ entry }: { entry: QuickLogEntry }) {
  const line = entry.kind === "activity" ? formatActivityLine(entry) : formatMealLine(entry);
  const head = entry.kind === "activity" ? entry.label : entry.description;
  const rest = line.slice(head.length);
  return (
    <li className="border-b border-[var(--border)] py-3 last:border-b-0">
      <b className="font-[family-name:var(--fh)] font-extrabold">{head}</b>
      <span className="text-[var(--muted-foreground)]">{rest}</span>
    </li>
  );
}

export function QuickLog({
  weightKg,
  customFoods = [],
  language,
  initial,
  sample = false,
  prominent = false,
  soundEnabled = true,
}: {
  weightKg: number | null;
  customFoods?: readonly CustomFood[];
  language?: string;
  initial?: QuickLogInitial;
  sample?: boolean;
  prominent?: boolean;
  soundEnabled?: boolean;
}) {
  const router = useRouter();
  const id = React.useId();
  const labelId = `${id}-label`;
  const inputId = `${id}-qlog`;
  const hintId = `${id}-hint`;

  const initialResult = initial?.result ?? null;
  const [text, setText] = React.useState(initial?.text ?? initialResult?.sourceText ?? "");
  const [result, setResult] = React.useState<QuickLogResult | null>(initialResult);
  const [filed, setFiled] = React.useState(Boolean(initial?.filed ?? initialResult));
  const [confirmed, setConfirmed] = React.useState(Boolean(initial?.confirmed));
  const [status, setStatus] = React.useState<SaveStatus>(initial?.status ?? "idle");
  const [error, setError] = React.useState<string | null>(null);

  const [micSupported, setMicSupported] = React.useState(false);
  const [listening, setListening] = React.useState(false);
  const [micNote, setMicNote] = React.useState<string | null>(null);
  const [speechFinal, setSpeechFinal] = React.useState("");
  const [speechInterim, setSpeechInterim] = React.useState("");
  const [sayAgain, setSayAgain] = React.useState(false);
  const recognitionRef = React.useRef<SpeechRecognitionLike | null>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const overlayRef = React.useRef<HTMLDivElement>(null);
  const baseTextRef = React.useRef("");
  const speechFinalRef = React.useRef("");
  const speechInterimRef = React.useRef("");
  const heardSpeechRef = React.useRef(false);
  const errorCodeRef = React.useRef("");
  const savedIdsRef = React.useRef<string[]>([]);
  const pendingReplaceRef = React.useRef<string[]>([]);

  React.useEffect(() => {
    setMicSupported(getSpeechRecognition() !== null);
    return () => {
      recognitionRef.current?.abort();
    };
  }, []);

  const startListening = () => {
    const Ctor = getSpeechRecognition();
    if (!Ctor) {
      setMicSupported(false);
      setMicNote("Voice typing is not available in this browser. Type it instead.");
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }

    setMicNote(null);
    setSayAgain(false);
    errorCodeRef.current = "";
    heardSpeechRef.current = false;
    baseTextRef.current = text;
    speechFinalRef.current = "";
    speechInterimRef.current = "";
    setSpeechFinal("");
    setSpeechInterim("");

    const recognition = new Ctor();
    recognition.lang = speechLanguage(language);
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let final = "";
      let interim = "";
      for (let i = 0; i < event.results.length; i += 1) {
        const item = event.results[i];
        const transcript = item?.[0]?.transcript ?? "";
        if (item?.isFinal) final += transcript;
        else interim += transcript;
      }
      const finalText = final.trim();
      const interimText = interim.trim();
      if (finalText || interimText) {
        heardSpeechRef.current = true;
        setSayAgain(false);
      }
      speechFinalRef.current = finalText;
      speechInterimRef.current = interimText;
      setSpeechFinal(finalText);
      setSpeechInterim(interimText);
    };
    recognition.onerror = (event) => {
      const code = event.error ?? "";
      errorCodeRef.current = code;
      if (code === "not-allowed" || code === "service-not-allowed") {
        setMicNote("Microphone was refused. You can type it instead.");
      } else if (code === "no-speech") {
        setMicNote(null);
        setSayAgain(true);
      } else {
        setMicNote("Voice typing did not work. You can type it instead.");
      }
      setListening(false);
    };
    recognition.onend = () => {
      const spoken = speechFinalRef.current || speechInterimRef.current;
      if (spoken) {
        setText(joinSpeech(baseTextRef.current, spoken));
      } else if (!errorCodeRef.current || errorCodeRef.current === "no-speech") {
        setSayAgain(true);
      }
      speechFinalRef.current = "";
      speechInterimRef.current = "";
      setSpeechFinal("");
      setSpeechInterim("");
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
      setMicNote("Voice typing did not start. You can type it instead.");
    }
  };

  const persist = React.useCallback(
    async (entries: QuickLogEntry[], sentence: string, replaceIds: string[]) => {
      if (entries.length === 0) {
        setStatus("idle");
        return;
      }
      if (sample) {
        setStatus("saved");
        return;
      }
      setStatus("saving");
      setError(null);
      try {
        const saved = await saveQuickLog({
          entries,
          sourceText: sentence,
          replaceIds: replaceIds.length > 0 ? replaceIds : undefined,
        });
        if (saved.ok) {
          savedIdsRef.current = saved.ids;
          pendingReplaceRef.current = [];
          setStatus("saved");
          router.refresh();
        } else {
          setStatus("error");
          setError(saved.error);
        }
      } catch {
        setStatus("error");
        setError("Your log wasn't saved. Check your connection and try again.");
      }
    },
    [router, sample],
  );

  const handleSubmit = () => {
    const sentence = text.trim();
    if (!sentence) return;
    const parsed = readQuickLog(sentence, { weightKg, customFoods });
    setResult(parsed);
    setFiled(true);
    setConfirmed(false);
    setError(null);
    if (parsed.entries.length > 0) {
      feedbackFiled({ sound: soundEnabled });
      void persist(parsed.entries, parsed.sourceText, pendingReplaceRef.current);
    } else {
      setStatus("idle");
    }
  };

  const handleFix = () => {
    if (!result) return;
    pendingReplaceRef.current = savedIdsRef.current;
    savedIdsRef.current = [];
    setText(result.sourceText);
    setFiled(false);
    setResult(null);
    setConfirmed(false);
    setStatus("idle");
    setError(null);
    window.setTimeout(() => textareaRef.current?.focus(), 0);
  };

  const handleLogAnother = () => {
    setText("");
    setResult(null);
    setFiled(false);
    setConfirmed(false);
    setStatus("idle");
    setError(null);
    savedIdsRef.current = [];
    pendingReplaceRef.current = [];
    window.setTimeout(() => textareaRef.current?.focus(), 0);
  };

  const retrySave = () => {
    if (!result) return;
    void persist(result.entries, result.sourceText, pendingReplaceRef.current);
  };

  const entries = result?.entries ?? [];
  const unread = result?.unread ?? [];
  const finalSuffix = speechFinal
    ? `${needsSpace(text, speechFinal) ? " " : ""}${speechFinal}`
    : "";
  const interimSuffix = speechInterim
    ? `${needsSpace(text + finalSuffix, speechInterim) ? " " : ""}${speechInterim}`
    : "";

  return (
    <section
      className={cn(
        "rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)]",
        prominent ? "p-5 sm:p-6" : "p-5",
      )}
      aria-labelledby={labelId}
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <label
          id={labelId}
          htmlFor={inputId}
          className={cn(
            "font-[family-name:var(--fh)] font-extrabold",
            prominent ? "text-[length:var(--t-section)]" : "text-[length:var(--t-card)]",
          )}
        >
          Log your day
        </label>
        <div className="flex items-center gap-2">
          {sample ? (
            <Tag tone="plain" className="border border-[var(--border)]">
              Sample
            </Tag>
          ) : null}
          <Tag tone="daily">Quick log</Tag>
        </div>
      </div>

      {!filed ? (
        <>
          <div className="relative">
            {listening ? (
              <div
                ref={overlayRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden py-3.5 pr-28 pl-3.5 font-[family-name:var(--fb)] text-[length:var(--base)] leading-[1.45] break-words whitespace-pre-wrap text-[var(--primary)]"
              >
                {text}
                {finalSuffix}
                <span className="text-[var(--muted-foreground)]">{interimSuffix}</span>
              </div>
            ) : null}
            <textarea
              ref={textareaRef}
              id={inputId}
              value={text}
              onChange={(event) => {
                if (listening) baseTextRef.current = event.target.value;
                setText(event.target.value);
                if (sayAgain) setSayAgain(false);
              }}
              onScroll={(event) => {
                if (overlayRef.current) {
                  overlayRef.current.scrollTop = event.currentTarget.scrollTop;
                  overlayRef.current.scrollLeft = event.currentTarget.scrollLeft;
                }
              }}
              aria-describedby={hintId}
              placeholder={listening ? "" : "Ran 5 km in 28 minutes, 2 eggs"}
              className={cn(
                "block w-full resize-y rounded-[var(--r-btn)] border-[1.5px] border-[var(--input)] bg-[var(--surface)] py-3.5 pr-28 pl-3.5 font-[family-name:var(--fb)] text-[length:var(--base)] leading-[1.45] caret-[var(--primary)] outline-none placeholder:text-[var(--muted-foreground)] focus:border-2 focus:border-[var(--primary)] focus:py-[13px] focus:pr-[111px] focus:pl-[13px]",
                prominent ? "min-h-[120px]" : "min-h-[104px]",
                listening ? "text-transparent" : "text-[var(--primary)]",
              )}
            />
            <button
              type="button"
              onClick={startListening}
              disabled={!micSupported}
              aria-label={listening ? "Stop voice typing" : "Say it instead"}
              aria-pressed={listening}
              className={cn(
                "absolute top-2.5 right-2.5 flex min-h-11 items-center gap-1.5 rounded-full bg-[var(--sea-tint)] px-3 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold text-[var(--primary)] transition-transform hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] disabled:pointer-events-none disabled:opacity-50",
                listening && "bg-[var(--leaf-tint)]",
              )}
            >
              {listening ? (
                <MicOff aria-hidden="true" className="size-5" />
              ) : (
                <Mic aria-hidden="true" className="size-5" />
              )}
              <span>{listening ? "Stop" : "Voice"}</span>
            </button>
          </div>
          {listening ? (
            <p
              role="status"
              aria-live="polite"
              className="mt-1.5 text-[length:var(--t-small)] font-bold text-[var(--text)]"
            >
              Listening. Tap Stop when you finish, then check the words.
            </p>
          ) : null}
          {sayAgain ? (
            <p
              role="status"
              className="mt-1.5 text-[length:var(--t-small)] text-[var(--muted-foreground)]"
            >
              Say it again.
            </p>
          ) : null}
          {!micSupported ? (
            <p className="mt-1.5 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
              Voice typing is not available in this browser. Type it instead.
            </p>
          ) : null}
          {micNote ? (
            <p role="status" className="mt-1.5 text-[length:var(--t-small)] font-bold text-[var(--text)]">
              {micNote}
            </p>
          ) : null}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p
              id={hintId}
              className="min-w-0 font-[family-name:var(--fb)] text-[length:var(--t-small)] leading-[1.4] text-[var(--muted-foreground)]"
            >
              One sentence is enough. Anything it can&apos;t read, it shows back to you.
            </p>
            <Button
              type="button"
              size={prominent ? "lg" : "default"}
              className={prominent ? "w-full sm:w-auto" : undefined}
              onClick={handleSubmit}
              disabled={!text.trim() || listening}
            >
              Log it
            </Button>
          </div>
        </>
      ) : (
        <div>
          <h3 className="font-[family-name:var(--fh)] text-[length:var(--t-card)] font-extrabold">
            {entries.length > 0 ? "Filed" : "Nothing filed"}
          </h3>

          {entries.length > 0 ? (
            <ul className="mt-2 border-t border-[var(--border)]">
              {entries.map((entry, index) => (
                <EntryRow key={`${entry.kind}-${index}`} entry={entry} />
              ))}
            </ul>
          ) : null}

          {unread.length > 0 ? (
            <div className="mt-3">
              <p className="text-[length:var(--t-small)] font-bold">Couldn&apos;t read</p>
              <ul className="mt-1 grid gap-1">
                {unread.map((part, index) => (
                  <li
                    key={`${part}-${index}`}
                    className="text-[length:var(--t-small)] italic text-[var(--muted-foreground)]"
                  >
                    {part}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {status === "saving" ? (
            <p role="status" className="mt-3 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
              Saving…
            </p>
          ) : null}
          {status === "saved" ? (
            <Notice kind="saved" className="mt-3">
              Saved to your day.
            </Notice>
          ) : null}
          {status === "error" ? (
            <Notice kind="error" className="mt-3" title="Not saved.">
              {error ?? "Your log wasn't saved. Check your connection and try again."} Your sentence is still here.
            </Notice>
          ) : null}

          {status === "error" && result ? (
            <p className="mt-2 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
              {result.sourceText}
            </p>
          ) : null}

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            {!confirmed ? (
              <>
                {entries.length > 0 ? (
                  <Button
                    type="button"
                    variant={status === "saved" ? "secondary" : "default"}
                    onClick={() => setConfirmed(true)}
                  >
                    That&apos;s right
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleFix}
                  disabled={status === "saving"}
                >
                  Fix
                </Button>
              </>
            ) : (
              <Button type="button" variant="outline" onClick={handleLogAnother}>
                Log another
              </Button>
            )}
            {status === "error" ? (
              <Button type="button" variant="outline" onClick={retrySave}>
                Try again
              </Button>
            ) : null}
          </div>
        </div>
      )}
    </section>
  );
}
