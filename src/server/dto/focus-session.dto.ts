import { z } from "zod";

/** Rules for focus sessions. The Pomodoro screen follows the same limits */
export const FOCUS_LIMITS = {
  minSessionSec: 60, // shorter sessions are not worth tracking
  maxSessionSec: 4 * 60 * 60, // one session never goes past 4 hours
  toleranceSec: 5, // rounding and timer drift
  clockSkewMs: 5 * 60 * 1000, // how far "in the future" a device clock may be
  defaultRangeDays: 30,
  maxRangeDays: 90,
  defaultStatsDays: 7,
} as const;

const isValidTimeZone = (tz: string) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};

const seconds = (label: string) =>
  z
    .number()
    .int(`${label} must be a whole number of seconds`)
    .min(FOCUS_LIMITS.minSessionSec, `${label} must be at least ${FOCUS_LIMITS.minSessionSec / 60} minute`)
    .max(FOCUS_LIMITS.maxSessionSec, `${label} cannot be longer than ${FOCUS_LIMITS.maxSessionSec / 3600} hours`);

// Request: save one focus session
export const createFocusSessionSchema = z
  .object({
    // The todo this session was spent on. null means free focus.
    todoId: z
      .string()
      .min(1, "todoId cannot be empty")
      .nullish()
      .transform((v) => v ?? null),
    durationSec: seconds("Focused time"), // seconds actually focused
    plannedSec: seconds("Planned time"), 
    completed: z.boolean(), // true = the timer ran to zero, false = stopped early
    startedAt: z.coerce.date(),
    endedAt: z.coerce.date(),
  })
  .superRefine((s, ctx) => {
    const issue = (path: keyof typeof s, message: string) =>
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message });
    const tolerance = FOCUS_LIMITS.toleranceSec;
    const wallSec = (s.endedAt.getTime() - s.startedAt.getTime()) / 1000;

    if (s.durationSec > s.plannedSec + tolerance) {
      issue("durationSec", "Focused time cannot be longer than the planned time");
    }
    if (s.completed && s.durationSec + tolerance < s.plannedSec) {
      issue("completed", "A completed session must cover the full planned time");
    }
    if (s.endedAt < s.startedAt) {
      issue("endedAt", "A session cannot end before it starts");
    } else if (wallSec + tolerance < s.durationSec) {
      // Pauses make the wall-clock time longer than the focus time, never shorter.
      issue("durationSec", "Focused time cannot be longer than the time between start and end");
    }
    if (s.startedAt.getTime() > Date.now() + FOCUS_LIMITS.clockSkewMs) {
      issue("startedAt", "A session cannot start in the future");
    }
  });
export type CreateFocusSessionInput = z.infer<typeof createFocusSessionSchema>;

// Request: GET /api/focus-sessions?days=30
export const focusOverviewQuerySchema = z.object({
  days: z.coerce
    .number()
    .int("days must be a whole number")
    .min(1, "days must be at least 1")
    .max(FOCUS_LIMITS.maxRangeDays, `days cannot be more than ${FOCUS_LIMITS.maxRangeDays}`)
    .default(FOCUS_LIMITS.defaultRangeDays),
});
export type FocusOverviewQuery = z.infer<typeof focusOverviewQuerySchema>;

// Request: GET /api/focus-sessions/stats?days=7&tz=Asia/Colombo
// tz decides where one "day" starts and ends, so the daily numbers match the user's own calendar.
export const focusStatsQuerySchema = z.object({
  days: z.coerce
    .number()
    .int("days must be a whole number")
    .min(1, "days must be at least 1")
    .max(FOCUS_LIMITS.maxRangeDays, `days cannot be more than ${FOCUS_LIMITS.maxRangeDays}`)
    .default(FOCUS_LIMITS.defaultStatsDays),
  tz: z.string().max(64).refine(isValidTimeZone, "Unknown time zone").default("UTC"),
});
export type FocusStatsQuery = z.infer<typeof focusStatsQuerySchema>;

// Responses DTOs
export interface FocusSessionResponse {
  id: string;
  todoId: string | null;
  durationSec: number;
  completed: boolean;
  startedAt: Date;
}

export interface FocusTodoTotal {
  todoId: string;
  seconds: number;
}

export interface FocusOverviewResponse {
  sessions: FocusSessionResponse[];
  totalsByTodo: FocusTodoTotal[];
}

export interface FocusDailyStat {
  date: string; // YYYY-MM-DD in the user's time zone
  seconds: number;
  sessions: number;
  completed: number;
}

export interface FocusTaskStat {
  todoId: string | null;
  title: string;
  seconds: number;
  sessions: number;
}

export interface FocusStatsResponse {
  rangeDays: number;
  timeZone: string;
  totalSec: number;
  sessionCount: number;
  completedSessions: number;
  stoppedSessions: number;
  averageSessionSec: number;
  today: { seconds: number; sessions: number };
  daily: FocusDailyStat[]; // one entry per day, oldest first, empty days included
  byTask: FocusTaskStat[]; // most focused first
}