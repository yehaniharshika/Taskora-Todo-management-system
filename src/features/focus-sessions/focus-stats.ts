// Helpers that turn raw focus sessions into the numbers the focus screen shows.
import { addDays, format, parseISO, startOfDay, startOfWeek, subDays, subWeeks } from "date-fns";
import type { FocusSessionDto } from "./hooks";

export const DAILY_GOAL_MIN = 120;

/** Heatmap cell colours, from "no focus" to "lots of focus". */
export const HEAT_CLASSES = ["bg-white/[0.06]", "bg-brand/25", "bg-brand/50", "bg-brand/75", "bg-brand"] as const;

export const dayKey = (d: Date) => format(d, "yyyy-MM-dd");

/** Focused seconds per local day. */
export function dailyTotals(sessions: FocusSessionDto[]) {
  const totals = new Map<string, number>();
  for (const s of sessions) {
    const key = dayKey(parseISO(s.startedAt));
    totals.set(key, (totals.get(key) ?? 0) + s.durationSec);
  }
  return totals;
}

export function heatLevel(seconds: number) {
  if (seconds <= 0) return 0;
  const minutes = seconds / 60;
  return minutes < 15 ? 1 : minutes < 45 ? 2 : minutes < 90 ? 3 : 4;
}

/** The last `weeks` weeks as rows of Monday to Sunday cells. */
export function heatmapWeeks(totals: Map<string, number>, now = new Date(), weeks = 4) {
  const start = startOfWeek(subWeeks(now, weeks - 1), { weekStartsOn: 1 });
  const today = startOfDay(now);
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const date = addDays(start, w * 7 + d);
      return { date, seconds: totals.get(dayKey(date)) ?? 0, future: date > today };
    })
  );
}

export function currentWeekSeconds(totals: Map<string, number>, now = new Date()) {
  const start = startOfWeek(now, { weekStartsOn: 1 });
  let sum = 0;
  for (let i = 0; i < 7; i++) sum += totals.get(dayKey(addDays(start, i))) ?? 0;
  return sum;
}

/** Days in a row with focus time, counting back from today (or yesterday if today has none yet). */
export function focusStreak(totals: Map<string, number>, now = new Date()) {
  let cursor = now;
  if (!(totals.get(dayKey(cursor)) ?? 0)) cursor = subDays(cursor, 1);
  let streak = 0;
  while ((totals.get(dayKey(cursor)) ?? 0) > 0) {
    streak++;
    cursor = subDays(cursor, 1);
  }
  return streak;
}