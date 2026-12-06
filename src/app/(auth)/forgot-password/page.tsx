import type { Metadata } from "next";
import { AuthForm } from "@/features/auth/AuthForm";

export const metadata: Metadata = { title: "Forgot password | Taskora" };

export default function ForgotPasswordPage() {
  return <AuthForm mode="forgot" />;
}