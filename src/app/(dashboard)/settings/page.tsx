"use client";

import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, CircleHelp, LockKeyhole, UserRound } from "lucide-react";
import { endpoints } from "@/lib/api";
import { ErrorState, LoadingState, PageHeader, StatusBadge } from "@/components/ui";

export default function SettingsPage() {
  const userQuery = useQuery({ queryKey: ["auth", "me"], queryFn: endpoints.me, retry: false });
  if (userQuery.isLoading) return <LoadingState label="Loading account settings…" />;
  if (userQuery.isError) return <ErrorState message={userQuery.error.message} retry={() => void userQuery.refetch()} />;
  if (!userQuery.data) return <ErrorState message="The account response did not contain data." retry={() => void userQuery.refetch()} />;

  const user = userQuery.data;
  return (
    <>
      <PageHeader
        eyebrow="Account"
        title="Settings"
        description="Account and security details currently exposed by the backend API."
      />
      <section className="card mb-5 max-w-3xl p-5">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-800"><UserRound className="h-4 w-4 text-blue-600" /> Account profile</div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg bg-slate-50 p-4">
            <div className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Email address</div>
            <div className="mt-1 break-all text-sm font-semibold text-slate-700">{user.email}</div>
          </div>
          <div className="rounded-lg bg-slate-50 p-4">
            <div className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Account status</div>
            <div className="mt-2"><StatusBadge value={user.is_active ? "active" : "inactive"} /></div>
          </div>
        </div>
      </section>
      <section className="card max-w-3xl p-5">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-800"><LockKeyhole className="h-4 w-4 text-emerald-600" /> Session security</div>
        <div className="mt-4 flex items-start gap-3 rounded-lg border border-emerald-100 bg-emerald-50/60 p-4">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <p className="text-xs leading-5 text-emerald-900">Authentication uses the backend-managed session cookie. The frontend does not persist session tokens in local or session storage.</p>
        </div>
        <div className="mt-4 flex items-start gap-3 rounded-lg border border-slate-100 bg-slate-50 p-4">
          <CircleHelp className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
          <p className="text-xs leading-5 text-slate-600">Password changes, profile edits, billing, and notification preferences are not available in the current backend API, so they are not simulated here.</p>
        </div>
      </section>
    </>
  );
}
