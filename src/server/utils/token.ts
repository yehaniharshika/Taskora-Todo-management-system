// One-time token helpers for password reset: the raw token is sent to the user, only its SHA-256 hash is stored.
import { createHash, randomBytes } from "crypto";

export const hashToken = (rawToken: string) =>
  createHash("sha256").update(rawToken).digest("hex");

export function generateResetToken() {
  const raw = randomBytes(32).toString("hex");
  return { raw, hash: hashToken(raw) };
}