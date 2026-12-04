import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function GET() {
  const users = await prisma.user.count();
  return Response.json({ status: "Health check: ok", users });
}