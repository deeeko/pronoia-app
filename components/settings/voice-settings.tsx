"use client";

import * as React from "react";
import { Volume2 } from "lucide-react";
import { saveSettings } from "@/app/app/settings/actions";
import { useSaveStatus } from "@/components/join/save-status";
import { ShowMeHow } from "@/components/guides/show-me-how";
import { SettingsDeepLink } from "@/components/settings/settings-deep-link";
import {
  BackToSettings,
  SettingsCard,
  ToggleRow,
  focusRing,
} from "@/components/settings/ui";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { speechSupported, speakText } from "@/components/emergency/speech";
import {
  SPOKEN_REPLIES_OPTIONS,
  VOICE_STORAGE_KEY,
  formatVoiceSpeed,
  parseStoredVoice,
  serializeStoredVoice,
  type PersonSettings,
  type SpokenReplies,
  type StoredVoice,
} from "@/lib/settings";
import { cn } from "@/lib/utils";

type VoiceOption = StoredVoice & { default?: boolean };

const SAMPLE_SENTENCE = "This is how I will read to you.";

function sameVoice(a: StoredVoice, b: StoredVoice): boolean {
  return a.voiceURI === b.voiceURI || (a.name === b.name && a.lang === b.lang);
}

export function VoiceSettings({
  initial,
  sample = false,
  sampleVoices = [],
}: {
  initial: PersonSettings;
  sample?: boolean;
  sampleVoices?: StoredVoice[];
}) {
  const [spokenReplies, setSpokenReplies] = React.useState<SpokenReplies>(initial.spokenReplies);
  const [speed, setSpeed] = React.useState(initial.voiceSpeed);
  const [listening, setListening] = React.useState(initial.listening);
  const [notice, setNotice] = React.useState<{ kind: "saved" | "error"; message: string } | null>(
    null,
  );
  const { state, run } = useSaveStatus();
  const [speechOk, setSpeechOk] = React.useState(true);
  const [voices, setVoices] = React.useState<VoiceOption[]>(() =>
    sample ? sampleVoices.map((voice) => ({ ...voice, default: false })) : [],
  );
  const [chosen, setChosen] = React.useState<StoredVoice | null>(
    sample ? (sampleVoices[0] ?? null) : null,
  );
  const [voiceChecked, setVoiceChecked] = React.useState(sample);
  const savedSpeedRef = React.useRef(initial.voiceSpeed);

  React.useEffect(() => {
    if (sample) return;
    const stored = parseStoredVoice(
      (() => {
        try {
          return window.localStorage.getItem(VOICE_STORAGE_KEY);
        } catch {
          return null;
        }
      })(),
    );
    setChosen(stored);
    setVoiceChecked(true);
  }, [sample]);

  React.useEffect(() => {
    if (sample) return;
    if (!speechSupported()) {
      setSpeechOk(false);
      return;
    }
    setSpeechOk(true);
    const load = () => {
      const list = window.speechSynthesis
        .getVoices()
        .filter((voice) => voice.lang.toLowerCase().startsWith("en"))
        .map((voice) => ({
          voiceURI: voice.voiceURI,
          name: voice.name,
          lang: voice.lang,
          default: voice.default,
        }));
      setVoices(list);
    };
    load();
    window.speechSynthesis.addEventListener("voiceschanged", load);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", load);
  }, [sample]);

  const persist = React.useCallback(
    async (patch: Parameters<typeof saveSettings>[0]) =>
      run(() => (sample ? Promise.resolve({ ok: true as const }) : saveSettings(patch))),
    [run, sample],
  );

  React.useEffect(() => {
    if (Math.abs(speed - savedSpeedRef.current) < 0.001) return;
    const timer = window.setTimeout(() => {
      void persist({ voiceSpeed: speed }).then((result) => {
        if (result.ok) savedSpeedRef.current = speed;
      });
    }, 400);
    return () => window.clearTimeout(timer);
  }, [speed, persist]);

  const chooseSpokenReplies = async (value: SpokenReplies) => {
    const previous = spokenReplies;
    setSpokenReplies(value);
    const result = await persist({ spokenReplies: value });
    if (!result.ok) setSpokenReplies(previous);
  };

  const savedMissing =
    voiceChecked &&
    chosen !== null &&
    voices.length > 0 &&
    !voices.some((voice) => sameVoice(voice, chosen));
  const effectiveChosen = savedMissing ? null : chosen;

  const chooseVoice = (voice: StoredVoice) => {
    setChosen(voice);
    if (!sample) {
      try {
        window.localStorage.setItem(VOICE_STORAGE_KEY, serializeStoredVoice(voice));
      } catch {
        // The choice still works for this visit; the phone's storage is full or blocked.
      }
    }
    setNotice(null);
    void run(() => Promise.resolve({ ok: true as const }));
  };

  const usePhoneDefault = () => {
    setChosen(null);
    if (!sample) {
      try {
        window.localStorage.removeItem(VOICE_STORAGE_KEY);
      } catch {
        // Nothing else to clear.
      }
    }
    setNotice(null);
    void run(() => Promise.resolve({ ok: true as const }));
  };

  const playVoice = (voice: StoredVoice) => {
    if (!speechSupported()) {
      setNotice({ kind: "error", message: "This browser cannot read aloud." });
      return;
    }
    speakText(SAMPLE_SENTENCE, { voice, rate: speed });
  };

  const testVoice = () => {
    if (!speechSupported()) {
      setNotice({ kind: "error", message: "This browser cannot read aloud." });
      return;
    }
    speakText(SAMPLE_SENTENCE, { rate: speed, voice: effectiveChosen });
  };

  const handleListening = async (next: boolean) => {
    setNotice(null);
    if (!next) {
      setListening(false);
      const result = await persist({ listening: false });
      if (!result.ok) setListening(true);
      return;
    }
    if (sample) {
      setListening(true);
      await persist({ listening: true });
      return;
    }
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== "function"
    ) {
      setNotice({ kind: "error", message: "This browser cannot ask for the microphone." });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
    } catch {
      setNotice({
        kind: "error",
        message: "Microphone was refused. Listening stays off.",
      });
      return;
    }
    setListening(true);
    const result = await persist({ listening: true });
    if (!result.ok) setListening(false);
  };

  return (
    <div className="mx-auto grid w-full max-w-[720px] gap-4 lg:gap-5">
      <BackToSettings />
      <SettingsDeepLink />
      <SettingsCard title="Voice" sample={sample} status={state}>
        <div className="grid gap-5">
          <div id="spoken-replies" className="scroll-mt-24">
            <h3 className="font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold">
              Spoken replies
            </h3>
            <div
              role="radiogroup"
              aria-label="Spoken replies"
              className="mt-2 grid gap-2 sm:grid-cols-3"
            >
              {SPOKEN_REPLIES_OPTIONS.map((option) => {
                const selected = spokenReplies === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => void chooseSpokenReplies(option.value)}
                    className={cn(
                      "min-h-11 rounded-[var(--r-btn)] border-[1.5px] px-3 font-[family-name:var(--fh)] text-[length:var(--t-small)] font-extrabold transition-colors",
                      selected
                        ? "border-[var(--text)] bg-[var(--sea-tint)] text-[var(--primary)]"
                        : "border-[var(--border)] bg-[var(--surface)] text-[var(--primary)] hover:border-[var(--input)]",
                      focusRing,
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
              Everywhere reads on every screen that speaks. Emergencies only reads inside the
              emergency flow. Off keeps voice quiet.
            </p>
            <ShowMeHow href="/app/guides/how-the-quick-log-reads-a-sentence" />
          </div>

          <div id="voice" className="scroll-mt-24 border-t border-[var(--border)] pt-4">
            <h3 className="font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold">
              Voice
            </h3>
            {!speechOk ? (
              <p className="mt-2 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                This browser cannot read aloud. You can still choose the other voice settings.
              </p>
            ) : null}
            {savedMissing && chosen ? (
              <Notice kind="warning" className="mt-2">
                Your saved voice, {chosen.name}, is not on this phone. The phone&apos;s standard
                voice will be used.
              </Notice>
            ) : null}

            <div className="mt-2 flex min-h-14 items-center justify-between gap-3 border-b border-[var(--border)] py-2.5">
              <div className="min-w-0">
                <b className="block font-[family-name:var(--fb)]">Phone standard voice</b>
                <span className="block text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                  The voice your phone uses for English.
                </span>
              </div>
              <Button
                type="button"
                variant={effectiveChosen ? "outline" : "secondary"}
                size="xs"
                aria-pressed={!effectiveChosen}
                onClick={usePhoneDefault}
              >
                {effectiveChosen ? "Use" : "In use"}
              </Button>
            </div>

            {voices.length === 0 && speechOk ? (
              <p className="mt-2 text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                No English voices were found on this phone yet. The phone&apos;s standard voice
                will be used.
              </p>
            ) : null}

            {voices.length > 0 ? (
              <ul>
                {voices.map((voice) => {
                  const selected =
                    effectiveChosen !== null && sameVoice(voice, effectiveChosen);
                  return (
                    <li
                      key={`${voice.voiceURI}-${voice.name}`}
                      className="flex min-h-14 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-[var(--border)] py-2.5 last:border-b-0"
                    >
                      <div className="min-w-0 flex-1">
                        <b className="block font-[family-name:var(--fb)]">{voice.name}</b>
                        <span className="block text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                          {voice.lang}
                          {voice.default ? " · phone default" : ""}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon-sm"
                          aria-label={`Play ${voice.name}`}
                          onClick={() => playVoice(voice)}
                        >
                          <Volume2 aria-hidden="true" className="size-5" />
                        </Button>
                        <Button
                          type="button"
                          variant={selected ? "secondary" : "outline"}
                          size="xs"
                          aria-pressed={selected}
                          onClick={() => chooseVoice(voice)}
                        >
                          {selected ? "Chosen" : "Use"}
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>

          <div id="speed" className="scroll-mt-24 border-t border-[var(--border)] pt-4">
            <div className="flex items-center justify-between gap-3">
              <label
                htmlFor="voiceSpeed"
                className="font-[family-name:var(--fh)] text-[length:var(--base)] font-extrabold"
              >
                Speed
              </label>
              <span className="num text-[length:var(--base)] font-medium">
                {formatVoiceSpeed(speed)}
              </span>
            </div>
            <input
              id="voiceSpeed"
              type="range"
              min="0.5"
              max="2"
              step="0.1"
              value={speed}
              onChange={(event) => setSpeed(Number(event.target.value))}
              aria-valuetext={formatVoiceSpeed(speed)}
              className="mt-1 h-11 w-full cursor-pointer accent-[var(--primary)]"
            />
            <div className="mt-1 flex flex-wrap items-center gap-2.5">
              <Button type="button" variant="outline" size="sm" onClick={testVoice}>
                Test
              </Button>
              <p className="text-[length:var(--t-small)] text-[var(--muted-foreground)]">
                In an emergency, speed is held between <span className="num">0.8A-</span> and{" "}
                <span className="num">1.25A-</span>.
              </p>
            </div>
          </div>

          <div id="listening" className="scroll-mt-24 border-t border-[var(--border)] pt-4">
            <ToggleRow
              label="Listening (speak instead of typing)"
              hint="Starts off until the microphone is allowed."
              checked={listening}
              onChange={(next) => void handleListening(next)}
            />
          </div>

          {notice ? (
            <Notice
              kind={notice.kind}
              role={notice.kind === "error" ? "alert" : "status"}
            >
              {notice.message}
            </Notice>
          ) : null}
        </div>
      </SettingsCard>
    </div>
  );
}
