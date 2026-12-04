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

