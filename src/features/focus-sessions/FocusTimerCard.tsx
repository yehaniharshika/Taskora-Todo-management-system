"use client";
// The clock-style timer: the coloured wedge is the time that is left, the hand points at its end.
import { useState } from "react";
import { Pause, Play, RotateCcw, Settings2, SkipForward } from "lucide-react";
import { cn } from "@/lib/utils";
import { FocusCard } from "./FocusCard";
import { useFocus, type Phase } from "./FocusProvider";
import { formatClock } from "./format";

const PHASES: Record<Phase, { label: string; action: string; from: string; to: string; button: string }> = {
  focus: {
    label: "Focus",
    action: "Start session",
    from: "--color-brand",
    to: "--color-plum",
    button: "from-brand to-plum text-white shadow-brand/30",
  },
  short: {
    label: "Short break",
    action: "Start break",
    from: "--color-mint",
    to: "--color-sky",
    button: "from-mint to-sky text-ink shadow-mint/30",
  },
  long: {
    label: "Long break",
    action: "Start break",
    from: "--color-sky",
    to: "--color-brand",
    button: "from-sky to-brand text-ink shadow-sky/30",
  },
};

// Quick choices for the focus length. Anything else can be typed in the settings.
const FOCUS_PRESETS = [
  { label: "25 min", minutes: 25 },
  { label: "30 min", minutes: 30 },
  { label: "1 hour", minutes: 60 },
  { label: "2 hours", minutes: 120 },
] as const;

function Clock({ progress, from, to }: { progress: number; from: string; to: string }) {
  const remaining = Math.min(1, Math.max(0, 1 - progress)); // fraction of the time still left
  const C = 150;
  const R = 92;
  const theta = remaining * 360;
  const rad = (theta * Math.PI) / 180;
  const ex = C + R * Math.sin(rad);
  const ey = C - R * Math.cos(rad);
  const wedge = `M${C} ${C} L${C} ${C - R} A${R} ${R} 0 ${theta > 180 ? 1 : 0} 1 ${ex.toFixed(2)} ${ey.toFixed(2)} Z`;

  return (
    <svg viewBox="0 0 300 300" className="mx-auto h-auto w-full max-w-84" aria-hidden>
      <defs>
        <linearGradient id="focus-wedge" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: `var(${from})` }} />
          <stop offset="1" style={{ stopColor: `var(${to})` }} />
        </linearGradient>
      </defs>

      {Array.from({ length: 60 }, (_, i) => {
        const a = (i * 6 * Math.PI) / 180;
        const cardinal = i % 15 === 0;
        const major = i % 5 === 0;
        const r1 = 130;
        const r2 = cardinal ? 106 : major ? 114 : 122;
        return (
          <line
            key={i}
            x1={C + r1 * Math.sin(a)}
            y1={C - r1 * Math.cos(a)}
            x2={C + r2 * Math.sin(a)}
            y2={C - r2 * Math.cos(a)}
            strokeWidth={cardinal ? 4 : major ? 3 : 2}
            strokeLinecap="round"
            className={cardinal ? "stroke-white/60" : major ? "stroke-white/35" : "stroke-white/15"}
          />
        );
      })}

      <circle cx={C} cy={C} r={R} className="fill-white/10" />
      {remaining >= 0.9995 ? (
        <circle cx={C} cy={C} r={R} fill="url(#focus-wedge)" />
      ) : (
        remaining > 0 && <path d={wedge} fill="url(#focus-wedge)" />
      )}

      <g transform={`rotate(${theta} ${C} ${C})`}>
        <line x1={C} y1={C} x2={C} y2={C - R - 8} strokeWidth="6" strokeLinecap="round" className="stroke-sun" />
      </g>
      <circle cx={C} cy={C} r="20" className="fill-white/20" />
      <circle cx={C} cy={C} r="12" className="fill-white" />
    </svg>
  );
}

const numberInput =
  "mt-1 w-full rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-center text-sm font-semibold text-white outline-none focus:border-brand disabled:opacity-50";

export function FocusTimerCard() {
  const { state, settings, updateSettings, switchPhase, start, pause, resume, reset, skipBreak } = useFocus();
  const [showSettings, setShowSettings] = useState(false);

  const idle = state.status === "idle";
  const meta = PHASES[state.phase];
  const progress = state.totalMs > 0 ? 1 - state.remainingMs / state.totalMs : 0;
  const filledDots = state.phase === "long" ? settings.longEvery : state.cycle % settings.longEvery;
  const isCustomLength = !FOCUS_PRESETS.some((p) => p.minutes === settings.focusMin);

  const primary =
    "inline-flex min-w-[12rem] items-center justify-center gap-2 rounded-xl px-8 py-3 text-base font-semibold transition hover:-translate-y-0.5 active:translate-y-0";
  const round =
    "flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition enabled:hover:bg-white/20 disabled:opacity-30";

  return (
    <FocusCard className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-full bg-black/30 p-1">
          {(Object.keys(PHASES) as Phase[]).map((p) => (
            <button
              key={p}
              type="button"
              disabled={!idle}
              onClick={() => switchPhase(p)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-sm font-medium transition disabled:cursor-not-allowed",
                state.phase === p ? "bg-white text-slate-900" : "text-slate-300 enabled:hover:bg-white/10"
              )}
            >
              {PHASES[p].label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setShowSettings((v) => !v)}
          aria-label="Timer settings"
          aria-expanded={showSettings}
          className={round}
        >
          <Settings2 className="h-5 w-5" />
        </button>
      </div>

      {state.phase === "focus" && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2" role="group" aria-label="Focus length">
          {FOCUS_PRESETS.map((p) => {
            const active = settings.focusMin === p.minutes;
            return (
              <button
                key={p.minutes}
                type="button"
                disabled={!idle}
                aria-pressed={active}
                onClick={() => updateSettings({ ...settings, focusMin: p.minutes })}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-sm font-medium transition disabled:cursor-not-allowed",
                  active ? "bg-brand text-white shadow-md shadow-brand/30" : "bg-white/5 text-slate-300 enabled:hover:bg-white/10 disabled:opacity-50"
                )}
              >
                {p.label}
              </button>
            );
          })}
          {isCustomLength && (
            <button
              type="button"
              onClick={() => setShowSettings(true)}
              className="rounded-full bg-brand px-3.5 py-1.5 text-sm font-medium text-white shadow-md shadow-brand/30"
            >
              {settings.focusMin} min
            </button>
          )}
        </div>
      )}

      {showSettings && (
        <div className="animate-pop-in mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-black/30 p-4 sm:grid-cols-4">
          {(
            [
              ["Focus (min)", "focusMin"],
              ["Short break", "shortMin"],
              ["Long break", "longMin"],
              ["Long break every", "longEvery"],
            ] as const
          ).map(([label, key]) => (
            <label key={key} className="block text-xs font-medium text-slate-400">
              {label}
              <input
                type="number"
                inputMode="numeric"
                disabled={!idle}
                value={settings[key]}
                onChange={(e) => updateSettings({ ...settings, [key]: Number(e.target.value) })}
                className={numberInput}
              />
            </label>
          ))}
          <p className="col-span-full text-xs text-slate-500">
            {idle ? "Focus can be 1 to 240 minutes." : "Stop the timer to change these."}
          </p>
        </div>
      )}

      <div className="mt-4">
        <Clock progress={progress} from={meta.from} to={meta.to} />
      </div>

      <div className="mt-2 text-center">
        <p className="text-5xl font-semibold tabular-nums text-slate-100 sm:text-6xl">{formatClock(state.remainingMs)}</p>
      </div>

      <div
        className="mt-4 flex items-center justify-center gap-2"
        aria-label={`${filledDots} of ${settings.longEvery} sessions done`}
      >
        {Array.from({ length: settings.longEvery }, (_, i) => (
          <span key={i} className={cn("h-2 w-2 rounded-full transition-colors", i < filledDots ? "bg-brand" : "bg-white/15")} />
        ))}
      </div>

      <div className="mt-5 flex items-center justify-center gap-3">
        <button type="button" onClick={reset} disabled={idle} aria-label="Reset timer" className={round}>
          <RotateCcw className="h-5 w-5" />
        </button>

        {state.status === "running" ? (
          <button type="button" onClick={pause} className={cn(primary, "bg-white/10 text-white ring-1 ring-white/20 hover:bg-white/15")}>
            <Pause className="h-5 w-5" /> Pause
          </button>
        ) : (
          <button
            type="button"
            onClick={state.status === "paused" ? resume : start}
            className={cn(primary, "bg-linear-to-r shadow-lg", meta.button)}
          >
            <Play className="h-5 w-5" /> {state.status === "paused" ? "Resume" : meta.action}
          </button>
        )}

        <button type="button" onClick={skipBreak} disabled={state.phase === "focus"} aria-label="Skip break" className={round}>
          <SkipForward className="h-5 w-5" />
        </button>
      </div>
    </FocusCard>
  );
}