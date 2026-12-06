import type { NextRequest } from "next/server";
import { focusSessionController } from "@/server/controllers/focus-session.controller";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = (req: NextRequest) => focusSessionController.create(req);
export const GET = (req: NextRequest) => focusSessionController.overview(req);