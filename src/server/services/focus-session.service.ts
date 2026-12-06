import { AppError } from "@/server/utils/AppError";
import type {
  CreateFocusSessionInput,
  FocusDailyStat,
  FocusOverviewResponse,
  FocusSessionResponse,
  FocusStatsResponse,
} from "@/server/dto/focus-session.dto";
import { focusSessionRepository } from "@/server/repositories/focus-session.repository";

const DAY_MS = 24 * 60 * 60 * 1000;

// "en-CA" formats dates as YYYY-MM-DD, in whichever time zone we ask for.
const dayFormatter = (timeZone: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });

/** The last `days` calendar days ending at todayKey, oldest first (plain date maths, so DST cannot skip a day). */
function recentDayKeys(todayKey: string, days: number) {
  const [y, m, d] = todayKey.split("-").map(Number);
  return Array.from({ length: days }, (_, i) =>
    new Date(Date.UTC(y, m - 1, d - (days - 1 - i))).toISOString().slice(0, 10)
  );
}

export const focusSessionService = {
  async recordSession(userId: string, input: CreateFocusSessionInput): Promise<FocusSessionResponse> {
    // A session can only be linked to the user's own todo. (The DTO already checked the numbers and dates.)
    if (input.todoId) {
      const todo = await focusSessionRepository.findOwnedTodo(userId, input.todoId);
      if (!todo) throw AppError.badRequest("Todo not found");
    }

    return focusSessionRepository.create({
      userId,
      todoId: input.todoId,
      durationSec: input.durationSec,
      plannedSec: input.plannedSec,
      completed: input.completed,
      startedAt: input.startedAt,
      endedAt: input.endedAt,
    });
  },

  async getOverview(userId: string, days: number): Promise<FocusOverviewResponse> {
    const since = new Date(Date.now() - days * DAY_MS);
    const [sessions, totalsByTodo] = await Promise.all([
      focusSessionRepository.listSince(userId, since),
      focusSessionRepository.totalsByTodo(userId),
    ]);
    return { sessions, totalsByTodo };
  },

  /** Daily focus statistics for the last `days` days, with days counted in the user's time zone. */
  async getStats(userId: string, days: number, timeZone: string): Promise<FocusStatsResponse> {
    const format = dayFormatter(timeZone);
    const now = new Date();
    const todayKey = format.format(now);

    // Fetch one extra day so sessions near midnight are not lost to time zone differences.
    const sessions = await focusSessionRepository.listSince(userId, new Date(now.getTime() - (days + 1) * DAY_MS));

    const daily = new Map<string, FocusDailyStat>(
      recentDayKeys(todayKey, days).map((date) => [date, { date, seconds: 0, sessions: 0, completed: 0 }])
    );
    const tasks = new Map<string | null, { seconds: number; sessions: number }>();
    let totalSec = 0;
    let sessionCount = 0;
    let completedSessions = 0;

    for (const s of sessions) {
      const day = daily.get(format.format(s.startedAt));
      if (!day) continue; // outside the requested range

      day.seconds += s.durationSec;
      day.sessions += 1;
      totalSec += s.durationSec;
      sessionCount += 1;
      if (s.completed) {
        day.completed += 1;
        completedSessions += 1;
      }

      const task = tasks.get(s.todoId) ?? { seconds: 0, sessions: 0 };
      task.seconds += s.durationSec;
      task.sessions += 1;
      tasks.set(s.todoId, task);
    }

    const todoIds = Array.from(tasks.keys()).filter((id): id is string => id !== null);
    const titles = new Map(
      (await focusSessionRepository.findTodoTitles(userId, todoIds)).map((t) => [t.id, t.title] as const)
    );

    const byTask = Array.from(tasks.entries())
      .map(([todoId, value]) => ({
        todoId,
        title: todoId ? (titles.get(todoId) ?? "Deleted task") : "Free focus",
        ...value,
      }))
      .sort((a, b) => b.seconds - a.seconds)
      .slice(0, 8);

    const today = daily.get(todayKey);
    return {
      rangeDays: days,
      timeZone,
      totalSec,
      sessionCount,
      completedSessions,
      stoppedSessions: sessionCount - completedSessions,
      averageSessionSec: sessionCount > 0 ? Math.round(totalSec / sessionCount) : 0,
      today: { seconds: today?.seconds ?? 0, sessions: today?.sessions ?? 0 },
      daily: Array.from(daily.values()),
      byTask,
    };
  },
};