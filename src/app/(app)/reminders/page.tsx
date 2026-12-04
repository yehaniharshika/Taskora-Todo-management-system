"use client";
// Reminders: overdue, today and coming-up todos with quick "done" and "snooze" actions.
import { useEffect, useState } from "react";
import { addDays, isToday, parseISO, startOfDay } from "date-fns";
import { AlarmClockOff, Bell, BellRing, Check, Clock3 } from "lucide-react";
import { useTodos, useUpdateTodo } from "@/features/todos/hooks";
import { hasTime, isOverdue, sortByDue, type Todo } from "@/features/todos/lib";
import { TodoRow } from "@/features/todos/TodoRow";
import { useToast } from "@/components/ui/Toaster";
import { Button, Card, EmptyState, Spinner } from "@/components/ui/ui";

export default function RemindersPage() {
  const toast = useToast();
  const { data: todos = [], isLoading } = useTodos();
  const update = useUpdateTodo();
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");

  useEffect(() => {
    setPermission("Notification" in window ? Notification.permission : "unsupported");
  }, []);

  const pending = sortByDue(todos.filter((t) => t.status === "PENDING" && t.dueDate));
  const overdue = pending.filter((t) => isOverdue(t));
  const today = pending.filter((t) => !isOverdue(t) && isToday(parseISO(t.dueDate!)));
  const comingUp = pending.filter((t) => {
    const due = parseISO(t.dueDate!);
    return !isOverdue(t) && !isToday(due) && due <= addDays(new Date(), 3);
  });

  function complete(todo: Todo) {
    update.mutate({ id: todo.id, status: "COMPLETED" }, { onSuccess: () => toast.success("Marked as completed"), onError: (e) => toast.error(e.message) });
  }

  // Moves the due date to "today + days", keeping the time of day when the todo has one.
  function snooze(todo: Todo, days: number) {
    const due = parseISO(todo.dueDate!);
    const target = addDays(startOfDay(new Date()), days);
    if (hasTime(due)) target.setHours(due.getHours(), due.getMinutes());
    update.mutate(
      { id: todo.id, dueDate: target.toISOString() },
      { onSuccess: () => toast.success(days === 1 ? "Snoozed until tomorrow" : `Snoozed for ${days} days`), onError: (e) => toast.error(e.message) }
    );
  }

  async function enableNotifications() {
    const result = await Notification.requestPermission();
    setPermission(result);
    if (result === "granted") toast.success("Browser notifications enabled");
  }

  const actions = (todo: Todo) => (
    <>
      <Button variant="secondary" className="px-3 py-1.5 text-xs" onClick={() => snooze(todo, 1)}>
        <AlarmClockOff className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Tomorrow</span>
      </Button>
      <Button variant="secondary" className="hidden px-3 py-1.5 text-xs sm:inline-flex" onClick={() => snooze(todo, 3)}>
        +3 days
      </Button>
      <Button className="px-3 py-1.5 text-xs" onClick={() => complete(todo)}>
        <Check className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Done</span>
      </Button>
    </>
  );

  const sections = [
    { title: "Overdue", items: overdue, accent: "text-red-600" },
    { title: "Due today", items: today, accent: "text-amber-600" },
    { title: "Coming up (next 3 days)", items: comingUp, accent: "text-indigo-600" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Reminders</h1>
        <p className="text-sm text-slate-500">Stay on top of what is due. Snooze it or tick it off.</p>
      </div>

      {permission !== "unsupported" && permission !== "granted" && (
        <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
              <BellRing className="h-5 w-5" />
            </span>
            <div>
              <p className="font-medium text-slate-900 dark:text-white">Get notified when a task is due</p>
              <p className="text-sm text-slate-500">
                {permission === "denied"
                  ? "Notifications are blocked. Allow them in your browser settings."
                  : "Enable browser notifications for todos that have a due time."}
              </p>
            </div>
          </div>
          {permission === "default" && <Button onClick={enableNotifications}>Enable notifications</Button>}
        </Card>
      )}

      {isLoading ? (
        <div className="flex justify-center py-24">
          <Spinner className="h-8 w-8" />
        </div>
      ) : overdue.length + today.length + comingUp.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Bell className="h-7 w-7" />}
            title="No reminders right now"
            text="Nothing is overdue or due in the next 3 days. Enjoy the calm."
          />
        </Card>
      ) : (
        sections
          .filter((s) => s.items.length > 0)
          .map((s) => (
            <Card key={s.title} className="overflow-hidden">
              <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
                <Clock3 className={`h-4 w-4 ${s.accent}`} />
                <h2 className={`font-semibold ${s.accent}`}>{s.title}</h2>
                <span className="ml-1 text-sm text-slate-500">{s.items.length}</span>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {s.items.map((todo) => (
                  <TodoRow key={todo.id} todo={todo} actions={actions(todo)} onToggle={complete} />
                ))}
              </div>
            </Card>
          ))
      )}
    </div>
  );
}
