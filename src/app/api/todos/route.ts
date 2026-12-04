// GET /api/todos - list, search and filter your todos. POST /api/todos - create a todo.
import { NextRequest } from "next/server";
import { todoController } from "@/server/controllers/todo.controller";

export const GET = (req: NextRequest) => todoController.listToDos(req);

export const POST = (req: NextRequest) => todoController.createTodo(req);