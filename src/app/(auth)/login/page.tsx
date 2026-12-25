"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AuthSplitShell } from "@/components/auth-split-shell";
import { clearCsrfToken, endpoints } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      clearCsrfToken();
      const res = await endpoints.login(email.trim(), password);
      if (res?.user) {
        queryClient.setQueryData(["auth", "me"], res.user);
      } else {
        await queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
      }
      toast.success("Signed in successfully.");
      router.replace("/dashboard");
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Could not sign in.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthSplitShell>
      <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#145bff]">
        WELCOME BACK
      </div>
      <h1 className="mt-2 text-[28px] font-bold tracking-tight text-slate-900">
        Sign in to Get Idea
      </h1>
      <p className="mt-1.5 text-[13.5px] text-slate-500">
        Open your workspace and pick up where you left off.
      </p>

      {errorMsg && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-[12.5px] text-red-700">
          {errorMsg}
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="login-email"
            className="mb-1.5 block text-[12.5px] font-semibold text-slate-800"
          >
            Email address
          </label>
          <input
            id="login-email"
            type="email"
            className="input"
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="mb-1.5 block text-[12.5px] font-semibold text-slate-800"
          >
            Password
          </label>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              className="input pr-10"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <button type="submit" disabled={submitting} className="button-primary mt-2 w-full">
          {submitting ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <p className="mt-5 text-[12.5px] text-slate-500">
        New to Get Idea?{" "}
        <Link href="/register" className="font-semibold text-[#145bff] hover:underline">
          Create an account
        </Link>
      </p>
    </AuthSplitShell>
  );
}
