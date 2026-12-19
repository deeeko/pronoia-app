import {
  VOICE_STORAGE_KEY,
  clampEmergencySpeed,
  clampVoiceSpeed,
  parseStoredVoice,
  type StoredVoice,
} from "@/lib/settings";

export function speechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function readChosenVoice(): StoredVoice | null {
  if (typeof window === "undefined") return null;
  try {
    return parseStoredVoice(window.localStorage.getItem(VOICE_STORAGE_KEY));
  } catch {
    return null;
  }
}

export type SpeakOptions = {
  rate?: number;
  emergency?: boolean;
  voice?: StoredVoice | null;
};

export function speakText(text: string, options: SpeakOptions = {}): void {
  if (!speechSupported()) return;
  const synthesis = window.speechSynthesis;
  synthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const requestedRate = options.rate ?? 1;
  utterance.rate = options.emergency
    ? clampEmergencySpeed(requestedRate)
    : clampVoiceSpeed(requestedRate);

  const chosen = options.voice ?? readChosenVoice();
  if (chosen) {
    const voices = synthesis.getVoices();
    const match =
      voices.find((voice) => voice.voiceURI === chosen.voiceURI) ??
      voices.find((voice) => voice.name === chosen.name && voice.lang === chosen.lang);
    if (match) {
      utterance.voice = match;
      utterance.lang = match.lang;
    } else {
      utterance.lang = chosen.lang || "en";
    }
  } else {
    utterance.lang = (typeof document !== "undefined" && document.documentElement.lang) || "en";
  }

  synthesis.speak(utterance);
}

export function stopSpeech(): void {
  if (speechSupported()) window.speechSynthesis.cancel();
}
