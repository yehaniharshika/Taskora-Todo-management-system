import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { musicSearchQuerySchema } from "@/server/dto/music.dto";
import { getCurrentUserId, unauthorized } from "@/server/middleware/current-user";
import { MusicError, musicService } from "@/server/services/music.service";
import { handleError } from "@/server/utils/response";

export const musicController = {
  async search(req: NextRequest) {
    try {
      // Only signed-in users can search, so strangers cannot use up the YouTube quota.
      const userId = await getCurrentUserId(req);
      if (!userId) return unauthorized();

      const { q } = musicSearchQuerySchema.parse({ q: req.nextUrl.searchParams.get("q") ?? "" });
      return NextResponse.json(await musicService.search(q));
    } catch (error) {
      if (error instanceof MusicError) {
        return NextResponse.json({ error: error.message }, { status: error.status });
      }
      return handleError(error);
    }
  },
};