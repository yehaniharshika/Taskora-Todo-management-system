// Reads the auth cookie inside Server Components and returns the current session, or null.
import { cookies } from "next/headers";
import { AUTH_COOKIE, verifyToken } from "./jwt";

export async function getSession() {
  const token = cookies().get(AUTH_COOKIE)?.value;
  return token ? verifyToken(token) : null;
}