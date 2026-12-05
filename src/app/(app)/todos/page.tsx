"use client";
// My Todos: search, filter, sort, paginate, complete, edit and delete (all backed by the API).
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  ListChecks,
  Plus,
  Search,
  SearchX,
} from "lucide-react";
import { useDeleteTodo, useTodos, useUpdateTodo, type TodoFilters } from "@/features/todos/hooks";
import { computeStats, type Todo } from "@/features/todos/lib";
import { TodoRow } from "@/features/todos/TodoRow";
import { useTodoModal } from "@/features/todos/TodoFormModal";
import { useToast } from "@/components/ui/Toaster";
import { Button, Card, EmptyState, Modal, Spinner, inputClass } from "@/components/ui/ui";
import { cn, useDebounce } from "@/lib/utils";

const PAGE_SIZE = 8;

// The three status "cards" that replace the plain tabs. Each has its own colour.
const STATUS_CARDS = [
  {
    value: "all",
    label: "All tasks",
    icon: ListChecks,
    gradient: "from-brand to-plum",
    shadow: "shadow-brand/30",
    soft: "bg-brand/10 text-brand",
  },
  {
    value: "pending",
    label: "Pending",
    icon: Clock3,
    gradient: "from-amber-400 to-orange-500",
    shadow: "shadow-orange-500/30",
    soft: "bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300",
  },
  {
    value: "completed",
    label: "Completed",
    icon: CheckCircle2,
    gradient: "from-emerald-400 to-teal-500",
    shadow: "shadow-emerald-500/30",
    soft: "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300",
  },
] as const;

export default function TodosPage() {
  // useSearchParams needs a Suspense boundary during static rendering.
  return (
    <Suspense fallback={<Spinner className="mx-auto mt-24 h-8 w-8" />}>
      <TodosContent />
    </Suspense>
  );
}

function TodosContent() {
  const params = useSearchParams();
  const toast = useToast();
  const { openCreate, openEdit } = useTodoModal();
  const [search, setSearch] = useState(params.get("search") ?? "");
  const [status, setStatus] = useState<NonNullable<TodoFilters["status"]>>("all");
  const [priority, setPriority] = useState<NonNullable<TodoFilters["priority"]>>("all");
  const [sort, setSort] = useState<NonNullable<TodoFilters["sort"]>>("newest");
  const [page, setPage] = useState(1);
  const [deleting, setDeleting] = useState<Todo | null>(null);

  // The top bar search sends the query in the URL.
  useEffect(() => setSearch(params.get("search") ?? ""), [params]);

  const debouncedSearch = useDebounce(search, 300);
  const { data: all = [] } = useTodos();
  const { data: todos = [], isLoading, isFetching } = useTodos({ search: debouncedSearch, status, priority, sort });
  const update = useUpdateTodo();
  const remove = useDeleteTodo();
  const stats = computeStats(all);
  const counts = { all: stats.total, pending: stats.pending, completed: stats.completed };

  useEffect(() => setPage(1), [debouncedSearch, status, priority, sort]);

  const pages = Math.max(1, Math.ceil(todos.length / PAGE_SIZE));
  const visible = todos.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  function toggle(todo: Todo) {
    update.mutate(
      { id: todo.id, status: todo.status === "COMPLETED" ? "PENDING" : "COMPLETED" },
      {
        onSuccess: () => toast.success(todo.status === "COMPLETED" ? "Marked as pending" : "Nice! Marked as completed"),
        onError: (e) => toast.error(e.message),
      }
    );
  }

  function confirmDelete() {
    if (!deleting) return;
    remove.mutate(deleting.id, {
      onSuccess: () => {
        toast.success("Todo deleted");
        setDeleting(null);
      },
      onError: (e) => toast.error(e.message),
    });
  }

  const filtering = debouncedSearch !== "" || status !== "all" || priority !== "all";

  return (
    <div className="relative isolate space-y-6">
      {/* Soft moving colour blobs behind the page */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-6 -z-10 h-80 overflow-hidden">
        <div className="animate-blob absolute -left-10 top-0 h-56 w-56 rounded-full bg-brand/15 blur-3xl" />
        <div className="animate-blob absolute right-0 top-10 h-64 w-64 rounded-full bg-plum/15 blur-3xl [animation-delay:-6s]" />
        <div className="animate-blob absolute left-1/2 top-28 h-40 w-40 rounded-full bg-mint/15 blur-3xl [animation-delay:-3s]" />
      </div>

      {/* Header */}
      <div className="animate-fade-up flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            My{" "}
            <span className="bg-linear-to-r from-brand to-plum bg-clip-text text-transparent">Todos</span>
          </h1>
          <p className="mt-1 text-sm text-slate-500">Everything you need to get done, in one place.</p>
          <div className="mt-3 flex items-center gap-3">
            <div className="h-2 w-48 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-linear-to-r from-brand to-mint transition-all duration-700"
                style={{ width: `${stats.completionRate}%` }}
              />
            </div>
            <span className="text-xs font-medium text-slate-500">{stats.completionRate}% done</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => openCreate()}
          className="inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-brand to-plum px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand/30 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-brand/40 active:translate-y-0"
        >
          <Plus className="h-4 w-4" />
          Add Todo
        </button>
      </div>

      {/* Status cards (act as the status filter) */}
      <div className="animate-fade-up grid grid-cols-3 gap-3 [animation-delay:80ms]">
        {STATUS_CARDS.map((c) => {
          const active = status === c.value;
          const Icon = c.icon;
          return (
            <button
              key={c.value}
              type="button"
              onClick={() => setStatus(c.value)}
              aria-pressed={active}
              className={cn(
                "relative overflow-hidden rounded-2xl border p-3 text-left transition-all duration-200 sm:p-4",
                active
                  ? cn("-translate-y-0.5 border-transparent bg-linear-to-br text-white shadow-lg", c.gradient, c.shadow)
                  : "border-slate-200/80 bg-white/80 backdrop-blur hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900/80"
              )}
            >
              {active && <span aria-hidden className="absolute -right-5 -top-5 h-20 w-20 rounded-full bg-white/15" />}
              <div className="relative flex items-center justify-between gap-2">
                <div>
                  <p className={cn("text-xs font-medium sm:text-sm", active ? "text-white/85" : "text-slate-500")}>
                    {c.label}
                  </p>
                  <p
                    className={cn(
                      "mt-0.5 text-2xl font-bold sm:text-3xl",
                      !active && "text-slate-900 dark:text-white"
                    )}
                  >
                    {counts[c.value]}
                  </p>
                </div>
                <span
                  className={cn(
                    "hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:flex",
                    active ? "bg-white/20 text-white" : c.soft
                  )}
                >
                  <Icon className="h-5 w-5" />
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Search / filter / sort */}
      <div className="animate-fade-up rounded-2xl border border-slate-200/80 bg-white/80 p-4 shadow-sm backdrop-blur [animation-delay:140ms] dark:border-slate-800 dark:bg-slate-900/80">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className={cn(inputClass, "pl-10")}
              placeholder="Search by title..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search todos"
            />
          </div>
          <select className={inputClass} value={priority} onChange={(e) => setPriority(e.target.value as typeof priority)} aria-label="Filter by priority">
            <option value="all">All priorities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <select className={inputClass} value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sort todos">
            <option value="newest">Sort: Newest</option>
            <option value="oldest">Sort: Oldest</option>
            <option value="dueDate">Sort: Due date</option>
            <option value="priority">Sort: Priority</option>
          </select>
        </div>
      </div>

      {/* Task cards */}
      <div className={cn("space-y-3 transition-opacity", isFetching && !isLoading && "opacity-70")}>
        {isLoading ? (
          <Card>
            <div className="flex justify-center py-16">
              <Spinner className="h-8 w-8" />
            </div>
          </Card>
        ) : todos.length === 0 ? (
          <Card>
            {filtering ? (
              <EmptyState
                icon={<SearchX className="h-7 w-7" />}
                title="No matching todos"
                text="Try a different search or clear the filters."
                action={
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setSearch("");
                      setStatus("all");
                      setPriority("all");
                    }}
                  >
                    Clear filters
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={<ListChecks className="h-7 w-7" />}
                title="No todos yet"
                text="Add your first todo and start getting things done."
                action={
                  <Button onClick={() => openCreate()}>
                    <Plus className="h-4 w-4" />
                    Add Todo
                  </Button>
                }
              />
            )}
          </Card>
        ) : (
          <>
            {visible.map((todo, i) => (
              <TodoRow
                key={todo.id}
                variant="card"
                index={i}
                todo={todo}
                onToggle={toggle}
                onEdit={openEdit}
                onDelete={setDeleting}
              />
            ))}

            <div className="flex flex-wrap items-center justify-between gap-3 px-1 pt-2 text-sm text-slate-500">
              <span>
                Showing {(page - 1) * PAGE_SIZE + 1}-{Math.min(page * PAGE_SIZE, todos.length)} of {todos.length} todos
              </span>
              {pages > 1 && (
                <div className="flex items-center gap-1">
                  <Button variant="secondary" className="px-2.5 py-1.5" disabled={page === 1} onClick={() => setPage(page - 1)} aria-label="Previous page">
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <span className="px-2">
                    Page {page} of {pages}
                  </span>
                  <Button variant="secondary" className="px-2.5 py-1.5" disabled={page === pages} onClick={() => setPage(page + 1)} aria-label="Next page">
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <Modal open={!!deleting} onClose={() => setDeleting(null)} title="Delete todo?">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          {`"${deleting?.title}" will be permanently deleted. This cannot be undone.`}
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setDeleting(null)}>
            Cancel
          </Button>
          <Button variant="danger" loading={remove.isPending} onClick={confirmDelete}>
            Delete
          </Button>
        </div>
      </Modal>
    </div>
  );
}