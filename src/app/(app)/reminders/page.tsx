"use client";
// Reminders: overdue, today and coming-up todos with quick "done" and "snooze" actions.
// The sections slide in one after another, like notifications arriving.
import { useEffect, useState } from "react";
import { addDays, isToday, parseISO, startOfDay } from "date-fns";
import { AlarmClockOff, AlertCircle, Bell, BellRing, CalendarClock, Check, Clock3 } from "lucide-react";
import { useTodos, useUpdateTodo } from "@/features/todos/hooks";
import { hasTime, isOverdue, sortByDue, type Todo } from "@/features/todos/lib";
import { TodoRow } from "@/features/todos/TodoRow";
import { useToast } from "@/components/ui/Toaster";
import { Button, Card, EmptyState, Spinner } from "@/components/ui/ui";
import { cn } from "@/lib/utils";

// Animations live here so no Tailwind config change is needed. They are switched off for people who prefer reduced motion.
const ANIMATIONS = `
@keyframes reminder-slide-in { from { opacity: 0; transform: translateX(36px) scale(0.98); } to { opacity: 1; transform: none; } }
@keyframes reminder-fade-up { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
@keyframes reminder-ring { 0%, 100% { transform: rotate(0); } 15% { transform: rotate(16deg); } 30% { transform: rotate(-14deg); } 45% { transform: rotate(10deg); } 60% { transform: rotate(-6deg); } 75% { transform: rotate(3deg); } }
.rm-slide { animation: reminder-slide-in 0.55s cubic-bezier(0.22, 1, 0.36, 1) both; }
.rm-fade { animation: reminder-fade-up 0.45s ease-out both; }
.rm-ring { transform-origin: 50% 10%; animation: reminder-ring 1s ease-in-out 0.4s 1 both; }
@media (prefers-reduced-motion: reduce) { .rm-slide, .rm-fade, .rm-ring { animation: none; } }
`;

const cardClass = "relative overflow-hidden !border !border-indigo-200 dark:!border-slate-700";

export default function RemindersPage() {
  const toast = useToast();
  const { data: todos = [], isLoading } = useTodos();
  const update = useUpdateTodo();
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");

  useEffect(() => {
    setPermission("Notification" in window ? Notification.permission : "unsupported");
  }, []);

  const pending = sortByDue(todos.filter((t: Todo) => t.status === "PENDING" && t.dueDate));
  const overdue = pending.filter((t: Todo) => isOverdue(t));
  const today = pending.filter((t: Todo) => !isOverdue(t) && isToday(parseISO(t.dueDate!)));
  const comingUp = pending.filter((t: Todo) => {
    const due = parseISO(t.dueDate!);
    return !isOverdue(t) && !isToday(due) && due <= addDays(new Date(), 3);
  });

  function complete(todo: Todo) {
    update.mutate({ id: todo.id, status: "COMPLETED" }, { onSuccess: () => toast.success("Marked as completed"), onError: (e: Error) => toast.error(e.message) });
  }

  // Moves the due date to "today + days", keeping the time of day when the todo has one.
  function snooze(todo: Todo, days: number) {
    const due = parseISO(todo.dueDate!);
    const target = addDays(startOfDay(new Date()), days);
    if (hasTime(due)) target.setHours(due.getHours(), due.getMinutes());
    update.mutate(
      { id: todo.id, dueDate: target.toISOString() },
      { onSuccess: () => toast.success(days === 1 ? "Snoozed until tomorrow" : `Snoozed for ${days} days`), onError: (e: Error) => toast.error(e.message) }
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
    {
      title: "Overdue",
      items: overdue,
      icon: AlertCircle,
      bar: "bg-red-500",
      head: "bg-red-50/70 dark:bg-red-500/10",
      text: "text-red-600 dark:text-red-400",
      badge: "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300",
    },
    {
      title: "Due today",
      items: today,
      icon: Clock3,
      bar: "bg-amber-500",
      head: "bg-amber-50/70 dark:bg-amber-500/10",
      text: "text-amber-600 dark:text-amber-400",
      badge: "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
    },
    {
      title: "Coming up (next 3 days)",
      items: comingUp,
      icon: CalendarClock,
      bar: "bg-indigo-500",
      head: "bg-indigo-50/70 dark:bg-indigo-500/10",
      text: "text-indigo-600 dark:text-indigo-300",
      badge: "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300",
    },
  ].filter((s) => s.items.length > 0);

  const total = overdue.length + today.length + comingUp.length;

  return (
    <div className="space-y-6">
      <style>{ANIMATIONS}</style>

      <div className="rm-fade flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Reminders</h1>
            <p className="text-sm text-slate-500">Stay on top of what is due. Snooze it or tick it off.</p>
          </div>
        </div>
        {!isLoading && total > 0 && (
          <div className="flex flex-wrap gap-2 text-xs font-medium">
            {overdue.length > 0 && (
              <span className="rounded-full border border-red-200 bg-red-50 px-3 py-1 text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">{overdue.length} overdue</span>
            )}
            {today.length > 0 && (
              <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">{today.length} due today</span>
            )}
            {comingUp.length > 0 && (
              <span className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-300">{comingUp.length} coming up</span>
            )}
          </div>
        )}
      </div>

      {permission !== "unsupported" && permission !== "granted" && (
        <Card className={cn(cardClass, "rm-slide flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-indigo-50 to-white p-5 dark:from-slate-800 dark:to-slate-900")}>
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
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
      ) : total === 0 ? (
        <Card className={cn(cardClass, "rm-slide")}>
          <EmptyState
            icon={<Bell className="h-7 w-7" />}
            title="No reminders right now"
            text="Nothing is overdue or due in the next 3 days. Enjoy the calm."
          />
        </Card>
      ) : (
        sections.map((s, index) => {
          const Icon = s.icon;
          const delay = 150 + index * 160;
          return (
            <div key={s.title} className="rm-slide" style={{ animationDelay: `${delay}ms` }}>
            <Card className={cardClass}>
              <span className={cn("absolute inset-y-0 left-0 w-1", s.bar)} />
              <div className={cn("flex items-center gap-2 border-b border-indigo-100 py-3.5 pl-6 pr-5 dark:border-slate-800", s.head)}>
                <Icon className={cn("h-4 w-4", s.text)} />
                <h2 className={cn("font-semibold", s.text)}>{s.title}</h2>
                <span className={cn("ml-1 rounded-full px-2 py-0.5 text-xs font-semibold", s.badge)}>{s.items.length}</span>
              </div>
              <div className="divide-y divide-indigo-100 pl-1 dark:divide-slate-800">
                {s.items.map((todo: Todo, row: number) => (
                  <div key={todo.id} className="rm-fade" style={{ animationDelay: `${delay + 200 + Math.min(row, 6) * 70}ms` }}>
                    <TodoRow todo={todo} actions={actions(todo)} onToggle={complete} />
                  </div>
                ))}
              </div>
            </Card>
            </div>
          );
        })
      )}
    </div>
  );
}