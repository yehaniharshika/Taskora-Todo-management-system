"use client";
// Focus room: clock timer, music, tasks, the day's sessions and a weekly progress heatmap.
import { useMemo } from "react";
import { FocusInsights } from "@/features/focus-sessions/FocusInsights";
import { FocusMusicCard } from "@/features/focus-sessions/FocusMusicCard";
import { useFocus } from "@/features/focus-sessions/FocusProvider";
import { FocusTaskCard } from "@/features/focus-sessions/FocusTaskCard";
import { FocusTimerCard } from "@/features/focus-sessions/FocusTimerCard";
import { useFocusData } from "@/features/focus-sessions/hooks";
import { useTodos } from "@/features/todos/hooks";

export default function FocusPage() {
  const { state } = useFocus();
  const { data: todos = [] } = useTodos();
  const { data } = useFocusData();

  const sessions = data?.sessions ?? [];
  const secondsByTodo = useMemo(
    () => new Map((data?.totalsByTodo ?? []).map((t) => [t.todoId, t.seconds] as const)),
    [data]
  );
  const taskTitle = todos.find((t) => t.id === state.todoId)?.title ?? null;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Focus mode</h1>
        <p className="mt-1 text-sm text-slate-500">Pick a task, start the timer and let the music do the rest.</p>
      </div>

      <div className="relative overflow-hidden rounded-[2rem] bg-slate-950 p-4 sm:p-6">
        <div aria-hidden className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-brand/20 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-plum/15 blur-3xl" />

        <div className="relative grid gap-4 lg:grid-cols-[1.1fr_1fr]">
          <div className="space-y-4">
            <FocusTimerCard taskTitle={taskTitle} />
            <div className="grid gap-4 md:grid-cols-2">
              <FocusMusicCard />
              <FocusTaskCard todos={todos} secondsByTodo={secondsByTodo} />
            </div>
          </div>

          <FocusInsights sessions={sessions} todos={todos} />
        </div>
      </div>
    </div>
  );
}