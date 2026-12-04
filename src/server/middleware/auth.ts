// Reads the Bearer token from the Authorization header, verifies it and returns the user id, or throws 401.
import type { NextRequest } from "next/server";
import { verifyToken } from "@/server/utils/jwt";
import { AppError } from "@/server/utils/AppError";

export async function requireAuth(req: NextRequest): Promise<string> {
  const match = req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i);
  if (!match) throw AppError.unauthorized("Authentication required");

  const payload = await verifyToken(match[1].trim());
  if (!payload) throw AppError.unauthorized("Invalid or expired token");

  return payload.sub;
}