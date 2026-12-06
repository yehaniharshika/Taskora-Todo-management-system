import { AppError } from "@/server/utils/AppError";
import type {
  CreateFocusSessionInput,
  FocusOverviewResponse,
  FocusSessionResponse,
} from "@/server/dto/focus-session.dto";
import { focusSessionRepository } from "@/server/repositories/focus-session.repository";

const DAY_MS = 24 * 60 * 60 * 1000;

export const focusSessionService = {
  async recordSession(userId: string, input: CreateFocusSessionInput): Promise<FocusSessionResponse> {
    // A session can only be linked to the user's own todo. (The DTO already checked the numbers and dates.)
    if (input.todoId) {
      const todo = await focusSessionRepository.findOwnedTodo(userId, input.todoId);
      if (!todo) throw AppError.badRequest("Todo not found");
    }

    return focusSessionRepository.create({
      userId,
      todoId: input.todoId,
      durationSec: input.durationSec,
      plannedSec: input.plannedSec,
      completed: input.completed,
      startedAt: input.startedAt,
      endedAt: input.endedAt,
    });
  },

  async getOverview(userId: string, days: number): Promise<FocusOverviewResponse> {
    const since = new Date(Date.now() - days * DAY_MS);
    const [sessions, totalsByTodo] = await Promise.all([
      focusSessionRepository.listSince(userId, since),
      focusSessionRepository.totalsByTodo(userId),
    ]);
    return { sessions, totalsByTodo };
  },
};