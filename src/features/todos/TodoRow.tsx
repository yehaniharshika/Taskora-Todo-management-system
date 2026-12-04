"use client";
// One todo line: checkbox, title, priority, due date and actions. Reused by several pages.
import { CalendarDays, Check, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/ui";
import { cn } from "@/lib/utils";
import { PRIORITY_META, formatDue, isOverdue, type Todo } from "./lib";

interface TodoRowProps {
  todo: Todo;
  onToggle?: (todo: Todo) => void;
  onEdit?: (todo: Todo) => void;
  onDelete?: (todo: Todo) => void;
  /** Replaces the default edit/delete buttons. */
  actions?: React.ReactNode;
}

export function TodoRow({ todo, onToggle, onEdit, onDelete, actions }: TodoRowProps) {
  const done = todo.status === "COMPLETED";
  const overdue = isOverdue(todo);
  const priority = PRIORITY_META[todo.priority];

  return (
    <div className="flex items-start gap-3 px-4 py-3.5 transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={done ? "Mark as pending" : "Mark as completed"}
        onClick={() => onToggle?.(todo)}
        className={cn(
          "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition",
          done
            ? "border-indigo-600 bg-indigo-600 text-white"
            : "border-slate-300 hover:border-indigo-500 dark:border-slate-600"
        )}
      >
        {done && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
      </button>

      <div className="min-w-0 flex-1">
        <p className={cn("truncate font-medium text-slate-900 dark:text-slate-100", done && "text-slate-400 line-through dark:text-slate-500")}>
          {todo.title}
        </p>
        {todo.description && <p className="mt-0.5 truncate text-sm text-slate-500">{todo.description}</p>}
        <div className="mt-2 flex flex-wrap items-center gap-2.5 text-xs">
          <Badge tone={priority.tone}>{priority.label}</Badge>
          {todo.dueDate && (
            <span className={cn("inline-flex items-center gap-1", overdue ? "font-semibold text-red-600" : "text-slate-500")}>
              <CalendarDays className="h-3.5 w-3.5" />
              {formatDue(todo.dueDate)}
              {overdue && " (overdue)"}
            </span>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {actions ?? (
          <>
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(todo)}
                aria-label={`Edit ${todo.title}`}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
              >
                <Pencil className="h-4 w-4" />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(todo)}
                aria-label={`Delete ${todo.title}`}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
