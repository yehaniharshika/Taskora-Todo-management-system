import { prisma } from "@/server/utils/prisma";

export const passwordResetRepository = {
  create: (data: { userId: string; tokenHash: string; expiresAt: Date }) =>
    prisma.passwordResetToken.create({ data }),

  deleteForUser: (userId: string) =>
    prisma.passwordResetToken.deleteMany({ where: { userId } }),

  // A token is valid while it exists and has not expired.
  findValidByHash: (tokenHash: string) =>
    prisma.passwordResetToken.findFirst({
      where: { tokenHash, expiresAt: { gt: new Date() } },
    }),

  // Saves the new password and deletes every reset token of the user, in one transaction.
  resetPassword: (userId: string, passwordHash: string) =>
    prisma.$transaction([
      prisma.user.update({ where: { id: userId }, data: { passwordHash } }),
      prisma.passwordResetToken.deleteMany({ where: { userId } }),
    ]),
};