"use client";
// Login, sign up, forgot password and reset password: one form component, four modes.
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Link2,
  Loader2,
  MailCheck,
} from "lucide-react";
import { Field } from "@/components/ui/ui";
import { Logo } from "@/components/ui/logo";
import { useToast } from "@/components/ui/Toaster";
import { ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { useAuth } from "./AuthProvider";
import { LoginIllustration, RegisterIllustration } from "./AuthIllustrations";

type Mode = "login" | "register" | "forgot" | "reset";
interface FormValues {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

// Same rules as the backend (auth.dto.ts): a valid address that is not on a fake-domain list.
const BLOCKED_EMAIL_DOMAINS = ["example.com", "example.org", "example.net", "test.com"];
const MAX_PASSWORD = 15;

function isValidEmail(value: string) {
  const email = value.trim().toLowerCase();
  if (!z.string().email().safeParse(email).success) return false;
  return !BLOCKED_EMAIL_DOMAINS.includes(email.split("@")[1]);
}

const buildSchema = (mode: Mode) =>
  z
    .object({
      name: z.string().trim(),
      email: z.string().trim(),
      password: z.string(),
      confirmPassword: z.string(),
    })
    .superRefine((v, ctx) => {
      const add = (path: string, message: string) =>
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message });

      if (mode !== "reset" && !isValidEmail(v.email))
        add("email", "Enter a valid email address");

      if (mode === "login" && !v.password)
        add("password", "Password is required");

      if (mode === "register" && v.name.length < 2)
        add("name", "Name must be at least 2 characters");

      if (mode === "register" || mode === "reset") {
        if (v.password.length < 8)
          add("password", "Password must be at least 8 characters");
        else if (v.password.length > MAX_PASSWORD)
          add("password", `Password must be at most ${MAX_PASSWORD} characters`);
        else if (!/[A-Za-z]/.test(v.password))
          add("password", "Password must contain a letter");
        else if (!/[0-9]/.test(v.password))
          add("password", "Password must contain a number");

        if (!v.confirmPassword)
          add("confirmPassword", "Please confirm your password");
        else if (v.confirmPassword !== v.password)
          add("confirmPassword", "Passwords do not match");
      }
    });

function strength(password: string) {
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Za-z]/.test(password) && /[0-9]/.test(password)) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score++;
  return score;
}

//   POST /api/auth/forgot-password  { email }            -> 200 (always, so nobody can probe which emails exist)
//   POST /api/auth/reset-password   { token, password }  -> 200, or 400 { message } for a bad / expired token
async function postJson(url: string, body: unknown) {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Could not reach the server. Please try again.");
  }
  if (response.ok) return;
  const data = await response.json().catch(() => null);
  throw new Error(
    data?.message ?? data?.error ?? "Something went wrong. Please try again.",
  );
}

// Soft, filled inputs. The focus colour follows the page: brand (login) or plum (sign up).
const fieldBase =
  "w-full rounded-xl border border-slate-200 bg-slate-50 text-slate-900 outline-none transition " +
  "placeholder:text-slate-400 focus:bg-white focus:ring-4 " +
  "aria-invalid:border-red-400 aria-invalid:focus:border-red-400 aria-invalid:focus:ring-red-400/15 " +
  "dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-800";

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
  forgot: {
    title: "Forgot your password?",
    text: "No worries. It happens to everyone. We will help you set a new one in a minute.",
    heading: "Reset your password",
    sub: "Enter your email and we will send you a reset link.",
    button: "Send reset link",
  },
  reset: {
    title: "A fresh start for your account",
    text: "Pick a new password and you will be back to your tasks in no time.",
    heading: "Set a new password",
    sub: "Choose a strong password you have not used before.",
    button: "Update password",
  },
} as const;

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const toast = useToast();
  const { login, register: registerUser } = useAuth();
  const isRegister = mode === "register";
  const isForgot = mode === "forgot";
  const isReset = mode === "reset";
  const askPassword = mode !== "forgot";
  const askConfirm = isRegister || isReset;
  const t = copy[mode];

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [formError, setFormError] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null); // forgot: email the link was sent to
  const [resetDone, setResetDone] = useState(false); // reset: password changed
  // reset: the ?token=... from the email link. undefined = not read yet, null = missing.
  const [token, setToken] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    if (isReset)
      setToken(new URLSearchParams(window.location.search).get("token"));
  }, [isReset]);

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

  // The sign up form is the longest, so it uses smaller inputs and tighter spacing to fit without scrolling.
  const fieldClass = cn(
    fieldBase,
    isRegister ? "px-3.5 py-2.5 text-sm" : "px-4 py-3",
    isRegister
      ? "focus:border-plum focus:ring-plum/15"
      : "focus:border-brand focus:ring-brand/15",
  );
  const buttonClass = cn(
    "flex w-full items-center justify-center gap-2 rounded-xl font-semibold text-white shadow-lg transition",
    isRegister ? "py-2.5 text-sm" : "py-3 text-base",
    "hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0",
    "focus-visible:outline-2 focus-visible:outline-offset-2",
    isRegister
      ? "bg-plum shadow-plum/30 outline-plum hover:bg-plum-dark"
      : "bg-brand shadow-brand/30 outline-brand hover:bg-brand-dark",
  );

  async function onSubmit(values: FormValues) {
    setFormError("");
    try {
      if (isForgot) {
        await postJson("/api/auth/forgot-password", {
          email: values.email.trim(),
        });
        setSentTo(values.email.trim());
        return;
      }
      if (isReset) {
        await postJson("/api/auth/reset-password", {
          token,
          password: values.password,
        });
        toast.success("Password updated. You can log in now.");
        setResetDone(true);
        return;
      }
      if (isRegister) {
        // confirmPassword is only checked in the browser; the API never receives it.
        await registerUser(
          values.name.trim(),
          values.email.trim(),
          values.password,
        );
        toast.success("Account created successfully. Please log in.");
        router.replace("/login");
        return;
      }
      await login(values.email.trim(), values.password);
      router.replace("/dashboard");
    } catch (error) {
      if (error instanceof ApiError) {
        // Show server-side field errors next to the matching inputs.
        Object.entries(error.details ?? {}).forEach(([field, messages]) => {
          if (field === "name" || field === "email" || field === "password")
            setError(field, { message: messages[0] });
        });
        setFormError(error.message);
      } else if ((isForgot || isReset) && error instanceof Error) {
        setFormError(error.message);
      } else {
        setFormError("Could not reach the server. Please try again.");
      }
    }
  }

  // What the right-hand side shows: the form, or one of the result screens.
  const view =
    isForgot && sentTo
      ? "sent"
      : isReset && resetDone
        ? "done"
        : isReset && token === null
          ? "invalid"
          : isReset && token === undefined
            ? "loading"
            : "form";

  const backToLogin = (
    <p className="mt-4 text-center text-sm">
      <Link
        href="/login"
        className="inline-flex items-center gap-1.5 font-semibold text-brand hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to login
      </Link>
    </p>
  );

  return (
    // h-dvh + overflow-y-auto: the page itself never scrolls on desktop; only very small screens scroll.
    <main className="flex h-dvh overflow-y-auto bg-slate-100 p-3 dark:bg-slate-950 sm:p-4">
      <div className="relative m-auto grid w-full max-w-5xl overflow-hidden rounded-4xl bg-white p-3 shadow-2xl shadow-slate-300/50 dark:bg-slate-900 dark:shadow-black/40 lg:h-[min(740px,calc(100dvh-2rem))] lg:grid-cols-2 lg:p-4">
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
            "relative hidden flex-col justify-between overflow-hidden rounded-3xl p-8 text-white lg:flex",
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
            <div
              className={cn(
                "flex justify-center",
                isRegister ? "mb-1" : "mb-2",
              )}
            >
              <Logo size={isRegister ? 44 : 64} />
            </div>

            {view === "sent" && (
              <Notice
                icon={<MailCheck className="h-8 w-8" />}
                tone="bg-brand/10 text-brand"
                title="Check your email"
                text={
                  <>
                    If an account exists for{" "}
                    <span className="font-medium text-slate-700 dark:text-slate-200">
                      {sentTo}
                    </span>
                    , we have sent a link to reset your password. It may take a
                    minute to arrive.
                  </>
                }
              >
                <button
                  type="button"
                  onClick={() => setSentTo(null)}
                  className="mt-5 text-sm font-medium text-slate-500 hover:text-brand hover:underline"
                >
                  Use a different email
                </button>
                {backToLogin}
              </Notice>
            )}

            {view === "done" && (
              <Notice
                icon={<CheckCircle2 className="h-8 w-8" />}
                tone="bg-mint/15 text-mint"
                title="Password updated"
                text="Your password has been changed. Log in with your new password."
              >
                <Link href="/login" className={cn(buttonClass, "mt-5")}>
                  Go to login
                </Link>
              </Notice>
            )}

            {view === "invalid" && (
              <Notice
                icon={<Link2 className="h-8 w-8" />}
                tone="bg-red-50 text-red-500 dark:bg-red-500/10"
                title="Link not valid"
                text="This reset link is missing or incomplete. Request a new one and try again."
              >
                <Link
                  href="/forgot-password"
                  className={cn(buttonClass, "mt-5")}
                >
                  Request a new link
                </Link>
              </Notice>
            )}

            {view === "form" && (
              <>
                <h2
                  className={cn(
                    "text-center font-semibold tracking-tight text-slate-900 dark:text-white",
                    isRegister ? "text-xl" : "text-2xl",
                  )}
                >
                  {t.heading}
                </h2>
                <p className="mt-1 text-center text-sm text-slate-500">
                  {t.sub}
                </p>

                <form
                  onSubmit={handleSubmit(onSubmit)}
                  noValidate
                  className={cn(
                    isRegister ? "mt-3 space-y-2.5" : "mt-4 space-y-3",
                  )}
                >
                  {formError && (
                    <p
                      role="alert"
                      className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300"
                    >
                      {formError}
                      {isReset && (
                        <>
                          {" "}
                          <Link
                            href="/forgot-password"
                            className="font-semibold underline"
                          >
                            Request a new link
                          </Link>
                        </>
                      )}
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

                  {!isReset && (
                    <Field label="Email" error={errors.email?.message}>
                      <input
                        className={fieldClass}
                        type="email"
                        autoComplete="email"
                        placeholder="Enter your email"
                        autoFocus={isForgot}
                        aria-invalid={!!errors.email}
                        {...register("email")}
                      />
                    </Field>
                  )}

                  {askPassword && (
                    <Field
                      label={isReset ? "New password" : "Password"}
                      error={errors.password?.message}
                      hint={
                        isRegister || isReset
                          ? "8 to 15 characters, with a letter and a number."
                          : undefined
                      }
                    >
                      <div className="relative">
                        <input
                          className={cn(fieldClass, "pr-12")}
                          type={showPassword ? "text" : "password"}
                          autoComplete={
                            isRegister || isReset
                              ? "new-password"
                              : "current-password"
                          }
                          placeholder={
                            isRegister
                              ? "Create your password"
                              : isReset
                                ? "Create your new password"
                                : "Enter your password"
                          }
                          autoFocus={isReset}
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
                  )}

                  {mode === "login" && (
                    <div className="-mt-1 text-right">
                      <Link
                        href="/forgot-password"
                        className="text-sm font-medium text-brand hover:underline"
                      >
                        Forgot password?
                      </Link>
                    </div>
                  )}

                  {askConfirm && (
                    <>
                      <div className="flex gap-1.5" aria-hidden>
                        {[1, 2, 3, 4].map((i) => (
                          <span
                            key={i}
                            className={cn(
                              "h-1.5 flex-1 rounded-full transition-colors",
                              score >= i
                                ? [
                                    "bg-coral",
                                    "bg-sun",
                                    "bg-lime-400",
                                    "bg-mint",
                                  ][score - 1]
                                : "bg-slate-200 dark:bg-slate-700",
                            )}
                          />
                        ))}
                      </div>

                      <Field
                        label={
                          isReset ? "Confirm new password" : "Confirm password"
                        }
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
                    className={cn(buttonClass, isRegister && "mt-1")}
                  >
                    {isSubmitting && (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    )}
                    {t.button}
                  </button>
                </form>

                {isForgot || isReset ? (
                  backToLogin
                ) : (
                  <p
                    className={cn(
                      "text-center text-sm text-slate-500",
                      isRegister ? "mt-3" : "mt-4",
                    )}
                  >
                    {isRegister
                      ? "Already have an account? "
                      : "New to Taskora? "}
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
                )}
              </>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

// Result screens (email sent, password updated, bad link).
function Notice({
  icon,
  tone,
  title,
  text,
  children,
}: {
  icon: React.ReactNode;
  tone: string;
  title: string;
  text: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="text-center">
      <span
        className={cn(
          "mx-auto mt-2 flex h-16 w-16 items-center justify-center rounded-2xl",
          tone,
        )}
      >
        {icon}
      </span>
      <h2 className="mt-4 text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
        {title}
      </h2>
      <p className="mt-2 text-sm text-slate-500">{text}</p>
      {children}
    </div>
  );
}