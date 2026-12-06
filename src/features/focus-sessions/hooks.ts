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

export interface FocusStats {
  rangeDays: number;
  timeZone: string;
  totalSec: number;
  sessionCount: number;
  completedSessions: number;
  stoppedSessions: number;
  averageSessionSec: number;
  today: { seconds: number; sessions: number };
  daily: { date: string; seconds: number; sessions: number; completed: number }[];
  byTask: { todoId: string | null; title: string; seconds: number; sessions: number }[];
}

// Every focus query starts with this key, so saving a session refreshes the sessions AND the statistics.
export const FOCUS_DATA_KEY = ["focus-data"] as const;

export function useFocusData() {
  return useQuery({
    queryKey: FOCUS_DATA_KEY,
    queryFn: () => api<FocusData>("/api/focus-sessions?days=30"),
  });
}

export function useFocusStats(days: number) {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return useQuery({
    queryKey: [...FOCUS_DATA_KEY, "stats", days, timeZone],
    queryFn: () => api<FocusStats>(`/api/focus-sessions/stats?days=${days}&tz=${encodeURIComponent(timeZone)}`),
  });
}