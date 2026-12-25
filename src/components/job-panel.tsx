"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Activity, Ban, LoaderCircle, Play } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { endpoints } from "@/lib/api";
import type { Job } from "@/lib/types";
import { isActiveJob } from "@/lib/utils";
import { DataTable, ErrorState, StatusBadge } from "@/components/ui";

const jobLabels: Record<Job["job_type"], string> = {
  analysis: "Analyze saved data",
  crawl: "Crawl website",
  full: "Crawl + analyze",
};

export function JobPanel({ websiteId }: { websiteId: number }) {
  const [jobType, setJobType] = useState<Job["job_type"]>("analysis");
  const queryClient = useQueryClient();
  const jobsQuery = useQuery({
    queryKey: ["jobs", websiteId],
    queryFn: () => endpoints.jobs(websiteId, 1, 10),
    refetchInterval: (query) =>
      query.state.data?.items.some((job) => isActiveJob(job.status)) ? 2000 : false,
  });

  const create = useMutation({
    mutationFn: () => endpoints.createJob(websiteId, jobType),
    onSuccess: async (job) => {
      toast.success(job.status === "queued" ? "Job queued." : "Job started.");
      await queryClient.invalidateQueries({ queryKey: ["jobs", websiteId] });
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not start the job."),
  });

  const cancel = useMutation({
    mutationFn: (jobId: number) => endpoints.cancelJob(websiteId, jobId),
    onSuccess: async () => {
      toast.success("Cancellation requested.");
      await queryClient.invalidateQueries({ queryKey: ["jobs", websiteId] });
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not cancel this job."),
  });

  const jobs = jobsQuery.data?.items ?? [];
  const hasActiveJob = jobs.some((job) => isActiveJob(job.status));

  return (
    <section className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-5 py-4">
        <div>
          <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
            <Activity className="h-4 w-4 text-blue-600" />
            Analysis jobs
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Saved-data analysis does not start a crawl. Crawling only starts when selected.
          </p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <select
            aria-label="Job type"
            className="input min-w-48"
            onChange={(event) => setJobType(event.target.value as Job["job_type"])}
            value={jobType}
          >
            <option value="analysis">Analyze saved data</option>
            <option value="crawl">Crawl website</option>
            <option value="full">Crawl + analyze</option>
          </select>
          <button
            className="button-primary"
            disabled={create.isPending || hasActiveJob}
            onClick={() => create.mutate()}
            type="button"
          >
            {create.isPending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            Start
          </button>
        </div>
      </div>
      {jobsQuery.isError ? (
        <div className="p-5">
          <ErrorState message={jobsQuery.error.message} retry={() => void jobsQuery.refetch()} />
        </div>
      ) : jobs.length === 0 && !jobsQuery.isLoading ? (
        <p className="px-5 py-8 text-center text-sm text-slate-500">No jobs have been started for this website.</p>
      ) : (
        <DataTable
          emptyMessage="No jobs yet."
          rows={jobs}
          columns={[
            { key: "job_type", label: "Job", render: (row) => jobLabels[String(row.job_type) as Job["job_type"]] ?? "Job" },
            { key: "status", label: "Status", render: (row) => <StatusBadge value={String(row.status ?? "unknown")} /> },
            { key: "progress", label: "Progress", render: (row) => <ProgressCell value={Number(row.progress ?? 0)} message={String(row.progress_message ?? "")} /> },
            { key: "pages_processed", label: "Pages", render: (row) => `${Number(row.pages_processed ?? 0)} / ${Number(row.pages_discovered ?? 0)}` },
            {
              key: "actions",
              label: "",
              render: (row) => {
                const jobId = Number(row.id);
                const canCancel =
                  row.status === "queued" ||
                  (row.status === "running" &&
                    (row.job_type === "crawl" || row.job_type === "full") &&
                    row.progress_message === "Crawling website pages");
                return canCancel ? (
                  <button
                    className="button-quiet text-rose-600"
                    disabled={cancel.isPending}
                    onClick={() => cancel.mutate(jobId)}
                    type="button"
                  >
                    <Ban className="h-4 w-4" /> Cancel
                  </button>
                ) : null;
              },
            },
          ]}
        />
      )}
      {jobsQuery.isLoading && (
        <div className="flex items-center gap-2 px-5 py-5 text-xs text-slate-400">
          <LoaderCircle className="h-4 w-4 animate-spin" /> Loading jobs…
        </div>
      )}
    </section>
  );
}

function ProgressCell({ value, message }: { value: number; message: string }) {
  const progress = Math.max(0, Math.min(100, value));
  return (
    <div className="min-w-28">
      <div className="mb-1 flex justify-between text-[10px] text-slate-500">
        <span className="max-w-28 truncate">{message || "Progress"}</span>
        <span>{progress}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}
