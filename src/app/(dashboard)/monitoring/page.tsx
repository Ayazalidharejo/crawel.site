"use client";

import Link from "next/link";
import { CheckCircle2, RefreshCw, ShieldAlert, Trash2 } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { endpoints } from "@/lib/api";

function formatUptime(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m ${seconds % 60}s`;
}

function formatTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export default function MonitoringPage() {
  const queryClient = useQueryClient();

  const monitorQuery = useQuery({
    queryKey: ["monitoring-dashboard"],
    queryFn: endpoints.monitoringDashboard,
    refetchInterval: 5000,
  });

  const data = monitorQuery.data;

  async function handleResolve(id: string) {
    try {
      await endpoints.resolveIncident(id);
      await queryClient.invalidateQueries({ queryKey: ["monitoring-dashboard"] });
      toast.success(`Incident ${id} marked as resolved.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not resolve incident.");
    }
  }

  async function handleClearResolved() {
    try {
      const res = await endpoints.clearResolvedIncidents();
      await queryClient.invalidateQueries({ queryKey: ["monitoring-dashboard"] });
      toast.success(`Cleared ${res.removed} resolved incident(s).`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not clear incidents.");
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#145bff]">
            OBSERVABILITY / SYSTEM HEALTH &amp; INCIDENTS
          </div>
          <h1 className="mt-1 text-[28px] font-bold tracking-tight text-slate-900">
            System Monitor
          </h1>
          <p className="mt-1 text-[13.5px] text-slate-500">
            Persistent log of every API error, slow request, failed crawl job, and user issue —
            even if no developer was watching when it happened.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void handleClearResolved()}
            className="button-secondary"
          >
            <Trash2 className="h-4 w-4" />
            Clear Resolved
          </button>
          <button
            type="button"
            onClick={() => void monitorQuery.refetch()}
            className="button-primary"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>
      </div>

      {/* 4 Health KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-5">
          <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-400">
            SERVER UPTIME
          </div>
          <div className="mt-2 text-[26px] font-bold tracking-tight text-slate-900">
            {data ? formatUptime(data.uptime_seconds) : "—"}
          </div>
          <div className="mt-1 text-[12px] font-medium text-emerald-600">
            {data?.total_requests ?? 0} total API requests
          </div>
        </div>

        <div className="card p-5">
          <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-400">
            AVG API LATENCY
          </div>
          <div className="mt-2 text-[26px] font-bold tracking-tight text-slate-900">
            {data ? `${data.avg_latency_ms} ms` : "—"}
          </div>
          <div className="mt-1 text-[12px] font-medium text-[#145bff]">
            Last 100 requests
          </div>
        </div>

        <div className="card p-5">
          <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-400">
            SLOW REQUESTS (&gt;1.5s)
          </div>
          <div className="mt-2 text-[26px] font-bold tracking-tight text-slate-900">
            {data?.slow_requests ?? 0}
          </div>
          <div className="mt-1 text-[12px] font-medium text-amber-600">
            Performance warnings
          </div>
        </div>

        <div className="card p-5">
          <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-400">
            UNRESOLVED INCIDENTS
          </div>
          <div className="mt-2 text-[26px] font-bold tracking-tight text-slate-900">
            {data?.unresolved_incidents ?? 0}
          </div>
          <div className="mt-1 text-[12px] font-medium text-red-600">
            Saved permanently to disk
          </div>
        </div>
      </section>

      {/* Crawl & Job Failures Table */}
      <section className="card overflow-hidden">
        <div className="px-5 py-5">
          <h2 className="text-[16px] font-bold text-slate-900">
            Crawl &amp; Analysis Failures (Why pages failed)
          </h2>
          <p className="mt-0.5 text-[12.5px] text-slate-500">
            Exact failure reasons for jobs that failed or had failed pages (timeouts, 403 blocks,
            unreachable URLs).
          </p>
        </div>

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Job / Site</th>
                <th>Status</th>
                <th>Pages (OK / Failed)</th>
                <th>Exact Reason</th>
                <th>When</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {!data?.job_issues?.length ? (
                <tr>
                  <td colSpan={6} className="text-center text-slate-500">
                    No failed jobs or page errors recorded.
                  </td>
                </tr>
              ) : (
                data.job_issues.map((issue) => (
                  <tr key={issue.job_id}>
                    <td className="font-semibold text-slate-900">
                      <div>{issue.domain}</div>
                      <div className="text-[11px] font-normal text-slate-400">
                        Job #{issue.job_id} · {issue.job_type}
                      </div>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          issue.status === "failed" ? "badge-red" : "badge-amber"
                        }`}
                      >
                        {issue.status}
                      </span>
                    </td>
                    <td className="text-[12.5px]">
                      {issue.pages_processed} OK /{" "}
                      <span className="font-semibold text-red-600">
                        {issue.pages_failed} Failed
                      </span>
                    </td>
                    <td className="max-w-md text-[12.5px] text-slate-600">
                      {issue.error_message}
                    </td>
                    <td className="text-[12px] text-slate-500">{formatTime(issue.created_at)}</td>
                    <td>
                      <Link
                        href={`/websites/${issue.website_id}/crawl`}
                        className="text-xs font-semibold text-[#145bff] hover:underline"
                      >
                        Retry →
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Persistent System Incident Log */}
      <section className="card overflow-hidden">
        <div className="px-5 py-5">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-[#145bff]" />
            <h2 className="text-[16px] font-bold text-slate-900">
              Persistent System Incident Log (Saved on Disk)
            </h2>
          </div>
          <p className="mt-0.5 text-[12.5px] text-slate-500">
            Every HTTP 500, unhandled crash, slow API request, and frontend error is recorded here
            so developers can review what happened later.
          </p>
        </div>

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID &amp; Time</th>
                <th>Severity</th>
                <th>Source</th>
                <th>Issue &amp; Reason</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {!data?.incidents?.length ? (
                <tr>
                  <td colSpan={5} className="text-center text-slate-500">
                    All systems healthy — no incidents recorded yet.
                  </td>
                </tr>
              ) : (
                data.incidents.map((inc) => (
                  <tr key={inc.id} className={inc.resolved ? "opacity-60" : ""}>
                    <td className="text-[12px]">
                      <div className="font-semibold text-slate-900">{inc.id}</div>
                      <div className="text-slate-400">{formatTime(inc.timestamp)}</div>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          inc.severity === "critical"
                            ? "badge-red"
                            : inc.severity === "warning"
                            ? "badge-amber"
                            : "badge-blue"
                        }`}
                      >
                        {inc.severity}
                      </span>
                    </td>
                    <td className="text-[12.5px] font-medium text-slate-700">{inc.source}</td>
                    <td className="max-w-lg text-[12.5px]">
                      <div className="font-semibold text-slate-900">{inc.title}</div>
                      <div className="mt-0.5 text-slate-500">{inc.reason}</div>
                    </td>
                    <td>
                      {inc.resolved ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Resolved
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleResolve(inc.id)}
                          className="button-secondary min-h-0 px-2.5 py-1 text-xs"
                        >
                          Mark Resolved
                        </button>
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
