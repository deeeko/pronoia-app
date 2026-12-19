/*
 * Small haptic and sound cues for emergency taps and quick-log filing.
 * Browser only, never autoplay: the AudioContext is made on the first call,
 * which always comes from a user gesture. Unsupported browsers ignore it.
 */
export type FeedbackKind = "tap" | "filed" | "urgency" | "dire" | "beat";

export const FEEDBACK_VIBRATE: Record<FeedbackKind, number | readonly number[]> = {
  tap: 8,
  filed: 12,
  urgency: 16,
  dire: [50, 35, 50, 35, 90],
  beat: 30,
};

export function feedbackPatternFor(kind: FeedbackKind): number | readonly number[] {
  return FEEDBACK_VIBRATE[kind];
}

export function feedbackSoundAllowed(sound: boolean | undefined): boolean {
  return sound !== false;
}

let audioContext: AudioContext | null = null;

function vibrate(pattern: number | readonly number[]): void {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  try {
    navigator.vibrate(typeof pattern === "number" ? pattern : [...pattern]);
  } catch {
    // Vibration can be blocked; the visual cue is still there.
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (audioContext) return audioContext;
  const w = window as typeof window & { webkitAudioContext?: typeof AudioContext };
  const Ctor = window.AudioContext ?? w.webkitAudioContext;
  if (!Ctor) return null;
  try {
    audioContext = new Ctor();
    return audioContext;
  } catch {
    return null;
  }
}

function playTick({
  frequency = 560,
  duration = 0.035,
  volume = 0.03,
}: {
  frequency?: number;
  duration?: number;
  volume?: number;
} = {}): void {
  const context = getAudioContext();
  if (!context) return;
  try {
    if (context.state === "suspended") void context.resume().catch(() => {});
    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.01);
    oscillator.onended = () => {
      try {
        oscillator.disconnect();
        gain.disconnect();
      } catch {
        // Already disconnected.
      }
    };
  } catch {
    // Audio can be blocked; the visual cue is still there.
  }
}

export function feedbackTap(options: { sound?: boolean } = {}): void {
  vibrate(FEEDBACK_VIBRATE.tap);
  if (feedbackSoundAllowed(options.sound)) {
    playTick({ frequency: 560, duration: 0.032, volume: 0.025 });
  }
}

export function feedbackFiled(options: { sound?: boolean } = {}): void {
  vibrate(FEEDBACK_VIBRATE.filed);
  if (feedbackSoundAllowed(options.sound)) {
    playTick({ frequency: 500, duration: 0.03, volume: 0.022 });
  }
}

export function feedbackUrgency(
  level: "dire" | "urgent" | "soon" | "self-care",
  options: { sound?: boolean } = {},
): void {
  const dire = level === "dire";
  vibrate(dire ? FEEDBACK_VIBRATE.dire : FEEDBACK_VIBRATE.urgency);
  if (feedbackSoundAllowed(options.sound)) {
    playTick(
      dire
        ? { frequency: 420, duration: 0.05, volume: 0.04 }
        : { frequency: 620, duration: 0.035, volume: 0.03 },
    );
  }
}

export function feedbackCompressionBeat(muted: boolean): void {
  if (muted) return;
  vibrate(FEEDBACK_VIBRATE.beat);
  playTick({ frequency: 660, duration: 0.055, volume: 0.05 });
}
