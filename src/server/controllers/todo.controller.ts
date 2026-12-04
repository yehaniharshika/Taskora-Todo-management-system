// Handles todo HTTP requests: authenticates the caller, validates input and delegates to the service.
import { NextRequest, NextResponse } from "next/server";
import { createTodoDto, listTodosQueryDto, updateTodoDto } from "@/server/dto/todo.dto";
import { todoService } from "@/server/services/todo.service";
import { requireAuth } from "@/server/middleware/auth";
import { handleError } from "@/server/utils/response";
import { readJson } from "@/server/utils/request";

export const todoController = {
  async listToDos(req: NextRequest) {
    try {
      const userId = await requireAuth(req);
      const query = listTodosQueryDto.parse(Object.fromEntries(req.nextUrl.searchParams));
      const todos = await todoService.listTodos(userId, query);
      return NextResponse.json({ count: todos.length, todos });
    } catch (error) {
      return handleError(error);
    }
  },

  async createTodo(req: NextRequest) {
    try {
      const userId = await requireAuth(req);
      const dto = createTodoDto.parse(await readJson(req));
      const todo = await todoService.create(userId, dto);
      return NextResponse.json({ message: "Todo created successfully", todo }, { status: 201 });
    } catch (error) {
      return handleError(error);
    }
  },

  async getOneTodo(req: NextRequest, id: string) {
    try {
      const userId = await requireAuth(req);
      const todo = await todoService.getById(userId, id);
      return NextResponse.json({ todo });
    } catch (error) {
      return handleError(error);
    }
  },

  async updateTodoDto(req: NextRequest, id: string) {
    try {
      const userId = await requireAuth(req);
      const dto = updateTodoDto.parse(await readJson(req));
      const todo = await todoService.update(userId, id, dto);
      return NextResponse.json({ message: "Todo updated successfully", todo });
    } catch (error) {
      return handleError(error);
    }
  },

  async removeTodo(req: NextRequest, id: string) {
    try {
      const userId = await requireAuth(req);
      await todoService.remove(userId, id);
      return NextResponse.json({ message: "Todo deleted successfully" });
    } catch (error) {
      return handleError(error);
    }
  },
};