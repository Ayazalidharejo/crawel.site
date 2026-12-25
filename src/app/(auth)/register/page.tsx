"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AuthSplitShell } from "@/components/auth-split-shell";
import { clearCsrfToken, endpoints } from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [fullName, setFullName] = useState("");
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
      await endpoints.register(email.trim(), password);
      const res = await endpoints.login(email.trim(), password);
      if (res?.user) {
        queryClient.setQueryData(["auth", "me"], res.user);
      } else {
        await queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
      }
      toast.success("Account created. Welcome to Get Idea!");
      router.replace("/dashboard");
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Could not create account.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthSplitShell>
      <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#145bff]">
        GET STARTED
      </div>
      <h1 className="mt-2 text-[28px] font-bold tracking-tight text-slate-900">
        Create your account
      </h1>
      <p className="mt-1.5 text-[13.5px] text-slate-500">
        Start organizing website snapshots and audit reports.
      </p>

      {errorMsg && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-[12.5px] text-red-700">
          {errorMsg}
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="register-name"
            className="mb-1.5 block text-[12.5px] font-semibold text-slate-800"
          >
            Full name
          </label>
          <input
            id="register-name"
            type="text"
            className="input"
            placeholder="Alex Morgan"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </div>

        <div>
          <label
            htmlFor="register-email"
            className="mb-1.5 block text-[12.5px] font-semibold text-slate-800"
          >
            Email address
          </label>
          <input
            id="register-email"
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
            htmlFor="register-password"
            className="mb-1.5 block text-[12.5px] font-semibold text-slate-800"
          >
            Password
          </label>
          <div className="relative">
            <input
              id="register-password"
              type={showPassword ? "text" : "password"}
              className="input pr-10"
              placeholder="Create a password"
              minLength={8}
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
          <p className="mt-1.5 text-[11.5px] text-slate-400">Use at least 8 characters.</p>
        </div>

        <button type="submit" disabled={submitting} className="button-primary mt-2 w-full">
          {submitting ? "Creating account…" : "Create account"}
        </button>
      </form>

      <p className="mt-5 text-[12.5px] text-slate-500">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-[#145bff] hover:underline">
          Sign in
        </Link>
      </p>
    </AuthSplitShell>
  );
}
