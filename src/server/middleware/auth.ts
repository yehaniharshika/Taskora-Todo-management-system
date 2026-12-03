// Reads and verifies the auth cookie and returns the user id, or throws 401.
import type { NextRequest } from "next/server";
import { AUTH_COOKIE, verifyToken } from "@/server/utils/jwt";
import { AppError } from "@/server/utils/AppError";

export async function requireAuth(req: NextRequest): Promise<string> {
  const token = req.cookies.get(AUTH_COOKIE)?.value;
  if (!token) throw AppError.unauthorized("Authentication required");

  const payload = await verifyToken(token);
  if (!payload) throw AppError.unauthorized("Invalid or expired token");

  return payload.sub;
}