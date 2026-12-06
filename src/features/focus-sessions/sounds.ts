// Ambient sound engine. Rain, ocean waves and white noise are generated with the Web Audio API (no files, works
// offline). Lo-fi and piano are normal audio files you put in public/audio/.
export type SoundId = "off" | "lofi" | "rain" | "nature" | "white" | "piano";

export interface SoundDef {
  id: Exclude<SoundId, "off">;
  label: string;
  hint: string;
  kind: "synth" | "file";
  src?: string;
}

export const SOUNDS: SoundDef[] = [
  { id: "lofi", label: "Lo-fi beats", hint: "public/audio/lofi.mp3", kind: "file", src: "/audio/lofi.mp3" },
  { id: "rain", label: "Rain", hint: "Generated", kind: "synth" },
  { id: "nature", label: "Ocean waves", hint: "Generated", kind: "synth" },
  { id: "white", label: "White noise", hint: "Generated", kind: "synth" },
  { id: "piano", label: "Piano", hint: "public/audio/piano.mp3", kind: "file", src: "/audio/piano.mp3" },
];

type Stop = () => void;

function noiseBuffer(ctx: AudioContext, brown: boolean) {
  const length = ctx.sampleRate * 5;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    if (brown) {
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3;
    } else {
      data[i] = white;
    }
  }
  return buffer;
}

function buildSynth(ctx: AudioContext, master: GainNode, id: SoundDef["id"]): Stop {
  const out = ctx.createGain();
  out.gain.value = 0;
  out.gain.setTargetAtTime(1, ctx.currentTime, 0.4); // soft fade in
  out.connect(master);
  const sources: AudioScheduledSourceNode[] = [];

  const noise = (brown: boolean) => {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(ctx, brown);
    src.loop = true;
    src.start();
    sources.push(src);
    return src;
  };
  const filter = (type: BiquadFilterType, frequency: number) => {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = frequency;
    return f;
  };
  const gain = (value: number) => {
    const g = ctx.createGain();
    g.gain.value = value;
    return g;
  };
  // Slowly moves a parameter up and down (used for rain variation and ocean waves).
  const lfo = (hz: number, depth: number, target: AudioParam) => {
    const osc = ctx.createOscillator();
    osc.frequency.value = hz;
    const amount = gain(depth);
    osc.connect(amount);
    amount.connect(target);
    osc.start();
    sources.push(osc);
  };

  if (id === "white") {
    noise(false).connect(gain(0.3)).connect(out);
  } else if (id === "rain") {
    const level = gain(0.5);
    noise(false).connect(filter("highpass", 900)).connect(filter("lowpass", 9000)).connect(level).connect(out);
    lfo(0.13, 0.08, level.gain);
  } else {
    const waves = gain(0.3);
    noise(true).connect(filter("lowpass", 700)).connect(waves).connect(out);
    lfo(0.09, 0.22, waves.gain);
    const foam = gain(0.06);
    noise(false).connect(filter("highpass", 2500)).connect(foam).connect(out);
    lfo(0.09, 0.05, foam.gain);
  }

  return () => {
    out.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
    setTimeout(() => {
      sources.forEach((s) => {
        try {
          s.stop();
        } catch {
          /* already stopped */
        }
      });
      out.disconnect();
    }, 600);
  };
}

class AmbientEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private stopCurrent: Stop | null = null;
  private audio: HTMLAudioElement | null = null;
  private volume = 0.5;

  private context() {
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  setVolume(v: number) {
    this.volume = v;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
    if (this.audio) this.audio.volume = v;
  }

  stop() {
    this.stopCurrent?.();
    this.stopCurrent = null;
  }

  /** Call this from a click handler, browsers block audio that starts without a user gesture. */
  async play(def: SoundDef): Promise<boolean> {
    this.stop();
    try {
      if (def.kind === "file" && def.src) {
        const audio = new Audio(def.src);
        audio.loop = true;
        audio.volume = this.volume;
        await audio.play(); // rejects if the file is missing
        this.audio = audio;
        this.stopCurrent = () => {
          audio.pause();
          this.audio = null;
        };
        return true;
      }
      const ctx = this.context();
      if (!ctx || !this.master) return false;
      this.stopCurrent = buildSynth(ctx, this.master, def.id);
      return true;
    } catch {
      return false;
    }
  }
}

export const ambient = new AmbientEngine();