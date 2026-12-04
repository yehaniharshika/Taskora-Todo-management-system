"use client";
// Dashboard: greeting, key numbers, charts and the todos that need attention.
import { useMemo } from "react";
import Link from "next/link";
import { addDays, format, isSameDay, parseISO, subDays } from "date-fns";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertTriangle, CheckCircle2, Clock3, ListChecks, Plus } from "lucide-react";
import { useAuth } from "@/features/auth/AuthProvider";
import { useTodos, useUpdateTodo } from "@/features/todos/hooks";
import { PRIORITY_META, computeStats, isDueToday, isOverdue, sortByDue, type Priority, type Todo } from "@/features/todos/lib";
import { TodoRow } from "@/features/todos/TodoRow";
import { useTodoModal } from "@/features/todos/TodoFormModal";
import { useToast } from "@/components/ui/Toaster";
import { Button, Card, EmptyState, Spinner } from "@/components/ui/ui";

const COLORS = { completed: "#10b981", pending: "#f59e0b", overdue: "#ef4444", created: "#6366f1" };

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export default function DashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const { data: todos = [], isLoading } = useTodos();
  const { openCreate, openEdit } = useTodoModal();
  const update = useUpdateTodo();

  const stats = useMemo(() => computeStats(todos), [todos]);
  const focusCount = useMemo(() => todos.filter((t) => isOverdue(t) || isDueToday(t)).length, [todos]);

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
    { label: "Total todos", value: stats.total, icon: ListChecks, color: "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300" },
    { label: "Pending", value: stats.pending, icon: Clock3, color: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300" },
    { label: "Completed", value: stats.completed, icon: CheckCircle2, color: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300" },
    { label: "Overdue", value: stats.overdue, icon: AlertTriangle, color: "bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-300" },
  ];

  if (isLoading) {
    return (
      <div className="flex justify-center py-24">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 p-6 text-white shadow-lg shadow-indigo-600/20 sm:p-8">
        <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10" />
        <div className="absolute -bottom-16 right-24 h-40 w-40 rounded-full bg-white/10" />
        <div className="relative">
          <h1 className="text-2xl font-bold sm:text-3xl">
            {greeting()}, {user?.name.split(" ")[0]}!
          </h1>
          <p className="mt-1.5 text-indigo-100">
            {focusCount > 0
              ? `${focusCount} ${focusCount === 1 ? "task needs" : "tasks need"} your attention today.`
              : "You are all caught up. Nice work!"}
          </p>
          <div className="mt-5 flex items-center gap-3">
            <div className="h-2 w-48 overflow-hidden rounded-full bg-white/25">
              <div className="h-full rounded-full bg-white transition-all" style={{ width: `${stats.completionRate}%` }} />
            </div>
            <span className="text-sm font-medium">{stats.completionRate}% completed</span>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, color }) => (
          <Card key={label} className="flex items-center gap-4 p-5">
            <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${color}`}>
              <Icon className="h-6 w-6" />
            </span>
            <div>
              <p className="text-sm text-slate-500">{label}</p>
              <p className="text-3xl font-bold text-slate-900 dark:text-white">{value}</p>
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
          <section className="grid gap-6 lg:grid-cols-3">
            <Card className="p-5">
              <h2 className="font-semibold text-slate-900 dark:text-white">Status overview</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={donut} dataKey="value" nameKey="name" innerRadius={60} outerRadius={90} paddingAngle={3}>
                      {donut.map((d) => (
                        <Cell key={d.name} fill={d.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="font-semibold text-slate-900 dark:text-white">Pending by priority</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={priorityData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b822" />
                    <XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Bar dataKey="count" name="Pending" radius={[8, 8, 0, 0]}>
                      {priorityData.map((d) => (
                        <Cell key={d.name} fill={d.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="font-semibold text-slate-900 dark:text-white">Last 7 days</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weekly}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b822" />
                    <XAxis dataKey="day" tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="Created" fill={COLORS.created} radius={[6, 6, 0, 0]} />
                    <Bar dataKey="Completed" fill={COLORS.completed} radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </section>

          <Card>
            <div className="flex items-center justify-between px-5 pb-2 pt-5">
              <h2 className="font-semibold text-slate-900 dark:text-white">Due soon</h2>
              <Link href="/reminders" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
                View reminders
              </Link>
            </div>
            {upcoming.length === 0 ? (
              <p className="px-5 pb-6 pt-2 text-sm text-slate-500">Nothing is due in the next 3 days.</p>
            ) : (
              <div className="divide-y divide-slate-100 pb-2 dark:divide-slate-800">
                {upcoming.map((todo) => (
                  <TodoRow key={todo.id} todo={todo} onToggle={toggle} onEdit={openEdit} />
                ))}
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
