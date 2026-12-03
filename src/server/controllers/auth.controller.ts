// Handles auth HTTP requests: validates input, calls the service, sets or clears the auth cookie.
import { NextRequest, NextResponse } from "next/server";
import { registerDTO, loginDTO } from "../dto/auth.dto";
import { authService } from "@/server/services/auth.service";
import { requireAuth } from "@/server/middleware/auth";
import { AUTH_COOKIE, authCookieOptions } from "@/server/utils/jwt";
import { handleError } from "@/server/utils/response";
import { readJson } from "@/server/utils/request";

export const authController = {
  async register(req: NextRequest) {
    try {
      const dto = registerDTO.parse(await readJson(req));
      const user = await authService.register(dto);
      return NextResponse.json({ user }, { status: 201 });
    } catch (error) {
      return handleError(error);
    }
  },

  async login(req: NextRequest) {
    try {
      const dto = loginDTO.parse(await readJson(req));
      const { user, token } = await authService.login(dto);
      const res = NextResponse.json({ user });
      res.cookies.set(AUTH_COOKIE, token, authCookieOptions);
      return res;
    } catch (error) {
      return handleError(error);
    }
  },

  async logout() {
    const res = NextResponse.json({ message: "Logged out" });
    res.cookies.set(AUTH_COOKIE, "", { ...authCookieOptions, maxAge: 0 });
    return res;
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