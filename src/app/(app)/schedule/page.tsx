"use client";
// Schedule: an agenda that lists the coming days with times, plus overdue and unscheduled todos.
import { useState } from "react";
import { addDays, format, isSameDay, isToday, parseISO, startOfDay } from "date-fns";
import { CalendarClock } from "lucide-react";
import { useTodos } from "@/features/todos/hooks";
import { PRIORITY_META, hasTime, isOverdue, sortByDue, type Todo } from "@/features/todos/lib";
import { useTodoModal } from "@/features/todos/TodoFormModal";
import { Badge, Card, EmptyState, Spinner } from "@/components/ui/ui";
import { cn } from "@/lib/utils";

const RANGES = [7, 14, 30] as const;

export default function SchedulePage() {
  const { data: todos = [], isLoading } = useTodos();
  const { openEdit, openCreate } = useTodoModal();
  const [range, setRange] = useState<(typeof RANGES)[number]>(7);

  const pending = sortByDue(todos.filter((t) => t.status === "PENDING"));
  const overdue = pending.filter((t) => isOverdue(t));
  const unscheduled = pending.filter((t) => !t.dueDate);
  const days = Array.from({ length: range }, (_, i) => addDays(startOfDay(new Date()), i));
  const inDay = (day: Date) => pending.filter((t) => t.dueDate && !isOverdue(t) && isSameDay(parseISO(t.dueDate), day));

  const item = (t: Todo) => {
    const due = t.dueDate ? parseISO(t.dueDate) : null;
    return (
      <button
        key={t.id}
        type="button"
        onClick={() => openEdit(t)}
        className="flex w-full items-center gap-4 rounded-xl border border-slate-200 p-3 text-left transition hover:border-indigo-300 hover:shadow-sm dark:border-slate-800 dark:hover:border-indigo-500/50"
      >
        <span className="w-16 shrink-0 text-xs font-medium text-slate-500">{due && hasTime(due) ? format(due, "h:mm a") : "All day"}</span>
        <span className="h-8 w-1 shrink-0 rounded-full" style={{ backgroundColor: PRIORITY_META[t.priority].hex }} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-slate-900 dark:text-slate-100">{t.title}</span>
          {t.description && <span className="block truncate text-xs text-slate-500">{t.description}</span>}
        </span>
        <Badge tone={PRIORITY_META[t.priority].tone}>{PRIORITY_META[t.priority].label}</Badge>
      </button>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Schedule</h1>
          <p className="text-sm text-slate-500">Your agenda for the days ahead.</p>
        </div>
        <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={cn(
                "rounded-lg px-4 py-1.5 text-sm font-medium transition",
                range === r ? "bg-white text-indigo-600 shadow-sm dark:bg-slate-900 dark:text-indigo-300" : "text-slate-500"
              )}
            >
              {r} days
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-24">
          <Spinner className="h-8 w-8" />
        </div>
      ) : (
        <>
          {overdue.length > 0 && (
            <Card className="border-red-200 p-5 dark:border-red-500/30">
              <h2 className="mb-3 font-semibold text-red-600">Overdue</h2>
              <div className="space-y-2">{overdue.map(item)}</div>
            </Card>
          )}

          <div className="space-y-4">
            {days.map((day) => {
              const items = inDay(day);
              return (
                <div key={day.toISOString()} className="flex gap-4">
                  <div className="w-14 shrink-0 text-center">
                    <p className="text-xs font-semibold uppercase text-slate-500">{format(day, "EEE")}</p>
                    <p
                      className={cn(
                        "mx-auto mt-1 flex h-10 w-10 items-center justify-center rounded-full text-lg font-bold",
                        isToday(day) ? "bg-indigo-600 text-white" : "text-slate-900 dark:text-white"
                      )}
                    >
                      {format(day, "d")}
                    </p>
                  </div>
                  <div className="min-w-0 flex-1 space-y-2 border-l border-slate-200 pl-4 dark:border-slate-800">
                    {items.length === 0 ? (
                      <button
                        type="button"
                        onClick={() => openCreate({ date: format(day, "yyyy-MM-dd") })}
                        className="py-2 text-sm text-slate-400 transition hover:text-indigo-600"
                      >
                        Nothing scheduled. Add a todo
                      </button>
                    ) : (
                      items.map(item)
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {unscheduled.length > 0 && (
            <Card className="p-5">
              <h2 className="mb-3 font-semibold text-slate-900 dark:text-white">No due date</h2>
              <div className="space-y-2">{unscheduled.map(item)}</div>
            </Card>
          )}

          {todos.length === 0 && (
            <Card>
              <EmptyState
                icon={<CalendarClock className="h-7 w-7" />}
                title="Your schedule is empty"
                text="Add todos with due dates and they will appear here."
              />
            </Card>
          )}
        </>
      )}
    </div>
  );
}
