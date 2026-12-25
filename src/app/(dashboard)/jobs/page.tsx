"use client";

import Link from "next/link";
import { ArrowRight, RefreshCw, Sparkles } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { endpoints } from "@/lib/api";
import type { Job } from "@/lib/types";

function formatStarted(iso: string | null): string {
  if (!iso) return "Queued";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return `Started ${d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })}`;
}

export default function JobsPage() {
  const queryClient = useQueryClient();

  const websitesQuery = useQuery({
    queryKey: ["websites"],
    queryFn: () => endpoints.websites("limit=50"),
  });

  const websites = websitesQuery.data?.items ?? [];

  const jobsQuery = useQuery({
    queryKey: ["all-jobs", websites.map((w) => w.id).join(",")],
    enabled: websites.length > 0,
    refetchInterval: (query) => {
      const list = (query.state.data ?? []) as (Job & { domain: string })[];
      const hasActive = list.some((j) => j.status === "running" || j.status === "queued");
      return hasActive ? 4000 : false;
    },
    queryFn: async () => {
      const results = await Promise.all(
        websites.map(async (w) => {
          try {
            const res = await endpoints.jobs(w.id, 1, 20);
            return res.items.map((j) => ({ ...j, domain: w.domain }));
          } catch {
            return [];
          }
        })
      );
      return results
        .flat()
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    },
  });

  const allJobs = jobsQuery.data ?? [];
  const activeJobs = allJobs.filter((j) => j.status === "running" || j.status === "queued");
  const historyJobs = allJobs.filter((j) => j.status !== "running" && j.status !== "queued");

  async function handleCancel(websiteId: number, jobId: number) {
    try {
      await endpoints.cancelJob(websiteId, jobId);
      toast.success(`Cancellation requested for job #${jobId}.`);
      await queryClient.invalidateQueries({ queryKey: ["all-jobs"] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not cancel job.");
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#145bff]">
            WORKSPACE / EXECUTION
          </div>
          <h1 className="mt-1 text-[28px] font-bold tracking-tight text-slate-900">
            Background jobs
          </h1>
          <p className="mt-1 text-[13.5px] text-slate-500">
            Monitor crawl and analysis jobs separately.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void jobsQuery.refetch()}
            className="button-secondary"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
          <Link href="/auto-discovery" className="button-primary">
            <Sparkles className="h-4 w-4" />
            Auto Discovery 24/7
          </Link>
        </div>
      </div>

      {/* Active Jobs */}
      {activeJobs.map((job) => {
        const filledSegments = Math.max(2, Math.min(12, Math.round((job.progress / 100) * 12)));
        return (
          <section key={job.id} className="card p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-[16px] font-bold text-slate-900">
                  {job.job_type.charAt(0).toUpperCase() + job.job_type.slice(1)} · {job.domain}
                </h2>
                <p className="mt-0.5 text-[12px] text-slate-500">
                  J-{job.id} · {formatStarted(job.started_at)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#145bff]">
                  {Math.round(job.progress)}%
                </span>
                <span className="badge badge-blue">
                  {job.status === "queued" ? "Queued" : "Running"}
                </span>
                <button
                  type="button"
                  onClick={() => void handleCancel(job.website_id, job.id)}
                  className="button-secondary min-h-0 px-2.5 py-1 text-xs"
                >
                  Cancel
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-12 gap-1.5">
              {Array.from({ length: 12 }).map((_, idx) => (
                <div
                  key={idx}
                  className={`h-1.5 rounded-full ${
                    idx < filledSegments ? "bg-[#145bff]" : "bg-blue-100"
                  }`}
                />
              ))}
            </div>

            <p className="mt-3 text-[12px] text-slate-500">
              {job.pages_discovered} pages discovered · {job.pages_processed} processed
              {job.progress_message ? ` · ${job.progress_message}` : ""}
            </p>
          </section>
        );
      })}

      {/* Job History Table */}
      <section className="card overflow-hidden">
        <div className="px-5 py-5">
          <h2 className="text-[16px] font-bold text-slate-900">Job history</h2>
          <p className="mt-0.5 text-[12.5px] text-slate-500">
            Crawls produce snapshots; analyses produce reports.
          </p>
        </div>

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Job</th>
                <th>Type / Website</th>
                <th>Status</th>
                <th>Output</th>
              </tr>
            </thead>
            <tbody>
              {websitesQuery.isLoading || jobsQuery.isLoading ? (
                <tr>
                  <td colSpan={4} className="text-center text-slate-400">
                    Loading jobs…
                  </td>
                </tr>
              ) : historyJobs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-center text-slate-500">
                    No completed jobs yet.
                  </td>
                </tr>
              ) : (
                historyJobs.map((job) => (
                  <tr key={job.id}>
                    <td className="font-semibold text-slate-900">J-{job.id}</td>
                    <td>
                      {job.job_type.charAt(0).toUpperCase() + job.job_type.slice(1)} · {job.domain}
                    </td>
                    <td>
                      {job.status === "completed" && (
                        <span className="badge badge-green">Complete</span>
                      )}
                      {job.status === "failed" && <span className="badge badge-amber">Failed</span>}
                      {job.status === "cancelled" && (
                        <span className="badge badge-gray">Cancelled</span>
                      )}
                    </td>
                    <td>
                      {job.status === "completed" ? (
                        job.job_type === "crawl" ? (
                          <Link
                            href="/saved-data"
                            className="inline-flex items-center gap-1.5 font-medium text-slate-700 hover:text-[#145bff]"
                          >
                            Saved crawl ({job.pages_processed || job.pages_discovered} pages)
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        ) : (
                          <Link
                            href={`/reports/${job.website_id}/seo`}
                            className="inline-flex items-center gap-1.5 font-medium text-slate-700 hover:text-[#145bff]"
                          >
                            Open report
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        )
                      ) : (
                        <span className="text-slate-500">
                          {job.error_message || "Did not complete"}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
