"use client";
// My Todos: search, filter, sort, paginate, complete, edit and delete (all backed by the API).
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, ListChecks, Plus, Search, SearchX } from "lucide-react";
import { useDeleteTodo, useTodos, useUpdateTodo, type TodoFilters } from "@/features/todos/hooks";
import { computeStats, type Todo } from "@/features/todos/lib";
import { TodoRow } from "@/features/todos/TodoRow";
import { useTodoModal } from "@/features/todos/TodoFormModal";
import { useToast } from "@/components/ui/Toaster";
import { Button, Card, EmptyState, Modal, Spinner, inputClass } from "@/components/ui/ui";
import { cn, useDebounce } from "@/lib/utils";

const PAGE_SIZE = 8;
const TABS = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "completed", label: "Completed" },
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My Todos</h1>
          <p className="text-sm text-slate-500">Everything you need to get done, in one place.</p>
        </div>
        <Button onClick={() => openCreate()}>
          <Plus className="h-4 w-4" />
          Add Todo
        </Button>
      </div>

      <Card className="p-4">
        <div className="mb-4 inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
          {TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatus(tab.value)}
              className={cn(
                "rounded-lg px-4 py-1.5 text-sm font-medium transition",
                status === tab.value
                  ? "bg-white text-indigo-600 shadow-sm dark:bg-slate-900 dark:text-indigo-300"
                  : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-200"
              )}
            >
              {tab.label} <span className="ml-1 text-xs opacity-70">{counts[tab.value]}</span>
            </button>
          ))}
        </div>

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
      </Card>

      <Card className={cn("overflow-hidden transition-opacity", isFetching && !isLoading && "opacity-70")}>
        {isLoading ? (
          <div className="flex justify-center py-16">
            <Spinner className="h-8 w-8" />
          </div>
        ) : todos.length === 0 ? (
          filtering ? (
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
          )
        ) : (
          <>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {visible.map((todo) => (
                <TodoRow key={todo.id} todo={todo} onToggle={toggle} onEdit={openEdit} onDelete={setDeleting} />
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-sm text-slate-500 dark:border-slate-800">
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
      </Card>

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
