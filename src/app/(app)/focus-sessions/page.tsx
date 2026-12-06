"use client";
// Focus room. Top row: timer | tasks + music (same height as the timer). Then the day's sessions, then statistics.
import { useMemo } from "react";
import { FocusInsights, FocusStatistics } from "@/features/focus-sessions/FocusInsights";
import { FocusMusicCard } from "@/features/focus-sessions/FocusMusicCard";
import { FocusTaskCard } from "@/features/focus-sessions/FocusTaskCard";
import { FocusTimerCard } from "@/features/focus-sessions/FocusTimerCard";
import { useFocusData } from "@/features/focus-sessions/hooks";
import { useTodos } from "@/features/todos/hooks";

export default function FocusPage() {
  const { data: todos = [] } = useTodos();
  const { data } = useFocusData();

  const sessions = data?.sessions ?? [];
  const secondsByTodo = useMemo(
    () => new Map((data?.totalsByTodo ?? []).map((t) => [t.todoId, t.seconds] as const)),
    [data]
  );

  return (
    // min-w-0 + max-w-full: this page may sit inside a flex layout, and must never be wider than the screen.
    <div className="min-w-0 max-w-full space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Focus mode</h1>
        <p className="mt-1 text-sm text-slate-500">Pick a task, start the timer and let the music do the rest.</p>
      </div>

      <div className="relative min-w-0 overflow-hidden rounded-4xl bg-slate-950 p-3 sm:p-6">
        <div aria-hidden className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-brand/20 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-plum/15 blur-3xl" />

        <div className="relative min-w-0 space-y-4">
          {/* Row 1: on large screens the right column (tasks + music) is exactly as tall as the timer card.
              Both columns use minmax(0, ...) so a long task title can never stretch the grid past the screen. */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
            <div className="min-w-0 [&>*]:h-full">
              <FocusTimerCard />
            </div>
            <div className="relative min-w-0">
              <div className="flex min-w-0 flex-col gap-4 lg:absolute lg:inset-0">
                {/* The task list scrolls, but without a visible scrollbar. */}
                <div className="min-w-0 shrink-0 **:scrollbar-none [&_*::-webkit-scrollbar]:hidden">
                  <FocusTaskCard todos={todos} secondsByTodo={secondsByTodo} />
                </div>
                {/* Music fills the rest of the column; if it is taller it scrolls without a scrollbar. */}
                <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto scrollbar-none [&::-webkit-scrollbar]:hidden *:min-h-full *:shrink-0">
                  <FocusMusicCard />
                </div>
              </div>
            </div>
          </div>

          <FocusInsights sessions={sessions} todos={todos} />
          <FocusStatistics sessions={sessions} />
        </div>
      </div>
    </div>
  );
}