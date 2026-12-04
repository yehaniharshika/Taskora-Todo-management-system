// POST /api/auth/login - signs a user in and sets the auth cookie.
import { NextRequest } from "next/server";
import { authController } from "@/server/controllers/auth.controller";

export const POST = (req: NextRequest) => authController.login(req);