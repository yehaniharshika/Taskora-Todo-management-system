// GET, PATCH and DELETE /api/todos/:id - read, edit or delete one of your todos.
import { NextRequest } from "next/server";
import { todoController } from "@/server/controllers/todo.controller";

type Context = { params: { id: string } };

export const GET = (req: NextRequest, { params }: Context) =>
  todoController.getOneTodo(req, params.id);

export const PATCH = (req: NextRequest, { params }: Context) =>
  todoController.updateTodoDto(req, params.id);

export const DELETE = (req: NextRequest, { params }: Context) =>
  todoController.removeTodo(req, params.id);

