"use client";
// Calendar: month grid of due dates. Click a day to see its todos or add a new one.
import { useMemo, useState } from "react";
import { addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameDay, isSameMonth, isToday, parseISO, startOfMonth, startOfWeek, subMonths } from "date-fns";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useTodos } from "@/features/todos/hooks";
import { PRIORITY_META, formatDue, sortByDue, type Todo } from "@/features/todos/lib";
import { useTodoModal } from "@/features/todos/TodoFormModal";
import { Button, Card, Spinner } from "@/components/ui/ui";
import { cn } from "@/lib/utils";

const WEEK = { weekStartsOn: 1 } as const;
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const key = (d: Date) => format(d, "yyyy-MM-dd");

export default function CalendarPage() {
  const { data: todos = [], isLoading } = useTodos();
  const { openCreate, openEdit } = useTodoModal();
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [selected, setSelected] = useState(() => new Date());

  const days = useMemo(
    () => eachDayOfInterval({ start: startOfWeek(month, WEEK), end: endOfWeek(endOfMonth(month), WEEK) }),
    [month]
  );

  const byDay = useMemo(() => {
    const map = new Map<string, Todo[]>();
    for (const todo of sortByDue(todos)) {
      if (!todo.dueDate) continue;
      const k = key(parseISO(todo.dueDate));
      map.set(k, [...(map.get(k) ?? []), todo]);
    }
    return map;
  }, [todos]);

  const selectedTodos = byDay.get(key(selected)) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Calendar</h1>
          <p className="text-sm text-slate-500">See every deadline across the month.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={() => { setMonth(startOfMonth(new Date())); setSelected(new Date()); }}>
            Today
          </Button>
          <Button variant="secondary" className="px-2.5" onClick={() => setMonth(subMonths(month, 1))} aria-label="Previous month">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="min-w-36 text-center font-semibold text-slate-900 dark:text-white">{format(month, "MMMM yyyy")}</span>
          <Button variant="secondary" className="px-2.5" onClick={() => setMonth(addMonths(month, 1))} aria-label="Next month">
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-24">
          <Spinner className="h-8 w-8" />
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
          <Card className="overflow-hidden">
            <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50/60 text-center text-xs font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-800/30">
              {WEEKDAYS.map((d) => (
                <div key={d} className="py-3">
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {days.map((day) => {
                const items = byDay.get(key(day)) ?? [];
                const inMonth = isSameMonth(day, month);
                const isSelected = isSameDay(day, selected);
                return (
                  <button
                    key={key(day)}
                    type="button"
                    onClick={() => setSelected(day)}
                    className={cn(
                      "min-h-24 border-b border-r border-slate-100 p-1.5 text-left align-top transition hover:bg-indigo-50/50 sm:min-h-28 sm:p-2 dark:border-slate-800 dark:hover:bg-indigo-500/5",
                      !inMonth && "bg-slate-50/50 text-slate-400 dark:bg-slate-900/50",
                      isSelected && "bg-indigo-50 ring-2 ring-inset ring-indigo-500 dark:bg-indigo-500/10"
                    )}
                  >
                    <span
                      className={cn(
                        "inline-flex h-7 w-7 items-center justify-center rounded-full text-sm font-medium",
                        isToday(day) && "bg-indigo-600 text-white"
                      )}
                    >
                      {format(day, "d")}
                    </span>
                    <div className="mt-1 space-y-1">
                      {items.slice(0, 2).map((t) => (
                        <div
                          key={t.id}
                          className={cn("truncate rounded-md px-1.5 py-0.5 text-[11px] font-medium text-white", t.status === "COMPLETED" && "line-through opacity-50")}
                          style={{ backgroundColor: PRIORITY_META[t.priority].hex }}
                        >
                          {t.title}
                        </div>
                      ))}
                      {items.length > 2 && <p className="px-1 text-[11px] text-slate-500">+{items.length - 2} more</p>}
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>

          <Card className="h-fit p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold text-slate-900 dark:text-white">{format(selected, "EEEE")}</h2>
                <p className="text-sm text-slate-500">{format(selected, "MMMM d, yyyy")}</p>
              </div>
              <Button className="px-3 py-2" onClick={() => openCreate({ date: key(selected) })}>
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </div>
            {selectedTodos.length === 0 ? (
              <p className="mt-6 text-sm text-slate-500">Nothing scheduled for this day.</p>
            ) : (
              <ul className="mt-5 space-y-3">
                {selectedTodos.map((t) => (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => openEdit(t)}
                      className="flex w-full items-start gap-3 rounded-xl border border-slate-200 p-3 text-left transition hover:border-indigo-300 dark:border-slate-800 dark:hover:border-indigo-500/50"
                    >
                      <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: PRIORITY_META[t.priority].hex }} />
                      <span className="min-w-0">
                        <span className={cn("block truncate text-sm font-medium text-slate-900 dark:text-slate-100", t.status === "COMPLETED" && "line-through opacity-60")}>
                          {t.title}
                        </span>
                        <span className="text-xs text-slate-500">{t.dueDate && formatDue(t.dueDate)}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
