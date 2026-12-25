"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowRight, LoaderCircle, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { clearCsrfToken, endpoints } from "@/lib/api";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState("");
  const schema = z.object({
    email: z.string().trim().email("Enter a valid email address."),
    password: z
      .string()
      .min(mode === "register" ? 12 : 1, mode === "register" ? "Use at least 12 characters." : "Enter your password.")
      .max(128, "Password must be 128 characters or fewer."),
  });
  type FormValues = z.infer<typeof schema>;
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function onSubmit(values: FormValues) {
    setServerError("");
    try {
      if (mode === "register") {
        await endpoints.register(values.email, values.password);
        toast.success("Account created. Sign in to continue.");
        router.replace("/login?registered=1");
        return;
      }

      clearCsrfToken();
      const result = await endpoints.login(values.email, values.password);
      queryClient.setQueryData(["auth", "me"], result.user);
      toast.success("Welcome back.");
      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      setServerError(error instanceof Error ? error.message : "The request could not be completed.");
    }
  }

  const isRegister = mode === "register";
  return (
    <main className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden overflow-hidden bg-[#10264b] px-14 py-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -left-24 top-28 h-80 w-80 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="absolute -bottom-28 right-[-50px] h-96 w-96 rounded-full bg-indigo-400/20 blur-3xl" />
        <Link className="relative z-10 flex items-center gap-3" href="/">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500">
            <Sparkles className="h-5 w-5" />
          </span>
          <span className="text-lg font-bold tracking-tight">get idea.</span>
        </Link>
        <div className="relative z-10 max-w-xl pb-16">
          <div className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-blue-300">
            Website intelligence
          </div>
          <h1 className="text-4xl font-bold leading-[1.15] tracking-tight">
            Turn your website data into a clearer next move.
          </h1>
          <p className="mt-5 max-w-lg text-sm leading-7 text-blue-100/75">
            Review stored crawl results, technical structure, SEO checks, and
            competitor snapshots in one workspace.
          </p>
        </div>
        <div className="relative z-10 text-xs text-blue-200/60">
          Get Idea reports are audits, not search ranking predictions.
        </div>
      </section>

      <section className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-[410px]">
          <Link className="mb-12 flex items-center justify-center gap-2 lg:hidden" href="/">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
              <Sparkles className="h-5 w-5" />
            </span>
            <span className="text-lg font-bold tracking-tight">get idea.</span>
          </Link>
          <div className="mb-8">
            <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-blue-600">
              {isRegister ? "Create your workspace" : "Welcome back"}
            </div>
            <h2 className="mt-2 text-[28px] font-bold tracking-tight text-slate-900">
              {isRegister ? "Create an account" : "Sign in to Get Idea"}
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              {isRegister
                ? "Set up an account to start organizing website analysis."
                : "Use your account email and password to continue."}
            </p>
          </div>

          <form className="space-y-5" onSubmit={handleSubmit(onSubmit)} noValidate>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-700">Email address</span>
              <input autoComplete="email" className="input" placeholder="you@company.com" type="email" {...register("email")} />
              {errors.email && <span className="mt-1 block text-xs text-rose-600">{errors.email.message}</span>}
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-700">Password</span>
              <input
                autoComplete={isRegister ? "new-password" : "current-password"}
                className="input"
                placeholder={isRegister ? "At least 12 characters" : "Your password"}
                type="password"
                {...register("password")}
              />
              {errors.password && <span className="mt-1 block text-xs text-rose-600">{errors.password.message}</span>}
              {isRegister && <span className="mt-1 block text-[11px] text-slate-400">The API requires 12–128 characters.</span>}
            </label>
            {serverError && (
              <div role="alert" className="rounded-lg border border-rose-100 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {serverError}
              </div>
            )}
            <button className="button-primary w-full" disabled={isSubmitting} type="submit">
              {isSubmitting && <LoaderCircle className="h-4 w-4 animate-spin" />}
              {isRegister ? "Create account" : "Sign in"}
              {!isSubmitting && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-slate-500">
            {isRegister ? "Already have an account?" : "New to Get Idea?"}{" "}
            <Link
              className="font-semibold text-blue-600 hover:text-blue-700"
              href={isRegister ? "/login" : "/register"}
            >
              {isRegister ? "Sign in" : "Create account"}
            </Link>
          </p>
          <p className="mt-10 text-center text-[11px] leading-5 text-slate-400">
            Your session is managed with secure server cookies. This app does not
            store authentication tokens in browser storage.
          </p>
        </div>
      </section>
    </main>
  );
}
