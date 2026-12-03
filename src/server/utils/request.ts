// Safe JSON body reader that returns a clear 400 error for malformed JSON.
import type { NextRequest } from "next/server";
import { AppError } from "./AppError";

export async function readJson(req: NextRequest): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw AppError.badRequest("Request body must be valid JSON");
  }
}