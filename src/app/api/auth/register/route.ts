// POST /api/auth/register - creates a new account.
import { NextRequest } from "next/server";
import { authController } from "@/server/controllers/auth.controller";

export const POST = (req: NextRequest) => authController.register(req);