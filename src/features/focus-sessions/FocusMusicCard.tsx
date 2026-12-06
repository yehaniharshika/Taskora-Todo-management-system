"use client";
// Relaxing sounds: previous / play-pause / next, a volume slider and quick pick buttons.
import { useEffect, useState } from "react";
import type { ComponentType } from "react";
import { CloudRain, Headphones, Music2, Pause, Play, SkipBack, SkipForward, Volume2, Waves, Wind } from "lucide-react";
import { cn } from "@/lib/utils";
import { FocusCard, FocusCardTitle } from "./FocusCard";
import { useFocus } from "./FocusProvider";
import { SOUNDS, type SoundDef } from "./sounds";

const ICONS: Record<SoundDef["id"], ComponentType<{ className?: string }>> = {
  lofi: Headphones,
  rain: CloudRain,
  nature: Waves,
  white: Wind,
  piano: Music2,
};

export function FocusMusicCard() {
  const { sound, volume, playSound, setVolume } = useFocus();
  const [picked, setPicked] = useState<SoundDef["id"]>("rain");

  // Follow the sound that is actually playing.
  useEffect(() => {
    if (sound !== "off") setPicked(sound);
  }, [sound]);

  const playing = sound !== "off";
  const index = Math.max(0, SOUNDS.findIndex((s) => s.id === picked));
  const current = SOUNDS[index];

  function step(direction: 1 | -1) {
    const next = SOUNDS[(index + direction + SOUNDS.length) % SOUNDS.length];
    setPicked(next.id);
    if (playing) void playSound(next.id);
  }

  return (
    <FocusCard>
      <FocusCardTitle
        aside={
          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-xs font-medium",
              playing ? "bg-mint/15 text-mint" : "bg-white/10 text-slate-400"
            )}
          >
            {playing ? "Playing" : "Paused"}
          </span>
        }
      >
        Music
      </FocusCardTitle>

      <p className="truncate text-sm font-medium text-slate-100">{current.label}</p>
      <p className="text-xs text-slate-500">{current.kind === "synth" ? "Generated live, works offline" : "From your own audio file"}</p>

      <label className="mt-4 flex items-center gap-3 text-slate-400">
        <Volume2 className="h-4 w-4 shrink-0" />
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={volume}
          onChange={(e) => setVolume(Number(e.target.value))}
          aria-label="Volume"
          className="h-1.5 w-full cursor-pointer accent-brand"
        />
      </label>

      <div className="mt-4 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => step(-1)}
          aria-label="Previous sound"
          className="text-slate-300 transition hover:text-white"
        >
          <SkipBack className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => void playSound(playing ? "off" : picked)}
          aria-label={playing ? "Pause music" : "Play music"}
          className="flex h-12 w-12 items-center justify-center rounded-full bg-linear-to-br from-brand to-plum text-white shadow-lg shadow-brand/30 transition hover:scale-105"
        >
          {playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 translate-x-0.5" />}
        </button>
        <button
          type="button"
          onClick={() => step(1)}
          aria-label="Next sound"
          className="text-slate-300 transition hover:text-white"
        >
          <SkipForward className="h-5 w-5" />
        </button>
      </div>

      <div className="mt-4 grid grid-cols-5 gap-2">
        {SOUNDS.map((s) => {
          const Icon = ICONS[s.id];
          const active = picked === s.id;
          return (
            <button
              key={s.id}
              type="button"
              title={s.label}
              aria-label={s.label}
              aria-pressed={active}
              onClick={() => {
                setPicked(s.id);
                void playSound(s.id);
              }}
              className={cn(
                "flex aspect-square items-center justify-center rounded-xl transition",
                active ? "bg-brand text-white" : "bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white"
              )}
            >
              <Icon className="h-4 w-4" />
            </button>
          );
        })}
      </div>
    </FocusCard>
  );
}