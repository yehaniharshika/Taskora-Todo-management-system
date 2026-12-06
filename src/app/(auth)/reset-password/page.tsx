import type { Metadata } from "next";
import { AuthForm } from "@/features/auth/AuthForm";

export const metadata: Metadata = { title: "Reset password | Taskora" };

export default function ResetPasswordPage() {
  return <AuthForm mode="reset" />;
}