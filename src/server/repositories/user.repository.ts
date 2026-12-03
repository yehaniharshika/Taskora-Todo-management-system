import { prisma } from "../utils/prisma";

const publicFields = {
  id: true,
  name: true,
  email: true,
  createdAt: true,
  updatedAt: true,
};

export const userRepository = {
  findByEmail: (email: string) =>
    prisma.user.findUnique({ where: { email }, select: publicFields }),

  findById: (id: string) =>
    prisma.user.findUnique({ where: { id }, select: publicFields }),

  create: (data: { name: string; email: string; passwordHash: string }) =>
    prisma.user.create({ data, select: publicFields }),
};
