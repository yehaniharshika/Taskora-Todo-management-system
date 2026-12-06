"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";

export interface FocusSessionDto {
  id: string;
  todoId: string | null;
  durationSec: number;
  completed: boolean;
  startedAt: string;
}
export interface FocusData {
  sessions: FocusSessionDto[];
  totalsByTodo: { todoId: string; seconds: number }[];
}

export const FOCUS_DATA_KEY = ["focus-data"] as const;

export function useFocusData() {
  return useQuery({
    queryKey: FOCUS_DATA_KEY,
    queryFn: () => api<FocusData>("/api/focus-sessions?days=30"),
  });
}