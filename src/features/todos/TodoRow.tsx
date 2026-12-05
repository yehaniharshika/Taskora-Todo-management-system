"use client";
// One todo line: checkbox, title, priority, due date and actions. Reused by several pages.
// variant "row" = compact list line (dashboard etc.), variant "card" = colourful task card (My Todos).
import { CalendarDays, Check, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/ui";
import { cn } from "@/lib/utils";
import { PRIORITY_META, formatDue, isDueToday, isOverdue, type Priority, type Todo } from "./lib";

interface TodoRowProps {
  todo: Todo;
  onToggle?: (todo: Todo) => void;
  onEdit?: (todo: Todo) => void;
  onDelete?: (todo: Todo) => void;
  /** Replaces the default edit/delete buttons. */
  actions?: React.ReactNode;
  variant?: "row" | "card";
  /** Position in the list; used to stagger the card entrance animation. */
  index?: number;
}

// Card colours: a soft tint per priority, plus special looks for completed and overdue tasks.
const CARD_SURFACE: Record<Priority, string> = {
  HIGH: "border-red-200/80 bg-linear-to-r from-red-50 via-white to-white hover:border-red-300 dark:border-red-500/25 dark:from-red-500/10 dark:via-slate-900 dark:to-slate-900",
  MEDIUM:
    "border-amber-200/80 bg-linear-to-r from-amber-50 via-white to-white hover:border-amber-300 dark:border-amber-500/25 dark:from-amber-500/10 dark:via-slate-900 dark:to-slate-900",
  LOW: "border-sky-200/80 bg-linear-to-r from-sky-50 via-white to-white hover:border-sky-300 dark:border-sky-500/25 dark:from-sky-500/10 dark:via-slate-900 dark:to-slate-900",
};
const DONE_SURFACE =
  "border-emerald-200/80 bg-linear-to-r from-emerald-50 via-white to-white hover:border-emerald-300 dark:border-emerald-500/25 dark:from-emerald-500/10 dark:via-slate-900 dark:to-slate-900";
const OVERDUE_SURFACE =
  "border-rose-300/80 bg-linear-to-r from-rose-100/80 via-white to-white hover:border-rose-400 dark:border-rose-500/35 dark:from-rose-500/15 dark:via-slate-900 dark:to-slate-900";

export function TodoRow({ todo, onToggle, onEdit, onDelete, actions, variant = "row", index = 0 }: TodoRowProps) {
  const card = variant === "card";
  const done = todo.status === "COMPLETED";
  const overdue = isOverdue(todo);
  const dueToday = isDueToday(todo);
  const priority = PRIORITY_META[todo.priority];

  const surface = done ? DONE_SURFACE : overdue ? OVERDUE_SURFACE : CARD_SURFACE[todo.priority];
  const accent = done ? "#2dd4a7" : overdue ? "#ef4444" : priority.hex;

  const dueChip = overdue
    ? "bg-red-100 text-red-600 dark:bg-red-500/15 dark:text-red-300"
    : dueToday
      ? "bg-brand/10 text-brand dark:text-indigo-300"
      : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400";

  return (
    <div
      style={card ? { animationDelay: `${Math.min(index, 8) * 55}ms` } : undefined}
      className={cn(
        card
          ? cn(
              "animate-card-in group relative flex items-start gap-3.5 overflow-hidden rounded-2xl border py-4 pl-5 pr-3 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg",
              surface
            )
          : "flex items-start gap-3 px-4 py-3.5 transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
      )}
    >
      {card && <span aria-hidden className="absolute inset-y-0 left-0 w-1.5" style={{ backgroundColor: accent }} />}

      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={done ? "Mark as pending" : "Mark as completed"}
        onClick={() => onToggle?.(todo)}
        className={cn(
          "mt-0.5 flex shrink-0 items-center justify-center border-2 transition-all duration-200",
          card ? "h-6 w-6 rounded-full active:scale-90" : "h-5 w-5 rounded-md",
          done
            ? card
              ? "border-transparent bg-linear-to-br from-emerald-400 to-teal-500 text-white shadow-md shadow-emerald-500/30"
              : "border-indigo-600 bg-indigo-600 text-white"
            : card
              ? "border-slate-300 bg-white/70 hover:border-brand hover:bg-brand/10 dark:border-slate-600 dark:bg-slate-900/50"
              : "border-slate-300 hover:border-indigo-500 dark:border-slate-600"
        )}
      >
        {done && <Check className={cn("h-3.5 w-3.5", card && "animate-check-pop")} strokeWidth={card ? 3.5 : 3} />}
      </button>

      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "font-medium text-slate-900 transition-colors dark:text-slate-100",
            card ? "text-[15px] font-semibold" : "truncate",
            card && !done && "truncate",
            done && "text-slate-400 line-through dark:text-slate-500",
            card && done && "truncate"
          )}
        >
          {todo.title}
        </p>
        {todo.description && (
          <p className={cn("mt-0.5 text-sm text-slate-500", card ? "line-clamp-2" : "truncate")}>{todo.description}</p>
        )}

        <div className={cn("flex flex-wrap items-center text-xs", card ? "mt-2.5 gap-2" : "mt-2 gap-2.5")}>
          <Badge tone={priority.tone}>{priority.label}</Badge>

          {todo.dueDate &&
            (card ? (
              <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium", dueChip)}>
                <CalendarDays className="h-3.5 w-3.5" />
                {formatDue(todo.dueDate)}
                {overdue && " (overdue)"}
              </span>
            ) : (
              <span className={cn("inline-flex items-center gap-1", overdue ? "font-semibold text-red-600" : "text-slate-500")}>
                <CalendarDays className="h-3.5 w-3.5" />
                {formatDue(todo.dueDate)}
                {overdue && " (overdue)"}
              </span>
            ))}

          {card && done && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
              <Check className="h-3 w-3" strokeWidth={3} /> Done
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
                className={cn(
                  "rounded-lg p-2 text-slate-400 transition",
                  card
                    ? "rounded-xl hover:scale-110 hover:bg-white hover:text-brand hover:shadow-sm dark:hover:bg-slate-800"
                    : "hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                )}
              >
                <Pencil className="h-4 w-4" />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(todo)}
                aria-label={`Delete ${todo.title}`}
                className={cn(
                  "rounded-lg p-2 text-slate-400 transition hover:text-red-600",
                  card
                    ? "rounded-xl hover:scale-110 hover:bg-white hover:shadow-sm dark:hover:bg-red-500/10"
                    : "hover:bg-red-50 dark:hover:bg-red-500/10"
                )}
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