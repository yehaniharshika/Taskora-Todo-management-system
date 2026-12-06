import type { NextRequest } from "next/server";
import { musicController } from "@/server/controllers/music.controller";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = (req: NextRequest) => musicController.search(req);