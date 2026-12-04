// Shared todo types, display metadata and date helpers.
import { endOfDay, format, isToday, isTomorrow, isYesterday, parseISO } from "date-fns";

export type Priority = "LOW" | "MEDIUM" | "HIGH";
export type TodoStatus = "PENDING" | "COMPLETED";

export interface Todo {
  id: string;
  title: string;
  description: string | null;
  status: TodoStatus;
  priority: Priority;
  dueDate: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TodoInput {
  title?: string;
  description?: string | null;
  priority?: Priority;
  status?: TodoStatus;
  dueDate?: string | null;
}

export const PRIORITY_META: Record<Priority, { label: string; tone: "red" | "amber" | "sky"; hex: string }> = {
  HIGH: { label: "High", tone: "red", hex: "#ef4444" },
  MEDIUM: { label: "Medium", tone: "amber", hex: "#f59e0b" },
  LOW: { label: "Low", tone: "sky", hex: "#0ea5e9" },
};

// A due date without a time is stored as local midnight; midnight therefore means "all day".
export const hasTime = (d: Date) => d.getHours() !== 0 || d.getMinutes() !== 0;

export function dueInputs(iso: string | null) {
  if (!iso) return { date: "", time: "" };
  const d = parseISO(iso);
  return { date: format(d, "yyyy-MM-dd"), time: hasTime(d) ? format(d, "HH:mm") : "" };
}

export function buildDueDate(date: string, time: string): string | null {
  if (!date) return null;
  return new Date(`${date}T${time || "00:00"}`).toISOString();
}

export function formatDue(iso: string) {
  const d = parseISO(iso);
  const t = hasTime(d) ? `, ${format(d, "h:mm a")}` : "";
  if (isToday(d)) return `Today${t}`;
  if (isTomorrow(d)) return `Tomorrow${t}`;
  if (isYesterday(d)) return `Yesterday${t}`;
  return `${format(d, "MMM d, yyyy")}${t}`;
}

export function isOverdue(todo: Todo, now = new Date()) {
  if (todo.status === "COMPLETED" || !todo.dueDate) return false;
  const d = parseISO(todo.dueDate);
  return hasTime(d) ? d < now : endOfDay(d) < now;
}

export const isDueToday = (todo: Todo) =>
  todo.status === "PENDING" && !!todo.dueDate && isToday(parseISO(todo.dueDate));

export function computeStats(todos: Todo[]) {
  const completed = todos.filter((t) => t.status === "COMPLETED").length;
  const overdue = todos.filter((t) => isOverdue(t)).length;
  const pending = todos.length - completed;
  return {
    total: todos.length,
    completed,
    pending,
    overdue,
    highPriority: todos.filter((t) => t.status === "PENDING" && t.priority === "HIGH").length,
    completionRate: todos.length ? Math.round((completed / todos.length) * 100) : 0,
  };
}

export function sortByDue(todos: Todo[]) {
  return [...todos].sort((a, b) => {
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    return parseISO(a.dueDate).getTime() - parseISO(b.dueDate).getTime();
  });
}
