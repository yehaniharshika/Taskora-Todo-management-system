"use client";
// Reminds the user about todos with a due time: a toast and, when allowed, a browser notification.
import { useEffect, useRef } from "react";
import { parseISO } from "date-fns";
import { useToast } from "@/components/ui/Toaster";
import { hasTime, type Todo } from "./lib";

const LEAD_MS = 15 * 60 * 1000;
const GRACE_MS = 60 * 60 * 1000;

export function useDueNotifications(todos: Todo[] | undefined) {
  const toast = useToast();
  const notified = useRef(new Set<string>());

  useEffect(() => {
    if (!todos) return;

    const check = () => {
      const now = Date.now();
      for (const todo of todos) {
        if (todo.status !== "PENDING" || !todo.dueDate || notified.current.has(todo.id)) continue;
        const due = parseISO(todo.dueDate);
        if (!hasTime(due)) continue;

        const diff = due.getTime() - now;
        if (diff <= LEAD_MS && diff > -GRACE_MS) {
          notified.current.add(todo.id);
          toast.info(`Reminder: "${todo.title}" is due ${diff > 0 ? "soon" : "now"}.`);
          if ("Notification" in window && Notification.permission === "granted") {
            new Notification("Todo reminder", { body: todo.title });
          }
        }
      }
    };

    check();
    const id = setInterval(check, 60_000);
    return () => clearInterval(id);
  }, [todos, toast]);
}
