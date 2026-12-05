"use client";
// One todo as a card, used by the carousel on My Todos.
import { CalendarDays, Check, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/ui";
import { cn } from "@/lib/utils";
import { PRIORITY_META, formatDue, isOverdue, type Todo } from "./lib";

interface TodoCardProps {
  todo: Todo;
  onToggle: (todo: Todo) => void;
  onEdit: (todo: Todo) => void;
  onDelete: (todo: Todo) => void;
}

export function TodoCard({ todo, onToggle, onEdit, onDelete }: TodoCardProps) {
  const done = todo.status === "COMPLETED";
  const overdue = isOverdue(todo);
  const priority = PRIORITY_META[todo.priority];

  return (
    <div className="flex h-full min-h-48 flex-col rounded-2xl border border-indigo-200 border-t-4 border-t-indigo-500 bg-gradient-to-b from-indigo-50/80 to-white p-4 shadow-sm transition hover:border-indigo-400 hover:shadow-md dark:border-slate-700 dark:border-t-indigo-500 dark:from-slate-800 dark:to-slate-900">
      <div className="flex items-start gap-3">
        <button
          type="button"
          role="checkbox"
          aria-checked={done}
          aria-label={done ? "Mark as pending" : "Mark as completed"}
          onClick={() => onToggle(todo)}
          className={cn(
            "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition",
            done ? "border-indigo-600 bg-indigo-600 text-white" : "border-indigo-300 bg-white hover:border-indigo-500 dark:bg-slate-900"
          )}
        >
          {done && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
        </button>
        <p className={cn("min-w-0 break-words font-semibold text-slate-900 line-clamp-2 dark:text-slate-100", done && "text-slate-400 line-through dark:text-slate-500")}>
          {todo.title}
        </p>
      </div>

      {todo.description && <p className="mt-2 break-words text-sm text-slate-500 line-clamp-3">{todo.description}</p>}

      <div className="mt-auto pt-4">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <Badge tone={priority.tone}>{priority.label}</Badge>
          {todo.dueDate && (
            <span className={cn("inline-flex items-center gap-1", overdue ? "font-semibold text-red-600" : "text-slate-500")}>
              <CalendarDays className="h-3.5 w-3.5" />
              {formatDue(todo.dueDate)}
              {overdue && " (overdue)"}
            </span>
          )}
        </div>
        <div className="mt-3 flex justify-end gap-1 border-t border-indigo-100 pt-2 dark:border-slate-700">
          <button type="button" onClick={() => onEdit(todo)} aria-label={`Edit ${todo.title}`} className="rounded-lg p-2 text-indigo-400 transition hover:bg-indigo-100 hover:text-indigo-700 dark:hover:bg-slate-800">
            <Pencil className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => onDelete(todo)} aria-label={`Delete ${todo.title}`} className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}