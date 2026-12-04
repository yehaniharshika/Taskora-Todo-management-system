"use client";
// Data hooks for todos (TanStack Query) backed by the /api/todos endpoints.
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import type { Todo, TodoInput } from "./lib";

export interface TodoFilters {
  search?: string;
  status?: "all" | "pending" | "completed";
  priority?: "all" | "low" | "medium" | "high";
  sort?: "newest" | "oldest" | "dueDate" | "priority";
}

function toQuery(filters: TodoFilters) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value && value !== "all") params.set(key, value);
  });
  const query = params.toString();
  return query ? `?${query}` : "";
}

export function useTodos(filters: TodoFilters = {}) {
  return useQuery({
    queryKey: ["todos", filters],
    queryFn: async () => (await api<{ todos: Todo[] }>(`/api/todos${toQuery(filters)}`)).todos,
    placeholderData: keepPreviousData,
  });
}

function useRefreshTodos() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ["todos"] });
}

export function useCreateTodo() {
  const refresh = useRefreshTodos();
  return useMutation({
    mutationFn: (input: TodoInput) => api<{ todo: Todo }>("/api/todos", { method: "POST", body: input }),
    onSuccess: refresh,
  });
}

export function useUpdateTodo() {
  const refresh = useRefreshTodos();
  return useMutation({
    mutationFn: ({ id, ...input }: TodoInput & { id: string }) =>
      api<{ todo: Todo }>(`/api/todos/${id}`, { method: "PATCH", body: input }),
    onSuccess: refresh,
  });
}

export function useDeleteTodo() {
  const refresh = useRefreshTodos();
  return useMutation({
    mutationFn: (id: string) => api<{ message: string }>(`/api/todos/${id}`, { method: "DELETE" }),
    onSuccess: refresh,
  });
}
