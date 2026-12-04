// Database access for todos (Prisma queries only). Every query is scoped to the owner's userId.
import type { Prisma, Priority, TodoStatus } from "@prisma/client";
import { prisma } from "@/server/utils/prisma";

export interface TodoFilters {
  search?: string;
  status: "ALL" | TodoStatus;
  priority: "ALL" | Priority;
  sort: "newest" | "oldest" | "dueDate" | "priority";
}

export interface TodoCreateData {
  userId: string;
  title: string;
  description: string | null;
  priority: Priority;
  dueDate: Date | null;
}

export interface TodoUpdateData {
  title?: string;
  description?: string | null;
  priority?: Priority;
  status?: TodoStatus;
  dueDate?: Date | null;
  completedAt?: Date | null;
}

const orderBy: Record<
  TodoFilters["sort"],
  Prisma.TodoOrderByWithRelationInput[]
> = {
  newest: [{ createdAt: "desc" }],
  oldest: [{ createdAt: "asc" }],
  dueDate: [{ dueDate: { sort: "asc", nulls: "last" } }, { createdAt: "desc" }],
  priority: [{ priority: "desc" }, { createdAt: "desc" }], // HIGH first (enum declaration order)
};

export const todoRepository = {
  findManyTodosForUser: (userId: string, filters: TodoFilters) =>
    prisma.todo.findMany({
      where: {
        userId,
        ...(filters.search
          ? { title: { contains: filters.search, mode: "insensitive" as const } }
          : {}),
        ...(filters.status !== "ALL" ? { status: filters.status } : {}),
        ...(filters.priority !== "ALL" ? { priority: filters.priority } : {}),
      },
      orderBy: orderBy[filters.sort],
    }),

  findTodoByIdForUser: (id: string, userId: string) =>
    prisma.todo.findFirst({ where: { id, userId } }),

  create: (data: TodoCreateData) => prisma.todo.create({ data }),

  // `userId` in the where clause keeps the ownership check inside the query itself.
  update: (id: string, userId: string, data: TodoUpdateData) =>
    prisma.todo.update({ where: { id, userId }, data }),

  delete: (id: string, userId: string) =>
    prisma.todo.delete({ where: { id, userId } }),
};