// Handles auth HTTP requests: validates input, calls the service and returns JSON responses.
import { NextRequest, NextResponse } from "next/server";
import { authService } from "@/server/services/auth.service";
import { requireAuth } from "@/server/middleware/auth";
import { handleError } from "@/server/utils/response";
import { readJson } from "@/server/utils/request";
import { loginDTO, registerDTO } from "../dto/auth.dto";

export const authController = {
  async register(req: NextRequest) {
    try {
      const dto = registerDTO.parse(await readJson(req));
      const user = await authService.register(dto);
      return NextResponse.json(
        { message: "Account created successfully.", user },
        { status: 201 }
      );
    } catch (error) {
      return handleError(error);
    }
  },

  async login(req: NextRequest) {
    try {
      const dto = loginDTO.parse(await readJson(req));
      const { user, token } = await authService.login(dto);
      return NextResponse.json({
        message: "Login successfully.",
        token,
        user,
      });
    } catch (error) {
      return handleError(error);
    }
  },

  // JWTs are stateless: logging out means the client discards its token.
  // This endpoint only confirms the caller is authenticated.
  async logout(req: NextRequest) {
    try {
      await requireAuth(req);
      return NextResponse.json({ message: "Logged out successfully" });
    } catch (error) {
      return handleError(error);
    }
  },

  async me(req: NextRequest) {
    try {
      const userId = await requireAuth(req);
      const user = await authService.getCurrentUser(userId);
      return NextResponse.json({ user });
    } catch (error) {
      return handleError(error);
    }
  },
};