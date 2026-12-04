// GET /api/auth/me - returns the currently authenticated user.
import { NextRequest } from "next/server";
import { authController } from "@/server/controllers/auth.controller";

export const GET = (req: NextRequest) => authController.me(req);