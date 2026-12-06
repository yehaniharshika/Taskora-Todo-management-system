import { NextRequest } from "next/server";
import { authController } from "@/server/controllers/auth.controller";

export const dynamic = "force-dynamic"; // reads the Authorization header, so never prerender

export const GET = (req: NextRequest) => authController.me(req);