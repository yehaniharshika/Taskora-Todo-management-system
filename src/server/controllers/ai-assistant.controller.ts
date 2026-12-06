import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { assistantRequestSchema } from "@/server/dto/ai-assistant.dto";
import { getCurrentUserId, unauthorized } from "@/server/middleware/current-user";
import { AssistantError, aiAssistantService } from "@/server/services/ai-assistant.service";
import { readJson } from "@/server/utils/request";
import { handleError } from "@/server/utils/response";

export const aiAssistantController = {
  async chat(req: NextRequest) {
    try {
      const userId = await getCurrentUserId(req);
      if (!userId) return unauthorized();

      const input = assistantRequestSchema.parse(await readJson(req));
      return NextResponse.json(await aiAssistantService.chat(input));
    } catch (error) {
      if (error instanceof AssistantError) {
        return NextResponse.json({ error: error.message }, { status: error.status });
      }
      return handleError(error);
    }
  },
};