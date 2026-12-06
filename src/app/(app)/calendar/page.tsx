"use client";
// Calendar: month grid of due dates. Click a day to see its todos, tick them off or add a new one.
import { useEffect, useMemo, useState } from "react";
import { addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameDay, isSameMonth, isToday, parseISO, startOfMonth, startOfWeek, subMonths } from "date-fns";
import { CalendarCheck, Check, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useTodos, useUpdateTodo } from "@/features/todos/hooks";
import { PRIORITY_META, formatDue, isOverdue, sortByDue, type Todo } from "@/features/todos/lib";
import { useTodoModal } from "@/features/todos/TodoFormModal";
import { useToast } from "@/components/ui/Toaster";
import { Badge, Button, Card, Spinner } from "@/components/ui/ui";
import { cn } from "@/lib/utils";

const WEEK = { weekStartsOn: 1 } as const;
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const LEGEND = ["HIGH", "MEDIUM", "LOW"] as const;
const key = (d: Date) => format(d, "yyyy-MM-dd");
const cardClass = "!border !border-indigo-200 dark:!border-slate-700";

export default function CalendarPage() {
  const { data: todos = [], isLoading } = useTodos();
  const { openCreate, openEdit } = useTodoModal();
  const update = useUpdateTodo();
  const toast = useToast();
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

  // Numbers for the month being viewed.
  const summary = useMemo(() => {
    const inMonth = todos.filter((t: Todo) => t.dueDate && isSameMonth(parseISO(t.dueDate), month));
    return {
      total: inMonth.length,
      done: inMonth.filter((t: Todo) => t.status === "COMPLETED").length,
      overdue: inMonth.filter((t: Todo) => isOverdue(t)).length,
    };
  }, [todos, month]);

  const selectedTodos = byDay.get(key(selected)) ?? [];

  function goToday() {
    setMonth(startOfMonth(new Date()));
    setSelected(new Date());
  }

  function changeMonth(delta: 1 | -1) {
    setMonth((m) => (delta === 1 ? addMonths(m, 1) : subMonths(m, 1)));
  }

  // Left / right arrow keys change the month (ignored while typing in a field).
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const el = e.target as HTMLElement;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) || el.isContentEditable) return;
      if (e.key === "ArrowLeft") changeMonth(-1);
      if (e.key === "ArrowRight") changeMonth(1);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  function toggle(todo: Todo) {
    update.mutate(
      { id: todo.id, status: todo.status === "COMPLETED" ? "PENDING" : "COMPLETED" },
      {
        onSuccess: () => toast.success(todo.status === "COMPLETED" ? "Marked as pending" : "Nice! Marked as completed"),
        onError: (e: Error) => toast.error(e.message),
      }
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Calendar</h1>
          <p className="text-sm text-slate-500">See every deadline across the month.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={goToday}>
            Today
          </Button>
          <Button variant="secondary" className="px-2.5" onClick={() => changeMonth(-1)} aria-label="Previous month">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="min-w-36 text-center font-semibold text-slate-900 dark:text-white">{format(month, "MMMM yyyy")}</span>
          <Button variant="secondary" className="px-2.5" onClick={() => changeMonth(1)} aria-label="Next month">
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Month summary + colour legend */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2 text-xs font-medium">
          <span className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-300">
            {summary.total} due this month
          </span>
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
            {summary.done} completed
          </span>
          {summary.overdue > 0 && (
            <span className="rounded-full border border-red-200 bg-red-50 px-3 py-1 text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
              {summary.overdue} overdue
            </span>
          )}
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-500">
          {LEGEND.map((p) => (
            <span key={p} className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PRIORITY_META[p].hex }} />
              {PRIORITY_META[p].label}
            </span>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-24">
          <Spinner className="h-8 w-8" />
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
          <Card className={cn("overflow-hidden", cardClass)}>
            <div className="grid grid-cols-7 border-b border-indigo-100 bg-indigo-50/70 text-center text-xs font-semibold uppercase tracking-wide text-indigo-600 dark:border-slate-800 dark:bg-slate-800/40 dark:text-indigo-300">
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
                const weekend = day.getDay() === 0 || day.getDay() === 6;
                return (
                  <button
                    key={key(day)}
                    type="button"
                    onClick={() => setSelected(day)}
                    aria-label={`${format(day, "EEEE, MMMM d")}, ${items.length} todos`}
                    aria-pressed={isSelected}
                    className={cn(
                      "min-h-20 border-b border-r border-indigo-100 p-1.5 text-left align-top transition hover:bg-indigo-50 sm:min-h-28 sm:p-2 dark:border-slate-800 dark:hover:bg-indigo-500/10",
                      weekend && "bg-indigo-50/30 dark:bg-slate-900/40",
                      !inMonth && "bg-slate-50/70 text-slate-400 dark:bg-slate-900/60",
                      isSelected && "bg-indigo-50 ring-2 ring-inset ring-indigo-500 dark:bg-indigo-500/10"
                    )}
                  >
                    <span
                      className={cn(
                        "inline-flex h-7 w-7 items-center justify-center rounded-full text-sm font-medium",
                        isToday(day) && "bg-indigo-600 text-white shadow-sm shadow-indigo-500/40"
                      )}
                    >
                      {format(day, "d")}
                    </span>

                    {/* Phones: small dots. Larger screens: title chips. */}
                    <div className="mt-1 flex flex-wrap gap-1 sm:hidden">
                      {items.slice(0, 4).map((t) => (
                        <span key={t.id} className={cn("h-2 w-2 rounded-full", t.status === "COMPLETED" && "opacity-40")} style={{ backgroundColor: PRIORITY_META[t.priority].hex }} />
                      ))}
                    </div>
                    <div className="mt-1 hidden space-y-1 sm:block">
                      {items.slice(0, 2).map((t) => (
                        <div
                          key={t.id}
                          className={cn("truncate rounded-md px-1.5 py-0.5 text-[11px] font-medium text-white", t.status === "COMPLETED" && "line-through opacity-50")}
                          style={{ backgroundColor: PRIORITY_META[t.priority].hex }}
                        >
                          {t.title}
                        </div>
                      ))}
                      {items.length > 2 && <p className="px-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-300">+{items.length - 2} more</p>}
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>

          <Card className={cn("h-fit overflow-hidden", cardClass)}>
            <div className="border-b border-indigo-100 bg-gradient-to-b from-indigo-50 to-white p-5 dark:border-slate-800 dark:from-slate-800/60 dark:to-slate-900">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-slate-900 dark:text-white">
                    {isToday(selected) ? "Today" : format(selected, "EEEE")}
                  </h2>
                  <p className="text-sm text-slate-500">{format(selected, "MMMM d, yyyy")}</p>
                </div>
                <Button className="px-3 py-2" onClick={() => openCreate({ date: key(selected) })}>
                  <Plus className="h-4 w-4" />
                  Add
                </Button>
              </div>
            </div>

            <div className="p-5">
              {selectedTodos.length === 0 ? (
                <div className="flex flex-col items-center py-6 text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-500 dark:bg-slate-800">
                    <CalendarCheck className="h-6 w-6" />
                  </span>
                  <p className="mt-3 text-sm text-slate-500">Nothing scheduled for this day.</p>
                </div>
              ) : (
                <ul className="space-y-3">
                  {selectedTodos.map((t) => {
                    const done = t.status === "COMPLETED";
                    const priority = PRIORITY_META[t.priority];
                    return (
                      <li key={t.id} className="flex items-start gap-3 rounded-xl border border-indigo-100 bg-white p-3 transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/50">
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={done}
                          aria-label={done ? "Mark as pending" : "Mark as completed"}
                          onClick={() => toggle(t)}
                          className={cn(
                            "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition",
                            done ? "border-indigo-600 bg-indigo-600 text-white" : "border-indigo-300 hover:border-indigo-500 dark:border-slate-600"
                          )}
                        >
                          {done && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                        </button>
                        <button type="button" onClick={() => openEdit(t)} className="min-w-0 flex-1 text-left" aria-label={`Edit ${t.title}`}>
                          <span className={cn("block truncate text-sm font-medium text-slate-900 dark:text-slate-100", done && "text-slate-400 line-through dark:text-slate-500")}>
                            {t.title}
                          </span>
                          <span className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                            <Badge tone={priority.tone}>{priority.label}</Badge>
                            <span className={cn(isOverdue(t) ? "font-semibold text-red-600" : "text-slate-500")}>
                              {t.dueDate && formatDue(t.dueDate)}
                              {isOverdue(t) && " (overdue)"}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}