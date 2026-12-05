// Notification sounds made with the Web Audio API, so no audio files are needed. Call from a click handler.
const SOUND_KEY = "taskora:sound";
const SOUND_TYPE_KEY = "taskora:sound-type";

export type SoundId = "chime" | "bell" | "pop" | "ding" | "melody" | "alert";

export const SOUND_OPTIONS: Array<{ id: SoundId; label: string; description: string }> = [
  { id: "chime", label: "Chime", description: "Soft two-note chime" },
  { id: "bell", label: "Bell", description: "Ringing bell tone" },
  { id: "pop", label: "Pop", description: "Short, quick bubble" },
  { id: "ding", label: "Ding", description: "Single clear ding" },
  { id: "melody", label: "Melody", description: "Three rising notes" },
  { id: "alert", label: "Alert", description: "Two sharp beeps" },
];

interface Tone {
  freq: number;
  /** seconds after the sound starts */
  at: number;
  /** length in seconds */
  dur: number;
  type?: OscillatorType;
  gain?: number;
  /** slide the pitch to this frequency over the note */
  endFreq?: number;
}

const TONES: Record<SoundId, Tone[]> = {
  chime: [
    { freq: 880, at: 0, dur: 0.5, gain: 0.22 },
    { freq: 1318.5, at: 0.16, dur: 0.5, gain: 0.22 },
  ],
  bell: [
    { freq: 1046.5, at: 0, dur: 1.1, gain: 0.2 },
    { freq: 2093, at: 0, dur: 0.8, gain: 0.08 },
    { freq: 2886, at: 0, dur: 0.5, gain: 0.05 },
  ],
  pop: [{ freq: 420, endFreq: 980, at: 0, dur: 0.14, gain: 0.3 }],
  ding: [{ freq: 1568, at: 0, dur: 0.7, type: "triangle", gain: 0.2 }],
  melody: [
    { freq: 523.25, at: 0, dur: 0.35, gain: 0.2 },
    { freq: 659.25, at: 0.18, dur: 0.35, gain: 0.2 },
    { freq: 783.99, at: 0.36, dur: 0.6, gain: 0.2 },
  ],
  alert: [
    { freq: 740, at: 0, dur: 0.18, type: "square", gain: 0.08 },
    { freq: 740, at: 0.26, dur: 0.18, type: "square", gain: 0.08 },
  ],
};

export function isSoundEnabled() {
  try {
    return localStorage.getItem(SOUND_KEY) !== "off";
  } catch {
    return true;
  }
}

export function setSoundEnabled(on: boolean) {
  try {
    localStorage.setItem(SOUND_KEY, on ? "on" : "off");
  } catch {
    /* storage unavailable */
  }
}

export function getSoundType(): SoundId {
  try {
    const saved = localStorage.getItem(SOUND_TYPE_KEY);
    return SOUND_OPTIONS.some((o) => o.id === saved) ? (saved as SoundId) : "chime";
  } catch {
    return "chime";
  }
}

export function setSoundType(id: SoundId) {
  try {
    localStorage.setItem(SOUND_TYPE_KEY, id);
  } catch {
    /* storage unavailable */
  }
}

let audio: AudioContext | null = null;

/** Plays the chosen sound (or the one passed in, e.g. for previews). Always plays; check isSoundEnabled() first. */
export function playNotificationSound(id: SoundId = getSoundType()) {
  try {
    const Ctor =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    audio ??= new Ctor();
    const ctx = audio;
    if (ctx.state === "suspended") void ctx.resume();

    const start = ctx.currentTime;
    for (const n of TONES[id] ?? TONES.chime) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = start + n.at;
      osc.type = n.type ?? "sine";
      osc.frequency.setValueAtTime(n.freq, t);
      if (n.endFreq) osc.frequency.exponentialRampToValueAtTime(n.endFreq, t + n.dur);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(n.gain ?? 0.22, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + n.dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + n.dur + 0.05);
    }
  } catch {
    /* audio not available */
  }
}