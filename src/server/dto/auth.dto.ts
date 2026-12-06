import { z } from "zod";

const email = z
  .string()
  .trim()
  .toLowerCase()
  .email("Please enter a valid email address")
  .refine(
    (value) => {
      const blockedDomains = [
        "example.com",
        "example.org",
        "example.net",
        "test.com",
      ];

      const domain = value.split("@")[1];

      return !blockedDomains.includes(domain);
    },
    {
      message: "Please enter a valid email address",
    },
  );

const strongPassword = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(15, "Password must be at most 15 characters")
  .regex(/[A-Za-z]/, "Password must contain a letter")
  .regex(/[0-9]/, "Password must contain a number");

export const registerDTO = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  email: email,
  password: strongPassword,
});

export const loginDTO = z.object({
  email,
  password: z.string().min(1, "Password must be required"),
});

export const forgotPasswordDTO = z.object({ email });

export const resetPasswordDTO = z.object({
  token: z.string().trim().min(1, "Reset token is required"),
  password: strongPassword,
});

export type RegisterDTO = z.infer<typeof registerDTO>;
export type LoginDTO = z.infer<typeof loginDTO>;
export type ForgotPasswordDTO = z.infer<typeof forgotPasswordDTO>;
export type ResetPasswordDTO = z.infer<typeof resetPasswordDTO>;
