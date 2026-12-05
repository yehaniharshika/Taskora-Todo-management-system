"use client";
// Today's tasks = pending todos that are due today or already overdue (used by the bell and the sidebar badge).
import { useMemo } from "react";
import { useTodos } from "./hooks";
import { isDueToday, isOverdue, sortByDue } from "./lib";

export function useTodayTasks() {
  const { data: todos = [] } = useTodos();

  return useMemo(() => {
    const items = sortByDue(todos.filter((t) => t.status === "PENDING" && (isOverdue(t) || isDueToday(t))));
    return {
      items,
      count: items.length,
      overdueCount: items.filter((t) => isOverdue(t)).length,
    };
  }, [todos]);
}