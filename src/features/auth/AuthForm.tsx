"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { Field } from "@/components/ui/ui";
import { Logo } from "@/components/ui/logo";
import { useToast } from "@/components/ui/Toaster";
import { ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { useAuth } from "./AuthProvider";
import { LoginIllustration, RegisterIllustration } from "./AuthIllustrations";

type Mode = "login" | "register";
interface FormValues {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

const buildSchema = (mode: Mode) =>
  z
    .object({
      name: z.string().trim(),
      email: z.string().trim().email("Enter a valid email address"),
      password: z.string().min(1, "Password is required"),
      confirmPassword: z.string(),
    })
    .superRefine((v, ctx) => {
      if (mode !== "register") return;
      const add = (path: string, message: string) =>
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message });
      if (v.name.length < 2) add("name", "Name must be at least 2 characters");
      if (v.password.length < 8)
        add("password", "Password must be at least 8 characters");
      else if (!/[A-Za-z]/.test(v.password))
        add("password", "Password must contain a letter");
      else if (!/[0-9]/.test(v.password))
        add("password", "Password must contain a number");

      if (!v.confirmPassword) add("confirmPassword", "Please confirm your password");
      else if (v.confirmPassword !== v.password)
        add("confirmPassword", "Passwords do not match");
    });

function strength(password: string) {
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Za-z]/.test(password) && /[0-9]/.test(password)) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score++;
  return score;
}

// Soft, filled inputs. The focus colour follows the page: brand (login) or plum (sign up).
const fieldBase =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition " +
  "placeholder:text-slate-400 focus:bg-white focus:ring-4 " +
  "aria-invalid:border-red-400 aria-invalid:focus:border-red-400 aria-invalid:focus:ring-red-400/15 " +
  "dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-800";
const fieldLogin = `${fieldBase} focus:border-brand focus:ring-brand/15`;
const fieldRegister = `${fieldBase} focus:border-plum focus:ring-plum/15`;

const eyeButton =
  "absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition-colors hover:text-slate-600 dark:hover:text-slate-200";

const copy = {
  login: {
    title: "Pick up right where you left off",
    text: "Your tasks, deadlines and reminders are waiting exactly as you left them.",
    heading: "Welcome back",
    sub: "Please log in to your account.",
    button: "Login",
  },
  register: {
    title: "Your first task is one minute away",
    text: "Create a free account and start planning your days with a lot less stress.",
    heading: "Create your account",
    sub: "Start organising your tasks in a minute.",
    button: "Create account",
  },
} as const;

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const toast = useToast();
  const { login, register: registerUser } = useAuth();
  const isRegister = mode === "register";
  const t = copy[mode];
  const fieldClass = isRegister ? fieldRegister : fieldLogin;
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [formError, setFormError] = useState("");

  const {
    register,
    handleSubmit,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(buildSchema(mode)),
    defaultValues: { name: "", email: "", password: "", confirmPassword: "" },
  });

  const score = strength(watch("password") ?? "");

  async function onSubmit(values: FormValues) {
    setFormError("");
    try {
      if (isRegister) {
        // confirmPassword is only checked in the browser; the API never receives it.
        await registerUser(
          values.name.trim(),
          values.email.trim(),
          values.password,
        );
        toast.success("Account created. Welcome aboard!");
      } else {
        await login(values.email.trim(), values.password);
      }
      router.replace("/dashboard");
    } catch (error) {
      if (error instanceof ApiError) {
        // Show server-side field errors next to the matching inputs.
        Object.entries(error.details ?? {}).forEach(([field, messages]) => {
          if (field === "name" || field === "email" || field === "password")
            setError(field, { message: messages[0] });
        });
        setFormError(error.message);
      } else {
        setFormError("Could not reach the server. Please try again.");
      }
    }
  }

  return (
    // h-dvh + overflow-y-auto: the page itself never scrolls on desktop; only very small screens scroll.
    <main className="flex h-dvh overflow-y-auto bg-slate-100 p-3 dark:bg-slate-950 sm:p-4">
      <div className="relative m-auto grid w-full max-w-5xl overflow-hidden rounded-[2rem] bg-white p-3 shadow-2xl shadow-slate-300/50 dark:bg-slate-900 dark:shadow-black/40 lg:h-[min(740px,calc(100dvh-2rem))] lg:grid-cols-2 lg:p-4">
        {/* soft glows */}
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-plum/25 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-brand/15 blur-3xl"
        />

        {/* Brand panel */}
        <section
          className={cn(
            "relative hidden flex-col justify-between overflow-hidden rounded-[1.5rem] p-8 text-white lg:flex",
            isRegister
              ? "bg-linear-to-br from-plum to-brand"
              : "bg-linear-to-br from-brand to-plum",
          )}
        >
          <div
            aria-hidden
            className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/10"
          />
          <div
            aria-hidden
            className="absolute -bottom-28 -left-20 h-72 w-72 rounded-full bg-white/10"
          />
          <div className="relative">
            <h1 className="max-w-xs text-3xl font-semibold leading-tight xl:text-4xl">
              {t.title}
            </h1>
            <p className="mt-3 max-w-xs text-white/80">{t.text}</p>
          </div>
          <div className="relative mx-auto w-full max-w-sm">
            {isRegister ? <RegisterIllustration /> : <LoginIllustration />}
          </div>
        </section>

        {/* Form */}
        <section className="relative flex overflow-y-auto px-4 py-4 sm:px-10">
          <div className="m-auto w-full max-w-sm">
            <div className="mb-2 flex justify-center">
              <Logo size={isRegister ? 56 : 64} />
            </div>

            <h2 className="text-center text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              {t.heading}
            </h2>
            <p className="mt-1 text-center text-sm text-slate-500">{t.sub}</p>

            <form
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="mt-4 space-y-3"
            >
              {formError && (
                <p
                  role="alert"
                  className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300"
                >
                  {formError}
                </p>
              )}

              {isRegister && (
                <Field label="Full name" error={errors.name?.message}>
                  <input
                    className={fieldClass}
                    autoComplete="name"
                    placeholder="Enter your name"
                    aria-invalid={!!errors.name}
                    {...register("name")}
                  />
                </Field>
              )}

              <Field label="Email" error={errors.email?.message}>
                <input
                  className={fieldClass}
                  type="email"
                  autoComplete="email"
                  placeholder="Enter your email"
                  aria-invalid={!!errors.email}
                  {...register("email")}
                />
              </Field>

              <Field
                label="Password"
                error={errors.password?.message}
                hint={
                  isRegister
                    ? "At least 8 characters, with a letter and a number."
                    : undefined
                }
              >
                <div className="relative">
                  <input
                    className={cn(fieldClass, "pr-12")}
                    type={showPassword ? "text" : "password"}
                    autoComplete={
                      isRegister ? "new-password" : "current-password"
                    }
                    placeholder="Enter your password"
                    aria-invalid={!!errors.password}
                    {...register("password")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className={eyeButton}
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                </div>
              </Field>

              {isRegister && (
                <>
                  <div className="flex gap-1.5" aria-hidden>
                    {[1, 2, 3, 4].map((i) => (
                      <span
                        key={i}
                        className={cn(
                          "h-1.5 flex-1 rounded-full transition-colors",
                          score >= i
                            ? ["bg-coral", "bg-sun", "bg-lime-400", "bg-mint"][
                                score - 1
                              ]
                            : "bg-slate-200 dark:bg-slate-700",
                        )}
                      />
                    ))}
                  </div>

                  <Field
                    label="Confirm password"
                    error={errors.confirmPassword?.message}
                  >
                    <div className="relative">
                      <input
                        className={cn(fieldClass, "pr-12")}
                        type={showConfirm ? "text" : "password"}
                        autoComplete="new-password"
                        placeholder="Re-enter your password"
                        aria-invalid={!!errors.confirmPassword}
                        {...register("confirmPassword")}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirm((v) => !v)}
                        aria-label={
                          showConfirm
                            ? "Hide confirm password"
                            : "Show confirm password"
                        }
                        className={eyeButton}
                      >
                        {showConfirm ? (
                          <EyeOff className="h-5 w-5" />
                        ) : (
                          <Eye className="h-5 w-5" />
                        )}
                      </button>
                    </div>
                  </Field>
                </>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className={cn(
                  "flex w-full items-center justify-center gap-2 rounded-xl py-3 text-base font-semibold text-white shadow-lg transition",
                  "hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0",
                  "focus-visible:outline-2 focus-visible:outline-offset-2",
                  isRegister
                    ? "bg-plum shadow-plum/30 outline-plum hover:bg-plum-dark"
                    : "bg-brand shadow-brand/30 outline-brand hover:bg-brand-dark",
                )}
              >
                {isSubmitting && <Loader2 className="h-5 w-5 animate-spin" />}
                {t.button}
              </button>
            </form>

            <p className="mt-4 text-center text-sm text-slate-500">
              {isRegister ? "Already have an account? " : "New to Taskora? "}
              <Link
                href={isRegister ? "/login" : "/register"}
                className={cn(
                  "font-semibold hover:underline",
                  isRegister ? "text-plum" : "text-brand",
                )}
              >
                {isRegister ? "Login" : "Create an account"}
              </Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}