import { prisma } from "@/server/utils/prisma";

// The fields the API returns for a focus session.
const sessionSelect = {
  id: true,
  todoId: true,
  durationSec: true,
  completed: true,
  startedAt: true,
} as const;

export const focusSessionRepository = {
  /** Finds the todo only if it belongs to this user. Used to stop sessions being linked to someone else's todo. */
  findOwnedTodo(userId: string, todoId: string) {
    return prisma.todo.findFirst({
      where: { id: todoId, userId },
      select: { id: true },
    });
  },

  create(data: {
    userId: string;
    todoId: string | null;
    durationSec: number;
    plannedSec: number;
    completed: boolean;
    startedAt: Date;
    endedAt: Date;
  }) {
    return prisma.focusSession.create({ data, select: sessionSelect });
  },

  /** The user's sessions since a date, newest first (capped at 2000). */
  listSince(userId: string, since: Date) {
    return prisma.focusSession.findMany({
      where: { userId, startedAt: { gte: since } },
      orderBy: { startedAt: "desc" },
      take: 2000,
      select: sessionSelect,
    });
  },

  /** Total focused seconds per todo, across all time. Free-focus sessions (no todo) are left out. */
  async totalsByTodo(userId: string) {
    const rows = await prisma.focusSession.groupBy({
      by: ["todoId"],
      where: { userId, todoId: { not: null } },
      _sum: { durationSec: true },
    });
    return rows.map((row) => ({
      todoId: row.todoId as string,
      seconds: row._sum.durationSec ?? 0,
    }));
  },

   /** Titles of the user's own todos, used to label the statistics. */
  findTodoTitles(userId: string, todoIds: string[]) {
    if (todoIds.length === 0) return Promise.resolve([] as { id: string; title: string }[]);
    return prisma.todo.findMany({
      where: { userId, id: { in: todoIds } },
      select: { id: true, title: true },
    });
  },
};