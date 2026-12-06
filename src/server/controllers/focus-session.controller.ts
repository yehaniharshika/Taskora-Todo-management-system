import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  createFocusSessionSchema,
  focusOverviewQuerySchema,
  focusStatsQuerySchema,
} from "@/server/dto/focus-session.dto";
import { getCurrentUserId, unauthorized } from "@/server/middleware/current-user";
import { focusSessionService } from "@/server/services/focus-session.service";
import { readJson } from "@/server/utils/request";
import { handleError } from "@/server/utils/response";

export const focusSessionController = {
  async create(req: NextRequest) {
    try {
      const userId = await getCurrentUserId(req);
      if (!userId) return unauthorized();

      const input = createFocusSessionSchema.parse(await readJson(req));
      const session = await focusSessionService.recordSession(userId, input);
      return NextResponse.json(session, { status: 201 });
    } catch (error) {
      return handleError(error);
    }
  },

  async overview(req: NextRequest) {
    try {
      const userId = await getCurrentUserId(req);
      if (!userId) return unauthorized();

      const { days } = focusOverviewQuerySchema.parse({
        days: req.nextUrl.searchParams.get("days") ?? undefined,
      });
      return NextResponse.json(await focusSessionService.getOverview(userId, days));
    } catch (error) {
      return handleError(error);
    }
  },

  async stats(req: NextRequest) {
    try {
      const userId = await getCurrentUserId(req);
      if (!userId) return unauthorized();

      const params = req.nextUrl.searchParams;
      const { days, tz } = focusStatsQuerySchema.parse({
        days: params.get("days") ?? undefined,
        tz: params.get("tz") ?? undefined,
      });
      return NextResponse.json(await focusSessionService.getStats(userId, days, tz));
    } catch (error) {
      return handleError(error);
    }
  },
};