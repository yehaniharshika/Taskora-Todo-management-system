// Business logic for todos: ownership checks and completion bookkeeping.
import {
  todoRepository,
  type TodoUpdateData,
} from "@/server/repositories/todo.repository";
import { AppError } from "@/server/utils/AppError";
import type {
  CreateTodoDto,
  ListTodosQuery,
  UpdateTodoDto,
} from "@/server/dto/todo.dto";

export const todoService = {
  listTodos(userId: string, query: ListTodosQuery) {
    return todoRepository.findManyTodosForUser(userId, query);
  },

  // Returns 404 both when the todo does not exist and when it belongs to someone else.
  async getById(userId: string, id: string) {
    const todo = await todoRepository.findTodoByIdForUser(id, userId);
    if (!todo) throw AppError.notFound("Todo not found");
    return todo;
  },

  create(userId: string, dto: CreateTodoDto) {
    return todoRepository.create({
      userId,
      title: dto.title,
      description: dto.description ?? null,
      priority: dto.priority,
      dueDate: dto.dueDate ?? null,
    });
  },

  async update(userId: string, id: string, dto: UpdateTodoDto) {
    const existing = await todoService.getById(userId, id);

    const data: TodoUpdateData = { ...dto };
    // Record when a todo is completed, and clear it when it goes back to pending.
    if (dto.status && dto.status !== existing.status) {
      data.completedAt = dto.status === "COMPLETED" ? new Date() : null;
    }
    return todoRepository.update(id, userId, data);
  },

  async remove(userId: string, id: string) {
    await todoService.getById(userId, id);
    await todoRepository.delete(id, userId);
  },
};