"use client";
// Right-hand side of the focus screen: the selected day's sessions as a timeline, and a 4-week progress heatmap.
import { useMemo, useState } from "react";
import { addDays, format, isSameDay, parseISO, startOfDay, startOfWeek, subDays, subWeeks } from "date-fns";
import type { Todo } from "@/features/todos/lib";
import { cn } from "@/lib/utils";
import { FocusCard, FocusCardTitle } from "./FocusCard";
import { formatDuration } from "./format";
import type { FocusSessionDto } from "./hooks";

// numbers behind the cards
const DAILY_GOAL_MIN = 120;
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Heatmap cell colours, from "no focus" to "lots of focus". */
const HEAT_CLASSES = ["bg-white/[0.06]", "bg-brand/25", "bg-brand/50", "bg-brand/75", "bg-brand"] as const;

type DayTotals = Map<string, number>;

const dayKey = (d: Date) => format(d, "yyyy-MM-dd");

/** Focused seconds per local day. */
function dailyTotals(sessions: FocusSessionDto[]): DayTotals {
  const totals: DayTotals = new Map();
  for (const s of sessions) {
    const key = dayKey(parseISO(s.startedAt));
    totals.set(key, (totals.get(key) ?? 0) + s.durationSec);
  }
  return totals;
}

function heatLevel(seconds: number) {
  if (seconds <= 0) return 0;
  const minutes = seconds / 60;
  return minutes < 15 ? 1 : minutes < 45 ? 2 : minutes < 90 ? 3 : 4;
}

/** The last 4 weeks as rows of Monday to Sunday cells. */
function heatmapWeeks(totals: DayTotals, now = new Date(), weeks = 4) {
  const start = startOfWeek(subWeeks(now, weeks - 1), { weekStartsOn: 1 });
  const today = startOfDay(now);
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const date = addDays(start, w * 7 + d);
      return { date, seconds: totals.get(dayKey(date)) ?? 0, future: date > today };
    })
  );
}

function currentWeekSeconds(totals: DayTotals, now = new Date()) {
  const start = startOfWeek(now, { weekStartsOn: 1 });
  let sum = 0;
  for (let i = 0; i < 7; i++) sum += totals.get(dayKey(addDays(start, i))) ?? 0;
  return sum;
}

/** Days in a row with focus time, counting back from today (or yesterday if today has none yet). */
function focusStreak(totals: DayTotals, now = new Date()) {
  let cursor = now;
  if (!(totals.get(dayKey(cursor)) ?? 0)) cursor = subDays(cursor, 1);
  let streak = 0;
  while ((totals.get(dayKey(cursor)) ?? 0) > 0) {
    streak++;
    cursor = subDays(cursor, 1);
  }
  return streak;
}

// ---------- selected day: chips, goal bar and session timeline ----------
function DayCard({ sessions, todos, totals }: { sessions: FocusSessionDto[]; todos: Todo[]; totals: DayTotals }) {
  const [selected, setSelected] = useState(() => startOfDay(new Date()));
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => subDays(startOfDay(new Date()), 6 - i)), []);
  const titles = useMemo(() => new Map(todos.map((t) => [t.id, t.title] as const)), [todos]);

  const daySessions = useMemo(
    () =>
      sessions
        .filter((s) => isSameDay(parseISO(s.startedAt), selected))
        .sort((a, b) => parseISO(a.startedAt).getTime() - parseISO(b.startedAt).getTime()),
    [sessions, selected]
  );

  const totalSec = totals.get(dayKey(selected)) ?? 0;
  const goalPct = Math.min(100, Math.round((totalSec / 60 / DAILY_GOAL_MIN) * 100));

  return (
    <FocusCard>
      <div className="grid grid-cols-7 gap-2">
        {days.map((d) => {
          const active = isSameDay(d, selected);
          const hasFocus = (totals.get(dayKey(d)) ?? 0) > 0;
          return (
            <button
              key={dayKey(d)}
              type="button"
              onClick={() => setSelected(d)}
              aria-pressed={active}
              className={cn(
                "flex flex-col items-center rounded-xl py-2 transition",
                active ? "bg-brand text-white shadow-lg shadow-brand/30" : "bg-white/5 text-slate-300 hover:bg-white/10"
              )}
            >
              <span className="text-[10px] uppercase opacity-80">{format(d, "EEE")}</span>
              <span className="text-base font-bold">{format(d, "d")}</span>
              <span className={cn("mt-1 h-1 w-1 rounded-full", hasFocus ? (active ? "bg-white" : "bg-mint") : "bg-transparent")} />
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/10 pt-4 text-sm">
        <span className="text-slate-400">
          {daySessions.length} {daySessions.length === 1 ? "session" : "sessions"}
        </span>
        <span className="font-semibold text-white">{formatDuration(totalSec)} focus</span>
      </div>

      <div className="mt-3">
        <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-linear-to-r from-brand to-plum transition-all" style={{ width: `${goalPct}%` }} />
        </div>
        <p className="mt-1.5 text-xs text-slate-500">
          {goalPct}% of your {DAILY_GOAL_MIN / 60}h daily goal
        </p>
      </div>

      <div className="mt-4 max-h-72 space-y-3 overflow-y-auto pr-1">
        {daySessions.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">No focus sessions on this day.</p>
        ) : (
          daySessions.map((s) => {
            const minutes = s.durationSec / 60;
            const title = (s.todoId && titles.get(s.todoId)) || "Free focus";
            return (
              <div key={s.id} className="flex gap-3">
                <span className="w-16 shrink-0 pt-1 text-[11px] text-slate-500">{format(parseISO(s.startedAt), "h:mm a")}</span>
                <div
                  className="min-w-0 flex-1 rounded-xl bg-linear-to-br from-brand/80 to-plum/80 px-4 py-2.5 text-white"
                  style={{ minHeight: Math.min(160, Math.max(52, Math.round(minutes * 1.8))) }}
                >
                  <p className="truncate text-sm font-medium">{title}</p>
                  <p className="text-xs text-white/75">
                    {formatDuration(s.durationSec)}
                    {!s.completed && " · stopped early"}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </FocusCard>
  );
}

// ---------- progress: 4-week heatmap, this week's total and the streak ----------
function ProgressCard({ totals }: { totals: DayTotals }) {
  const { weeks, weekSeconds, streak } = useMemo(
    () => ({
      weeks: heatmapWeeks(totals),
      weekSeconds: currentWeekSeconds(totals),
      streak: focusStreak(totals),
    }),
    [totals]
  );

  return (
    <FocusCard>
      <FocusCardTitle
        aside={<span className="rounded-full border border-brand/50 px-3 py-1 text-xs font-medium text-brand">Last 4 weeks</span>}
      >
        Progress report
      </FocusCardTitle>

      <div className="grid grid-cols-7 gap-2 text-center text-[11px] text-slate-500">
        {WEEKDAYS.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>

      <div className="mt-2 grid grid-cols-7 gap-2">
        {weeks.flat().map((cell) => (
          <div
            key={cell.date.toISOString()}
            title={`${format(cell.date, "EEE, MMM d")}: ${cell.seconds > 0 ? formatDuration(cell.seconds) : "no focus"}`}
            className={cn("aspect-square rounded-lg", HEAT_CLASSES[heatLevel(cell.seconds)], cell.future && "opacity-30")}
          />
        ))}
      </div>

      <div className="mt-4 flex items-center gap-1.5 text-xs text-slate-500">
        <span>Less</span>
        {HEAT_CLASSES.map((c) => (
          <span key={c} className={cn("h-3 w-3 rounded", c)} />
        ))}
        <span>More</span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
        <div>
          <p className="text-xs text-slate-500">This week</p>
          <p className="text-lg font-semibold text-white">{formatDuration(weekSeconds)}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Day streak</p>
          <p className="text-lg font-semibold text-white">
            {streak} {streak === 1 ? "day" : "days"}
          </p>
        </div>
      </div>
    </FocusCard>
  );
}

export function FocusInsights({ sessions, todos }: { sessions: FocusSessionDto[]; todos: Todo[] }) {
  const totals = useMemo(() => dailyTotals(sessions), [sessions]);
  return (
    <div className="space-y-4">
      <DayCard sessions={sessions} todos={todos} totals={totals} />
      <ProgressCard totals={totals} />
    </div>
  );
}