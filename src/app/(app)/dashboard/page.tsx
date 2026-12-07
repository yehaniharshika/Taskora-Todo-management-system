"use client";

import { useMemo } from "react";
import Link from "next/link";
import { addDays, format, isSameDay, parseISO, subDays } from "date-fns";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertTriangle, ArrowRight, Bell, CheckCircle2, Clock3, ListChecks, Plus, Sparkles } from "lucide-react";
import { useAuth } from "@/features/auth/AuthProvider";
import { useProfile } from "@/features/profile/useProfile";
import { useTodos, useUpdateTodo } from "@/features/todos/hooks";
import { PRIORITY_META, computeStats, isDueToday, isOverdue, sortByDue, type Priority, type Todo } from "@/features/todos/lib";
import { TodoRow } from "@/features/todos/TodoRow";
import { useTodoModal } from "@/features/todos/TodoFormModal";
import { HeroIllustration } from "@/features/dashboard/HeroIllustration";
import { OPEN_NOTIFICATIONS_EVENT } from "@/features/notifications/events";
import { useToast } from "@/components/ui/Toaster";
import { Button, Card, EmptyState, Spinner } from "@/components/ui/ui";

const COLORS = { completed: "#2dd4a7", pending: "#ffc857", overdue: "#ff7a90", created: "#5b6cff" };

const tooltipStyle = {
  borderRadius: 12,
  border: "1px solid #e2e8f0",
  boxShadow: "0 8px 24px rgba(15, 23, 42, 0.12)",
  fontSize: 12,
};
const axisTick = { fill: "#94a3b8", fontSize: 12 };
// Smaller text for the chart legends (Completed / Pending / Overdue, Created / Completed).
const legendStyle = { fontSize: 12 };

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { greetingName } = useProfile(user?.id, user?.name ?? "");
  const toast = useToast();
  const { data: todos = [], isLoading } = useTodos();
  const { openCreate, openEdit } = useTodoModal();
  const update = useUpdateTodo();

  const stats = useMemo(() => computeStats(todos), [todos]);
  const focusCount = useMemo(() => todos.filter((t) => t.status === "PENDING" && (isOverdue(t) || isDueToday(t))).length, [todos]);
  const dueTodayCount = useMemo(() => todos.filter((t) => t.status === "PENDING" && isDueToday(t)).length, [todos]);

  const donut = [
    { name: "Completed", value: stats.completed, color: COLORS.completed },
    { name: "Pending", value: stats.pending - stats.overdue, color: COLORS.pending },
    { name: "Overdue", value: stats.overdue, color: COLORS.overdue },
  ].filter((d) => d.value > 0);

  const priorityData = (["HIGH", "MEDIUM", "LOW"] as Priority[]).map((p) => ({
    name: PRIORITY_META[p].label,
    count: todos.filter((t) => t.priority === p && t.status === "PENDING").length,
    color: PRIORITY_META[p].hex,
  }));

  const weekly = Array.from({ length: 7 }, (_, i) => {
    const day = subDays(new Date(), 6 - i);
    return {
      day: format(day, "EEE"),
      Created: todos.filter((t) => isSameDay(parseISO(t.createdAt), day)).length,
      Completed: todos.filter((t) => t.completedAt && isSameDay(parseISO(t.completedAt), day)).length,
    };
  });

  const upcoming = sortByDue(
    todos.filter((t) => t.status === "PENDING" && t.dueDate && parseISO(t.dueDate) <= addDays(new Date(), 3))
  ).slice(0, 5);

  function toggle(todo: Todo) {
    update.mutate(
      { id: todo.id, status: todo.status === "COMPLETED" ? "PENDING" : "COMPLETED" },
      { onError: (e) => toast.error(e.message) }
    );
  }

  const cards = [
    { label: "Total todos", value: stats.total, hint: "Everything you track", icon: ListChecks, tint: "from-brand to-plum" },
    { label: "Pending", value: stats.pending, hint: `${dueTodayCount} due today`, icon: Clock3, tint: "from-amber-400 to-orange-500" },
    { label: "Completed", value: stats.completed, hint: `${stats.completionRate}% done`, icon: CheckCircle2, tint: "from-emerald-400 to-teal-500" },
    {
      label: "Overdue",
      value: stats.overdue,
      hint: stats.overdue > 0 ? "Needs attention" : "All clear",
      icon: AlertTriangle,
      tint: "from-rose-400 to-red-500",
    },
  ];

  if (isLoading) {
    return (
      <div className="flex justify-center py-24">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  return (
    <div className="min-w-0 max-w-full space-y-6">
      {/* Hero banner */}
      <section className="relative overflow-hidden rounded-3xl bg-linear-to-r from-brand via-brand to-plum p-6 text-white shadow-xl shadow-brand/25 sm:p-8 md:min-h-[215px]">
        <div aria-hidden className="absolute -right-10 -top-12 h-52 w-52 rounded-full bg-white/10" />
        <div aria-hidden className="absolute -bottom-20 right-44 h-44 w-44 rounded-full bg-white/10" />

        <div className="relative max-w-md">
          <h1 className="text-2xl font-bold sm:text-3xl">
            {greeting()}, {greetingName}!
          </h1>
          <p className="mt-1.5 text-white/85">
            {focusCount > 0
              ? `You have ${focusCount} ${focusCount === 1 ? "task" : "tasks"} that need your attention today. Let's get started!`
              : "You are all caught up. Nice work!"}
          </p>

          <div className="mt-5 flex items-center gap-3">
            <div className="h-2 w-44 overflow-hidden rounded-full bg-white/25">
              <div className="h-full rounded-full bg-white transition-all" style={{ width: `${stats.completionRate}%` }} />
            </div>
            <span className="text-sm font-medium">{stats.completionRate}% completed</span>
          </div>

          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event(OPEN_NOTIFICATIONS_EVENT))}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2 text-sm font-medium backdrop-blur transition hover:bg-white/25"
          >
            <Bell className="h-4 w-4" />
            View today&apos;s tasks
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <HeroIllustration className="pointer-events-none absolute -bottom-1 right-4 hidden h-[215px] w-auto md:block lg:right-10" />
      </section>

      {/* Key numbers */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, hint, icon: Icon, tint }) => (
          <Card key={label} className="p-5 transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm text-slate-500">{label}</p>
                <p className="mt-1 text-3xl font-bold text-slate-900 dark:text-white">{value}</p>
                <p className="mt-1 text-xs text-slate-500">{hint}</p>
              </div>
              <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br text-white shadow-lg ${tint}`}>
                <Icon className="h-6 w-6" />
              </span>
            </div>
          </Card>
        ))}
      </section>

      {todos.length === 0 ? (
        <Card>
          <EmptyState
            icon={<ListChecks className="h-7 w-7" />}
            title="No todos yet"
            text="Create your first todo to see your progress, charts and reminders here."
            action={
              <Button onClick={() => openCreate()}>
                <Plus className="h-4 w-4" />
                Add your first todo
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card className="min-w-0 p-5">
              <h2 className="font-semibold text-slate-900 dark:text-white">Status overview</h2>
              <div className="relative h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={donut} dataKey="value" nameKey="name" cy="46%" innerRadius={60} outerRadius={88} paddingAngle={3} stroke="none">
                      {donut.map((d) => (
                        <Cell key={d.name} fill={d.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={legendStyle} iconSize={10} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-8">
                  <span className="text-3xl font-bold text-slate-900 dark:text-white">{stats.completionRate}%</span>
                  <span className="text-xs text-slate-500">completed</span>
                </div>
              </div>
            </Card>

            <Card className="min-w-0 p-5">
              <h2 className="font-semibold text-slate-900 dark:text-white">Pending by priority</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={priorityData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b822" />
                    <XAxis dataKey="name" tick={axisTick} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={axisTick} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "#94a3b81a" }} />
                    <Bar dataKey="count" name="Pending" radius={[10, 10, 0, 0]}>
                      {priorityData.map((d) => (
                        <Cell key={d.name} fill={d.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="min-w-0 p-5">
              <h2 className="font-semibold text-slate-900 dark:text-white">Last 7 days</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={weekly}>
                    <defs>
                      <linearGradient id="gCreated" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={COLORS.created} stopOpacity={0.35} />
                        <stop offset="95%" stopColor={COLORS.created} stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="gCompleted" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={COLORS.completed} stopOpacity={0.35} />
                        <stop offset="95%" stopColor={COLORS.completed} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b822" />
                    <XAxis dataKey="day" tick={axisTick} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={axisTick} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={legendStyle} iconSize={10} />
                    <Area type="monotone" dataKey="Created" stroke={COLORS.created} strokeWidth={2.5} fill="url(#gCreated)" />
                    <Area type="monotone" dataKey="Completed" stroke={COLORS.completed} strokeWidth={2.5} fill="url(#gCompleted)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </section>

          <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card className="min-w-0 overflow-hidden lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 pb-2 pt-5 sm:px-5">
                <h2 className="font-semibold text-slate-900 dark:text-white">Due soon</h2>
                <Link href="/reminders" className="text-sm font-medium text-brand hover:text-brand-dark">
                  View reminders
                </Link>
              </div>
              {upcoming.length === 0 ? (
                <p className="px-5 pb-6 pt-2 text-sm text-slate-500">Nothing is due in the next 3 days.</p>
              ) : (
                <div className="min-w-0 divide-y divide-slate-100 pb-2 dark:divide-slate-800">
                  {upcoming.map((todo) => (
                    <TodoRow key={todo.id} todo={todo} onToggle={toggle} onEdit={openEdit} />
                  ))}
                </div>
              )}
            </Card>

            <Card className="relative min-w-0 overflow-hidden border-0 bg-linear-to-br from-ink to-brand p-5 text-white sm:p-6">
              <div aria-hidden className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10" />
              <span className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15">
                <Sparkles className="h-5 w-5" />
              </span>
              <h2 className="relative mt-4 text-lg font-semibold">Ask Taskora AI</h2>
              <p className="relative mt-1 text-sm text-white/75">
                Plan your day, add tasks by typing naturally, or break a big task into small steps.
              </p>
              <Link
                href="/assistant"
                className="relative mt-5 inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-brand transition hover:bg-white/90"
              >
                Open assistant <ArrowRight className="h-4 w-4" />
              </Link>
            </Card>
          </section>
        </>
      )}
    </div>
  );
}