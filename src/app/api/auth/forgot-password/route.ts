import { authController } from "@/server/controllers/auth.controller";
import { NextRequest } from "next/server";

export const POST = (req: NextRequest) => authController.forgotPassword(req);