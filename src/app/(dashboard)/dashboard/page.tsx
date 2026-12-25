"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, Plus } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { endpoints } from "@/lib/api";
import type { Job, Website } from "@/lib/types";

function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function OverviewPage() {
  const websitesQuery = useQuery({
    queryKey: ["websites"],
    queryFn: () => endpoints.websites("limit=50"),
  });

  const websites: Website[] = websitesQuery.data?.items ?? [];
  const primarySite =
    websites.find((w) => w.status === "analyzed") ??
    websites.find((w) => w.status === "crawled") ??
    websites[0] ??
    null;

  const jobsQuery = useQuery({
    queryKey: ["all-jobs", websites.map((w) => w.id).join(",")],
    enabled: websites.length > 0,
    queryFn: async () => {
      const results = await Promise.all(
        websites.slice(0, 10).map(async (w) => {
          try {
            const res = await endpoints.jobs(w.id, 1, 10);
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

  const seoQuery = useQuery({
    queryKey: ["seo-overview", primarySite?.id],
    enabled: Boolean(primarySite && primarySite.status === "analyzed"),
    queryFn: () => endpoints.seo(primarySite!.id),
    retry: false,
  });

  const historyQuery = useQuery({
    queryKey: ["analysis-history-overview", primarySite?.id],
    enabled: Boolean(primarySite),
    queryFn: () => endpoints.analysisHistory(primarySite!.id, 1, 10),
    retry: false,
  });

  const allJobs: (Job & { domain: string })[] = jobsQuery.data ?? [];
  const activeJobsCount = allJobs.filter(
    (j) => j.status === "running" || j.status === "queued"
  ).length;
  const analyzedCount = websites.filter((w) => w.status === "analyzed").length;
  const latestAnalysis = historyQuery.data?.analyses?.[0] ?? null;
  const seoScore = seoQuery.data?.seo_health_score ?? null;
  const pagesCount =
    (seoQuery.data?.summary as Record<string, unknown> | undefined)?.total_pages ??
    allJobs.find((j) => j.website_id === primarySite?.id && j.job_type === "crawl" && j.status === "completed")
      ?.pages_processed ??
    null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#145bff]">
            WORKSPACE / WEBSITE INTELLIGENCE
          </div>
          <h1 className="mt-1 text-[28px] font-bold tracking-tight text-slate-900">
            Intelligence overview
          </h1>
          <p className="mt-1 text-[13.5px] text-slate-500">
            Audit what your websites publish, using saved crawls.
          </p>
        </div>

        <Link href="/websites/new" className="button-primary">
          <Plus className="h-4 w-4" />
          Add website
        </Link>
      </div>

      {/* Dark Navy Hero Card */}
      <section className="navy-card relative overflow-hidden px-7 py-7">
        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <div className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-blue-300/80">
              01 / LATEST ANALYSIS
            </div>
            {primarySite ? (
              <>
                <h2 className="mt-2 text-[32px] font-bold tracking-tight text-white">
                  {primarySite.domain}
                </h2>
                <p className="mt-1.5 text-[13px] text-slate-300">
                  {latestAnalysis
                    ? `Report #${latestAnalysis.analysis_id} (v${latestAnalysis.version}) · ${formatShortDate(latestAnalysis.created_at)}`
                    : `Status: ${primarySite.status} · Added ${formatShortDate(primarySite.created_at)}`}
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  {latestAnalysis ? (
                    <Link
                      href={`/reports/${primarySite.id}/seo`}
                      className="button-primary px-4 py-2 text-[13px]"
                    >
                      Open latest report
                      <ArrowUpRight className="h-4 w-4" />
                    </Link>
                  ) : (
                    <Link
                      href={`/websites/${primarySite.id}/crawl`}
                      className="button-primary px-4 py-2 text-[13px]"
                    >
                      Start first crawl
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  )}
                </div>
              </>
            ) : (
              <>
                <h2 className="mt-2 text-[28px] font-bold tracking-tight text-white">
                  {websitesQuery.isLoading ? "Loading workspace…" : "No websites tracked yet"}
                </h2>
                <p className="mt-1.5 text-[13px] text-slate-300">
                  Add your first website to crawl its public pages and run an intelligence audit.
                </p>
                <div className="mt-5">
                  <Link href="/websites/new" className="button-primary px-4 py-2 text-[13px]">
                    <Plus className="h-4 w-4" />
                    Add your first website
                  </Link>
                </div>
              </>
            )}
          </div>

          <div className="hidden md:block">
            <svg width="320" height="136" viewBox="0 0 320 136" fill="none" aria-hidden="true">
              <defs>
                <radialGradient id="nodeGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#2563eb" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
                </radialGradient>
              </defs>
              <circle cx="170" cy="68" r="56" fill="url(#nodeGlow)" />
              <circle cx="170" cy="68" r="34" stroke="#3b82f6" strokeOpacity="0.22" strokeDasharray="3 4" />
              <g stroke="#60a5fa" strokeOpacity="0.38" strokeWidth="1.2">
                <line x1="28" y1="74" x2="62" y2="38" />
                <line x1="62" y1="38" x2="118" y2="30" />
                <line x1="118" y1="30" x2="170" y2="68" />
                <line x1="28" y1="74" x2="72" y2="100" />
                <line x1="72" y1="100" x2="120" y2="106" />
                <line x1="120" y1="106" x2="170" y2="68" />
                <line x1="170" y1="68" x2="212" y2="26" />
                <line x1="212" y1="26" x2="294" y2="28" />
                <line x1="170" y1="68" x2="268" y2="62" />
                <line x1="268" y1="62" x2="294" y2="28" />
                <line x1="170" y1="68" x2="226" y2="102" />
                <line x1="226" y1="102" x2="274" y2="118" />
                <line x1="268" y1="62" x2="274" y2="118" />
              </g>
              <circle cx="28" cy="74" r="3.5" fill="#93c5fd" />
              <circle cx="62" cy="38" r="3.5" fill="#93c5fd" />
              <circle cx="118" cy="30" r="6" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="1.5" />
              <circle cx="72" cy="100" r="3.5" fill="#93c5fd" />
              <circle cx="120" cy="106" r="6" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="1.5" />
              <circle cx="212" cy="26" r="6" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="1.5" />
              <circle cx="294" cy="28" r="3.5" fill="#93c5fd" />
              <circle cx="268" cy="62" r="6" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="1.5" />
              <circle cx="226" cy="102" r="5.5" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="1.5" />
              <circle cx="274" cy="118" r="3.5" fill="#93c5fd" />
              <circle cx="170" cy="68" r="16" fill="#2563eb" stroke="#93c5fd" strokeWidth="2" />
              <path d="M170 62V74M164 68H176" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </div>
        </div>
      </section>

      {/* 4 KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-5">
          <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-400">
            TRACKED WEBSITES
          </div>
          <div className="mt-2 text-[28px] font-bold tracking-tight text-slate-900">
            {String(websites.length).padStart(2, "0")}
          </div>
          <Link href="/websites" className="mt-1.5 inline-block text-[12px] font-medium text-[#145bff] hover:underline">
            {analyzedCount} with reports
          </Link>
        </div>

        <div className="card p-5">
          <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-400">
            CAPTURED PAGES
          </div>
          <div className="mt-2 text-[28px] font-bold tracking-tight text-slate-900">
            {pagesCount !== null ? String(pagesCount) : "—"}
          </div>
          <Link href="/saved-data" className="mt-1.5 inline-block text-[12px] font-medium text-[#145bff] hover:underline">
            Latest saved crawl
          </Link>
        </div>

        <div className="card p-5">
          <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-400">
            SEO CHECK SCORE
          </div>
          <div className="mt-2 text-[28px] font-bold tracking-tight text-slate-900">
            {seoScore !== null ? Math.round(seoScore) : "—"}
          </div>
          <Link
            href={primarySite ? `/reports/${primarySite.id}/seo` : "/reports"}
            className="mt-1.5 inline-block text-[12px] font-medium text-[#145bff] hover:underline"
          >
            {primarySite ? primarySite.domain : "View reports"}
          </Link>
        </div>

        <div className="card p-5">
          <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-400">
            ACTIVE JOBS
          </div>
          <div className="mt-2 text-[28px] font-bold tracking-tight text-slate-900">
            {String(activeJobsCount).padStart(2, "0")}
          </div>
          <Link href="/jobs" className="mt-1.5 inline-block text-[12px] font-medium text-[#145bff] hover:underline">
            {activeJobsCount > 0 ? "Jobs in progress" : "No active jobs"}
          </Link>
        </div>
      </section>

      {/* Bottom 2-Column Section */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="card flex flex-col justify-between p-6 lg:col-span-2">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-[16px] font-bold text-slate-900">Analysis history</h2>
              <p className="mt-0.5 text-[12px] text-slate-500">
                {primarySite
                  ? `${primarySite.domain} · ${historyQuery.data?.total ?? 0} saved reports`
                  : "Add and analyze a website to track reports over time"}
              </p>
            </div>
            {seoScore !== null && (
              <span className="badge badge-blue">Score · {Math.round(seoScore)}</span>
            )}
          </div>

          <div className="mt-6">
            {historyQuery.data?.analyses?.length ? (
              <div className="divide-y divide-slate-100">
                {historyQuery.data.analyses.slice(0, 5).map((item) => (
                  <div key={item.analysis_id} className="flex items-center justify-between py-3">
                    <div>
                      <div className="text-[13.5px] font-semibold text-slate-900">
                        Report #{item.analysis_id} · v{item.version}
                      </div>
                      <div className="mt-0.5 text-[12px] text-slate-500">
                        {formatShortDate(item.created_at)}
                        {item.summary ? ` · ${item.summary.slice(0, 80)}` : ""}
                      </div>
                    </div>
                    <Link
                      href={`/reports/${primarySite!.id}/seo`}
                      className="text-[12.5px] font-medium text-[#145bff] hover:underline"
                    >
                      Open →
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center text-[13px] text-slate-500">
                No analysis reports yet. Crawl a website and run an analysis from Saved data.
              </div>
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="card flex flex-col justify-between p-6">
          <div>
            <h2 className="text-[16px] font-bold text-slate-900">Recent activity</h2>

            <div className="mt-4 divide-y divide-slate-100">
              {allJobs.length === 0 ? (
                <p className="py-4 text-[13px] text-slate-500">
                  No crawl or analysis jobs yet.
                </p>
              ) : (
                allJobs.slice(0, 4).map((job) => (
                  <div key={job.id} className="flex items-center justify-between py-3.5 first:pt-1">
                    <div>
                      <div className="text-[13.5px] font-semibold text-slate-900">{job.domain}</div>
                      <div className="mt-0.5 text-[12px] text-slate-500">
                        {job.job_type.charAt(0).toUpperCase() + job.job_type.slice(1)} ·{" "}
                        {job.pages_discovered > 0
                          ? `${job.pages_discovered} pages`
                          : `Job #${job.id}`}
                      </div>
                    </div>
                    {job.status === "completed" && <span className="badge badge-green">Complete</span>}
                    {(job.status === "running" || job.status === "queued") && (
                      <span className="badge badge-blue">Running</span>
                    )}
                    {(job.status === "failed" || job.status === "cancelled") && (
                      <span className="badge badge-amber">{job.status}</span>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-4">
            <Link href="/jobs" className="button-secondary text-[12.5px]">
              View background jobs
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
