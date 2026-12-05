"use client";
// My Todos: search, filter, sort, slide, complete, edit and delete (all backed by the API).
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ListChecks, Plus, Search, SearchX } from "lucide-react";
import {
  useDeleteTodo,
  useTodos,
  useUpdateTodo,
  type TodoFilters,
} from "@/features/todos/hooks";
import { computeStats, type Todo } from "@/features/todos/lib";
import { TodoCarousel } from "@/features/todos/TodoCarousel";
import { useTodoModal } from "@/features/todos/TodoFormModal";
import { useToast } from "@/components/ui/Toaster";
import {
  Button,
  Card,
  EmptyState,
  Modal,
  Spinner,
  inputClass,
} from "@/components/ui/ui";
import { Select } from "@/components/ui/Select";
import { cn, useDebounce } from "@/lib/utils";

const TABS = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "completed", label: "Completed" },
] as const;
const PRIORITIES = [
  { value: "all", label: "All priorities" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
] as const;
const SORTS = [
  { value: "newest", label: "Sort: Newest" },
  { value: "oldest", label: "Sort: Oldest" },
  { value: "dueDate", label: "Sort: Due date" },
  { value: "priority", label: "Sort: Priority" },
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
  const [status, setStatus] =
    useState<NonNullable<TodoFilters["status"]>>("all");
  const [priority, setPriority] =
    useState<NonNullable<TodoFilters["priority"]>>("all");
  const [sort, setSort] = useState<NonNullable<TodoFilters["sort"]>>("newest");
  const [deleting, setDeleting] = useState<Todo | null>(null);

  // The top bar search sends the query in the URL.
  useEffect(() => setSearch(params.get("search") ?? ""), [params]);

  const debouncedSearch = useDebounce(search, 300);
  const { data: all = [] } = useTodos();
  const {
    data: todos = [],
    isLoading,
    isFetching,
  } = useTodos({ search: debouncedSearch, status, priority, sort });
  const update = useUpdateTodo();
  const remove = useDeleteTodo();
  const stats = computeStats(all);
  const counts = {
    all: stats.total,
    pending: stats.pending,
    completed: stats.completed,
  };

  function toggle(todo: Todo) {
    update.mutate(
      {
        id: todo.id,
        status: todo.status === "COMPLETED" ? "PENDING" : "COMPLETED",
      },
      {
        onSuccess: () =>
          toast.success(
            todo.status === "COMPLETED"
              ? "Marked as pending"
              : "Nice! Marked as completed",
          ),
        onError: (e) => toast.error(e.message),
      },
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

  const filtering =
    debouncedSearch !== "" || status !== "all" || priority !== "all";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            My Todos
          </h1>
          <p className="text-sm text-slate-500">
            Everything you need to get done, in one place.
          </p>
        </div>
        <Button onClick={() => openCreate()}>
          <Plus className="h-4 w-4" />
          Add Todo
        </Button>
      </div>

      <Card className="!border !border-indigo-200 p-4 dark:!border-slate-700">
        <div className="mb-4 inline-flex rounded-xl border border-indigo-200 bg-indigo-50 p-1 dark:border-slate-700 dark:bg-slate-800">
          {TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatus(tab.value)}
              className={cn(
                "rounded-lg px-4 py-1.5 text-sm font-medium transition",
                status === tab.value
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-500 hover:text-indigo-700 dark:hover:text-indigo-300",
              )}
            >
              {tab.label}{" "}
              <span className="ml-1 text-xs opacity-70">
                {counts[tab.value]}
              </span>
            </button>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-indigo-400" />
            <input
              className={cn(
                inputClass,
                "!border-indigo-200 !bg-indigo-50/50 pl-10 dark:!border-slate-700 dark:!bg-slate-900",
              )}
              placeholder="Search by title..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search todos"
            />
          </div>
          <Select
            label="Filter by priority"
            value={priority}
            options={PRIORITIES}
            onChange={setPriority}
          />
          <Select
            label="Sort todos"
            value={sort}
            options={SORTS}
            onChange={setSort}
          />
        </div>
      </Card>

      <Card
        className={cn(
          "overflow-hidden !border !border-indigo-200 transition-opacity dark:!border-slate-700",
          isFetching && !isLoading && "opacity-70",
        )}
      >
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
          <TodoCarousel
            // A new key sends the slider back to the start when the filters change.
            key={`${debouncedSearch}|${status}|${priority}|${sort}`}
            todos={todos}
            onToggle={toggle}
            onEdit={openEdit}
            onDelete={setDeleting}
          />
        )}
      </Card>

      <Modal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Delete todo?"
      >
        <p className="text-sm text-slate-600 dark:text-slate-300">
          {`"${deleting?.title}" will be permanently deleted. This cannot be undone.`}
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setDeleting(null)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            loading={remove.isPending}
            onClick={confirmDelete}
          >
            Delete
          </Button>
        </div>
      </Modal>
    </div>
  );
}
