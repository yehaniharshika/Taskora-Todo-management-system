"use client";
// Global Pomodoro timer. It lives above the pages, so the countdown and the music keep going while you navigate.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { useToast } from "@/components/ui/Toaster";
import { isSoundEnabled, playNotificationSound } from "@/lib/notification-sound";
import { formatClock } from "./format";
import { FOCUS_DATA_KEY } from "./hooks";
import { ambient, SOUNDS, type SoundId } from "./sounds";

export type Phase = "focus" | "short" | "long";
export type Status = "idle" | "running" | "paused";

export interface FocusSettings {
  focusMin: number;
  shortMin: number;
  longMin: number;
  longEvery: number; // long break after this many focus sessions
}
export const DEFAULT_SETTINGS: FocusSettings = { focusMin: 25, shortMin: 5, longMin: 15, longEvery: 4 };

export interface TimerState {
  phase: Phase;
  status: Status;
  totalMs: number;
  remainingMs: number;
  endAt: number | null; // epoch ms when the countdown hits zero (only while running)
  startedAt: number | null; // when this phase was first started
  todoId: string | null;
  cycle: number; // focus sessions finished since the last long break
}

interface FocusContextValue {
  state: TimerState;
  settings: FocusSettings;
  updateSettings: (next: FocusSettings) => void;
  selectTodo: (id: string | null) => void;
  switchPhase: (phase: Phase) => void;
  start: () => void;
  pause: () => void;
  resume: () => void;
  reset: () => void;
  skipBreak: () => void;
  sound: SoundId;
  volume: number;
  playSound: (id: SoundId) => Promise<void>;
  setVolume: (v: number) => void;
}

const STATE_KEY = "taskora:focus:state:v1";
const SETTINGS_KEY = "taskora:focus:settings:v1";
const VOLUME_KEY = "taskora:focus:volume:v1";

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Math.round(Number.isFinite(n) ? n : min)));

function phaseMs(phase: Phase, cfg: FocusSettings) {
  const minutes = phase === "focus" ? cfg.focusMin : phase === "short" ? cfg.shortMin : cfg.longMin;
  return minutes * 60_000;
}

function idleState(phase: Phase, cfg: FocusSettings, todoId: string | null, cycle: number): TimerState {
  const total = phaseMs(phase, cfg);
  return { phase, status: "idle", totalMs: total, remainingMs: total, endAt: null, startedAt: null, todoId, cycle };
}

// The phase that follows when the current one ends.
function nextAfter(s: TimerState, cfg: FocusSettings): TimerState {
  if (s.phase === "focus") {
    const cycle = s.cycle + 1;
    return idleState(cycle % cfg.longEvery === 0 ? "long" : "short", cfg, s.todoId, cycle);
  }
  return idleState("focus", cfg, s.todoId, s.phase === "long" ? 0 : s.cycle);
}

function elapsedMs(s: TimerState) {
  const remaining = s.status === "running" && s.endAt ? Math.max(0, s.endAt - Date.now()) : s.remainingMs;
  return s.totalMs - remaining;
}

function isTimerState(v: unknown): v is TimerState {
  if (!v || typeof v !== "object") return false;
  const s = v as Record<string, unknown>;
  return (
    (s.phase === "focus" || s.phase === "short" || s.phase === "long") &&
    (s.status === "idle" || s.status === "running" || s.status === "paused") &&
    typeof s.totalMs === "number" &&
    typeof s.remainingMs === "number" &&
    typeof s.cycle === "number" &&
    (s.endAt === null || typeof s.endAt === "number") &&
    (s.startedAt === null || typeof s.startedAt === "number") &&
    (s.todoId === null || typeof s.todoId === "string")
  );
}

function notify(title: string, body: string) {
  try {
    if (typeof Notification !== "undefined" && Notification.permission === "granted" && document.hidden) {
      new Notification(title, { body });
    }
  } catch {
    /* notifications unavailable */
  }
}

const PHASE_LABEL: Record<Phase, string> = { focus: "Focus", short: "Short break", long: "Long break" };

const FocusContext = createContext<FocusContextValue | null>(null);

export function FocusProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const toast = useToast();

  const [settings, setSettings] = useState<FocusSettings>(DEFAULT_SETTINGS);
  const [state, setState] = useState<TimerState>(() => idleState("focus", DEFAULT_SETTINGS, null, 0));
  const [sound, setSound] = useState<SoundId>("off");
  const [volume, setVolumeState] = useState(0.5);
  const [hydrated, setHydrated] = useState(false);

  // Refs hold the latest values so timer callbacks never read stale state.
  const stateRef = useRef(state);
  const settingsRef = useRef(settings);
  const restoredRef = useRef(false);
  const titleRef = useRef<string | null>(null);

  const commit = useCallback((next: TimerState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  // Saves a focus session on the server. Sessions under one minute are ignored.
  const saveSession = useCallback(
    async (s: TimerState, focusedMs: number, completed: boolean) => {
      const durationSec = Math.round(focusedMs / 1000);
      if (durationSec < 60 || !s.startedAt) return;
      try {
        await api("/api/focus-sessions", {
          method: "POST",
          body: {
            todoId: s.todoId,
            durationSec,
            plannedSec: Math.round(s.totalMs / 1000),
            completed,
            startedAt: new Date(s.startedAt).toISOString(),
            endedAt: new Date().toISOString(),
          },
        });
        await queryClient.invalidateQueries({ queryKey: FOCUS_DATA_KEY });
      } catch {
        toast.error("Could not save your focus session");
      }
    },
    [queryClient, toast]
  );

  // The running phase reached zero.
  const completePhase = useCallback(() => {
    const s = stateRef.current;
    if (s.status !== "running") return;
    commit(nextAfter(s, settingsRef.current));

    const wasFocus = s.phase === "focus";
    if (wasFocus) void saveSession(s, s.totalMs, true);
    if (isSoundEnabled()) playNotificationSound();
    const title = wasFocus ? "Focus session complete" : "Break is over";
    const body = wasFocus ? "Nice work. Time for a break." : "Ready for the next focus session?";
    toast.success(`${title}. ${body}`);
    notify(title, body);
  }, [commit, saveSession, toast]);

  // Restore settings, volume and a timer that was running when the page was closed or refreshed.
  useEffect(() => {
    if (restoredRef.current) return;
    restoredRef.current = true;
    try {
      let cfg = DEFAULT_SETTINGS;
      const rawSettings = localStorage.getItem(SETTINGS_KEY);
      if (rawSettings) cfg = { ...DEFAULT_SETTINGS, ...JSON.parse(rawSettings) };
      setSettings(cfg);
      settingsRef.current = cfg;

      const rawVolume = Number(localStorage.getItem(VOLUME_KEY));
      if (rawVolume > 0 && rawVolume <= 1) {
        setVolumeState(rawVolume);
        ambient.setVolume(rawVolume);
      }

      const saved: unknown = JSON.parse(localStorage.getItem(STATE_KEY) ?? "null");
      if (isTimerState(saved)) {
        if (saved.status === "running" && saved.endAt) {
          const remaining = saved.endAt - Date.now();
          commit({ ...saved, remainingMs: Math.max(0, remaining) });
          if (remaining <= 0) completePhase(); // finished while the tab was closed
        } else if (saved.status === "paused") {
          commit(saved);
        } else {
          commit(idleState(saved.phase, cfg, saved.todoId, saved.cycle));
        }
      }
    } catch {
      /* ignore broken saved data */
    }
    setHydrated(true);
  }, [commit, completePhase]);

  // Save the timer so a refresh does not lose it.
  const pausedRemaining = state.status === "paused" ? state.remainingMs : 0;
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(stateRef.current));
    } catch {
      /* storage unavailable */
    }
  }, [hydrated, state.phase, state.status, state.totalMs, state.endAt, state.startedAt, state.todoId, state.cycle, pausedRemaining]);

  // Countdown: derived from the end time, so a throttled background tab does not drift.
  useEffect(() => {
    if (state.status !== "running" || state.endAt === null) return;
    const id = window.setInterval(() => {
      const s = stateRef.current;
      if (s.status !== "running" || s.endAt === null) return;
      const remaining = Math.max(0, s.endAt - Date.now());
      if (remaining <= 0) {
        completePhase();
        return;
      }
      commit({ ...s, remainingMs: remaining });
    }, 250);
    return () => window.clearInterval(id);
  }, [state.status, state.endAt, completePhase, commit]);

  // Show the countdown in the browser tab title while a timer is running.
  const secondsLeft = Math.ceil(state.remainingMs / 1000);
  useEffect(() => {
    if (state.status === "running") {
      if (titleRef.current === null) titleRef.current = document.title;
      document.title = `${formatClock(secondsLeft * 1000)} · ${PHASE_LABEL[state.phase]}`;
    } else if (titleRef.current !== null) {
      document.title = titleRef.current;
      titleRef.current = null;
    }
  }, [state.status, state.phase, secondsLeft]);

  // Stop the music when the app unmounts (for example on logout).
  useEffect(() => () => ambient.stop(), []);

  const updateSettings = useCallback(
    (next: FocusSettings) => {
      const cfg: FocusSettings = {
        focusMin: clamp(next.focusMin, 1, 240),
        shortMin: clamp(next.shortMin, 1, 30),
        longMin: clamp(next.longMin, 1, 60),
        longEvery: clamp(next.longEvery, 2, 8),
      };
      setSettings(cfg);
      settingsRef.current = cfg;
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(cfg));
      } catch {
        /* storage unavailable */
      }
      const s = stateRef.current;
      if (s.status === "idle") commit(idleState(s.phase, cfg, s.todoId, s.cycle));
    },
    [commit]
  );

  const selectTodo = useCallback(
    (id: string | null) => {
      const s = stateRef.current;
      if (s.status === "idle") commit({ ...s, todoId: id });
    },
    [commit]
  );

  const switchPhase = useCallback(
    (phase: Phase) => {
      const s = stateRef.current;
      if (s.status === "idle") commit(idleState(phase, settingsRef.current, s.todoId, s.cycle));
    },
    [commit]
  );

  const start = useCallback(() => {
    const s = stateRef.current;
    if (s.status !== "idle") return;
    const now = Date.now();
    commit({ ...s, status: "running", endAt: now + s.remainingMs, startedAt: now });
    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      void Notification.requestPermission();
    }
  }, [commit]);

  const pause = useCallback(() => {
    const s = stateRef.current;
    if (s.status !== "running" || s.endAt === null) return;
    commit({ ...s, status: "paused", remainingMs: Math.max(0, s.endAt - Date.now()), endAt: null });
  }, [commit]);

  const resume = useCallback(() => {
    const s = stateRef.current;
    if (s.status !== "paused") return;
    commit({ ...s, status: "running", endAt: Date.now() + s.remainingMs });
  }, [commit]);

  // Reset stops the timer. Focus time done so far is still saved.
  const reset = useCallback(() => {
    const s = stateRef.current;
    if (s.status === "idle") return;
    if (s.phase === "focus") void saveSession(s, elapsedMs(s), false);
    commit(idleState(s.phase, settingsRef.current, s.todoId, s.cycle));
  }, [commit, saveSession]);

  const skipBreak = useCallback(() => {
    const s = stateRef.current;
    if (s.phase === "focus") return;
    commit(nextAfter(s, settingsRef.current));
  }, [commit]);

  const playSound = useCallback(
    async (id: SoundId) => {
      if (id === "off") {
        ambient.stop();
        setSound("off");
        return;
      }
      const def = SOUNDS.find((s) => s.id === id);
      if (!def) return;
      const ok = await ambient.play(def); // started straight from the click, so the browser allows it
      if (ok) {
        setSound(id);
      } else {
        setSound("off");
        toast.error(`Could not play "${def.label}". Is the file in ${def.hint}?`);
      }
    },
    [toast]
  );

  const setVolume = useCallback((v: number) => {
    ambient.setVolume(v);
    setVolumeState(v);
    try {
      localStorage.setItem(VOLUME_KEY, String(v));
    } catch {
      /* storage unavailable */
    }
  }, []);

  const value = useMemo<FocusContextValue>(
    () => ({
      state,
      settings,
      updateSettings,
      selectTodo,
      switchPhase,
      start,
      pause,
      resume,
      reset,
      skipBreak,
      sound,
      volume,
      playSound,
      setVolume,
    }),
    [state, settings, updateSettings, selectTodo, switchPhase, start, pause, resume, reset, skipBreak, sound, volume, playSound, setVolume]
  );

  return <FocusContext.Provider value={value}>{children}</FocusContext.Provider>;
}

export function useFocus() {
  const ctx = useContext(FocusContext);
  if (!ctx) throw new Error("useFocus must be used inside FocusProvider");
  return ctx;
}