// Reads the Bearer token and returns the signed-in user's id (or null).
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { verifyToken } from "@/server/utils/jwt";

export async function getCurrentUserId(req: NextRequest): Promise<string | null> {
  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) return null;
  const payload = await verifyToken(token);
  return payload?.sub ?? null;
}

export function unauthorized() {
  return NextResponse.json({ error: "Authentication required" }, { status: 401 });
}