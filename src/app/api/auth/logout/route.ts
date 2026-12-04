// POST /api/auth/logout - confirms logout; the client discards its token.
import { NextRequest } from "next/server";
import { authController } from "@/server/controllers/auth.controller";

export const POST = (req: NextRequest) => authController.logout(req);