// Business logic for registration, login and current-user lookup.
import {
  RegisterDTO,
  LoginDTO,
  ForgotPasswordDTO,
  ResetPasswordDTO,
} from "../dto/auth.dto";
import { passwordResetRepository } from "../repositories/passwordReset.repository";
import { userRepository } from "../repositories/user.repository";
import { AppError } from "../utils/AppError";
import { signToken } from "../utils/jwt";
import { sendPasswordResetEmail } from "../utils/mailer";
import { comparePassword, hashPassword } from "../utils/password";
import { generateResetToken, hashToken } from "../utils/token";

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

export const authService = {
  async register(dto: RegisterDTO) {
    const existingUser = await userRepository.findByEmail(dto.email);

    if (existingUser)
      throw AppError.conflict("User with this email is registered");

    const passwordHash = await hashPassword(dto.password);
    const user = await userRepository.create({
      name: dto.name,
      email: dto.email,
      passwordHash,
    });

    return user;
  },

  async login(dto: LoginDTO) {
    const user = await userRepository.findByEmail(dto.email);
    const valid = user
      ? await comparePassword(
          dto.password,
          (user as typeof user & { passwordHash: string }).passwordHash,
        )
      : false;
    // same message for unknown email and wrong password
    if (!user || !valid)
      throw AppError.unauthorized("Invalid email or password");

    const token = await signToken(user);
    return { user: { id: user.id, name: user.name, email: user.email }, token };
  },

  async getCurrentUser(userId: string) {
    const user = await userRepository.findById(userId);
    if (!user) throw AppError.unauthorized("User no longer exists");
    return user;
  },

  // Behaves the same whether or not the email exists, so it cannot be used to discover accounts.
  // Behaves the same whether or not the email exists, so it cannot be used to discover accounts.
  async forgotPassword(dto: ForgotPasswordDTO) {
    const user = await userRepository.findByEmail(dto.email);
    if (!user) {
      // Terminal only (never in the response): explains why no email was sent.
      if (process.env.NODE_ENV !== "production") {
        console.log(
          `[mail] No account is registered with ${dto.email}, so no reset email was sent.`,
        );
      }
      return { resetToken: undefined };
    }

    const { raw, hash } = generateResetToken();
    await passwordResetRepository.deleteForUser(user.id); // only the newest link works
    await passwordResetRepository.create({
      userId: user.id,
      tokenHash: hash,
      expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
    });

    try {
      await sendPasswordResetEmail(user.email, raw);
    } catch (error) {
      console.error("[mail] Could not send the password reset email:", error);
    }

    // The raw token is returned only outside production, so the flow can be tested in Postman without real email.
    return {
      resetToken: process.env.NODE_ENV === "production" ? undefined : raw,
    };
  },

  async resetPassword(dto: ResetPasswordDTO) {
    const record = await passwordResetRepository.findValidByHash(
      hashToken(dto.token),
    );
    if (!record)
      throw AppError.badRequest("Reset link is invalid or has expired");

    await passwordResetRepository.resetPassword(
      record.userId,
      await hashPassword(dto.password),
    );
  },
};
