"use client";
// Pending todos. Tap one to focus on it; the + button adds a todo; "Done" completes it.
import { Check, CheckCheck, Plus } from "lucide-react";
import { useToast } from "@/components/ui/Toaster";
import { useUpdateTodo } from "@/features/todos/hooks";
import { sortByDue, type Todo } from "@/features/todos/lib";
import { useTodoModal } from "@/features/todos/TodoFormModal";
import { cn } from "@/lib/utils";
import { FocusCard, FocusCardTitle } from "./FocusCard";
import { useFocus } from "./FocusProvider";
import { formatDuration } from "./format";

export function FocusTaskCard({ todos, secondsByTodo }: { todos: Todo[]; secondsByTodo: Map<string, number> }) {
  const { state, selectTodo } = useFocus();
  const { openCreate } = useTodoModal();
  const update = useUpdateTodo();
  const toast = useToast();

  const idle = state.status === "idle";
  const pending = sortByDue(todos.filter((t) => t.status === "PENDING"));

  function complete(todo: Todo) {
    update.mutate(
      { id: todo.id, status: "COMPLETED" },
      {
        onSuccess: () => {
          if (state.todoId === todo.id) selectTodo(null);
          toast.success("Marked as done");
        },
        onError: (e) => toast.error(e.message),
      }
    );
  }

  return (
    <FocusCard>
      <FocusCardTitle
        aside={
          <button
            type="button"
            onClick={() => openCreate()}
            aria-label="Add a todo"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-brand/60 text-brand transition hover:bg-brand hover:text-white"
          >
            <Plus className="h-4 w-4" />
          </button>
        }
      >
        Task
      </FocusCardTitle>

      {pending.length === 0 ? (
        <p className="text-sm text-slate-500">No pending tasks. Add one with the + button, or just use free focus.</p>
      ) : (
        <ul className="max-h-52 space-y-1 overflow-y-auto pr-1">
          {pending.map((t) => {
            const selected = state.todoId === t.id;
            const seconds = secondsByTodo.get(t.id) ?? 0;
            return (
              <li key={t.id} className="group flex items-center gap-2 rounded-xl px-2 py-2 transition hover:bg-white/5">
                <button
                  type="button"
                  disabled={!idle}
                  aria-pressed={selected}
                  onClick={() => selectTodo(selected ? null : t.id)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition",
                      selected ? "border-brand bg-brand text-white" : "border-white/30"
                    )}
                  >
                    {selected && <Check className="h-3 w-3" strokeWidth={4} />}
                  </span>
                  <span className={cn("truncate text-sm", selected ? "font-medium text-white" : "text-slate-300")}>
                    {t.title}
                  </span>
                </button>
                {seconds > 0 && <span className="shrink-0 text-xs text-slate-500">{formatDuration(seconds)}</span>}
                <button
                  type="button"
                  onClick={() => complete(t)}
                  aria-label={`Mark "${t.title}" as done`}
                  title="Mark as done"
                  className="shrink-0 rounded-lg p-1.5 text-slate-500 opacity-0 transition hover:bg-mint/15 hover:text-mint focus-visible:opacity-100 group-hover:opacity-100"
                >
                  <CheckCheck className="h-4 w-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </FocusCard>
  );
}