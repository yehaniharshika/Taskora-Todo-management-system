"use client";
// Right-side drawer with today's reminders: overdue tasks first, then everything due today.
import { useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import { AlertTriangle, Bell, CalendarClock, Check, PartyPopper, X } from "lucide-react";
import { useTodos, useUpdateTodo } from "@/features/todos/hooks";
import { PRIORITY_META, isDueToday, isOverdue, sortByDue, type Todo } from "@/features/todos/lib";
import { useToast } from "@/components/ui/Toaster";
import { cn } from "@/lib/utils";

function dueLabel(todo: Todo) {
  if (!todo.dueDate) return "No due time";
  const d = parseISO(todo.dueDate);
  const hasTime = d.getHours() !== 0 || d.getMinutes() !== 0;
  if (isDueToday(todo)) return hasTime ? `Today, ${format(d, "h:mm a")}` : "Today";
  return format(d, hasTime ? "MMM d, h:mm a" : "MMM d");
}

function Row({ todo, overdue, onDone }: { todo: Todo; overdue?: boolean; onDone: (t: Todo) => void }) {
  const priority = PRIORITY_META[todo.priority];
  return (
    <li className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 transition hover:border-brand/40 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <button
        type="button"
        onClick={() => onDone(todo)}
        aria-label={`Mark "${todo.title}" as completed`}
        className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-slate-300 text-transparent transition hover:border-mint hover:bg-mint hover:text-white dark:border-slate-600"
      >
        <Check className="h-3 w-3" strokeWidth={3.5} />
      </button>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">{todo.title}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span className={cn("font-medium", overdue ? "text-red-500" : "text-amber-600 dark:text-amber-400")}>
            {dueLabel(todo)}
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-500">
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: priority.hex }} />
            {priority.label}
          </span>
        </div>
      </div>
    </li>
  );
}

export function NotificationDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data: todos = [] } = useTodos();
  const update = useUpdateTodo();
  const toast = useToast();

  const overdue = useMemo(() => sortByDue(todos.filter((t) => t.status === "PENDING" && isOverdue(t))), [todos]);
  const today = useMemo(
    () => sortByDue(todos.filter((t) => t.status === "PENDING" && isDueToday(t) && !isOverdue(t))),
    [todos]
  );
  const total = overdue.length + today.length;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  function complete(todo: Todo) {
    update.mutate(
      { id: todo.id, status: "COMPLETED" },
      { onSuccess: () => toast.success("Marked as completed"), onError: (e) => toast.error(e.message) }
    );
  }

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[55]" role="dialog" aria-modal="true" aria-label="Today's reminders">
      <div className="animate-fade-in absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" onClick={onClose} />

      <aside className="animate-drawer-in absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-slate-50 shadow-2xl dark:bg-slate-950">
        <header className="flex items-center gap-3 bg-linear-to-r from-brand to-plum px-5 py-4 text-white">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20">
            <Bell className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold">Reminders</h2>
            <p className="text-xs text-white/80">
              {format(new Date(), "EEEE, MMM d")} · {total} {total === 1 ? "task needs" : "tasks need"} attention
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-2 text-white/80 transition hover:bg-white/15 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex-1 space-y-6 overflow-y-auto p-5">
          {total === 0 && (
            <div className="flex flex-col items-center px-4 py-16 text-center">
              <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-mint/15 text-mint">
                <PartyPopper className="h-8 w-8" />
              </span>
              <h3 className="font-semibold text-slate-900 dark:text-slate-100">You are all caught up</h3>
              <p className="mt-1 text-sm text-slate-500">Nothing is overdue or due today.</p>
            </div>
          )}

          {overdue.length > 0 && (
            <section>
              <h3 className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-red-500">
                <AlertTriangle className="h-4 w-4" /> Overdue · {overdue.length}
              </h3>
              <ul className="space-y-2.5">
                {overdue.map((t) => (
                  <Row key={t.id} todo={t} overdue onDone={complete} />
                ))}
              </ul>
            </section>
          )}

          {today.length > 0 && (
            <section>
              <h3 className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-amber-600 dark:text-amber-400">
                <CalendarClock className="h-4 w-4" /> Due today · {today.length}
              </h3>
              <ul className="space-y-2.5">
                {today.map((t) => (
                  <Row key={t.id} todo={t} onDone={complete} />
                ))}
              </ul>
            </section>
          )}
        </div>

        <footer className="border-t border-slate-200 p-4 dark:border-slate-800">
          <Link
            href="/todos"
            onClick={onClose}
            className="flex w-full items-center justify-center rounded-xl bg-brand py-2.5 text-sm font-semibold text-white transition hover:bg-brand-dark"
          >
            Open my todos
          </Link>
        </footer>
      </aside>
    </div>,
    document.body
  );
}