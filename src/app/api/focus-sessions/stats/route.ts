import type { NextRequest } from "next/server";
import { focusSessionController } from "@/server/controllers/focus-session.controller";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = (req: NextRequest) => focusSessionController.stats(req);