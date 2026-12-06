import type { NextRequest } from "next/server";
import { aiAssistantController } from "@/server/controllers/ai-assistant.controller";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = (req: NextRequest) => aiAssistantController.chat(req);