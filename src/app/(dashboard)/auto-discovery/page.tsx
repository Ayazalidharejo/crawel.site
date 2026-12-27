"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Download, Loader2, Play, Power, RefreshCw, Search, SkipForward, Sparkles } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { endpoints } from "@/lib/api";
import { LiveSpiderVisualizer } from "@/components/live-spider-visualizer";
import type { Job } from "@/lib/types";

const CHART_COLORS = [
  "#145bff",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
  "#06b6d4",
  "#64748b",
];

function formatTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AutoDiscoveryPage() {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [monetizationFilter, setMonetizationFilter] = useState("ALL");
  const [keywordInput, setKeywordInput] = useState("");
  const [activeKeyword, setActiveKeyword] = useState("");
  const [aiLoadingId, setAiLoadingId] = useState<number | null>(null);
  const [aiResult, setAiResult] = useState<{
    website_id: number;
    domain: string;
    what_it_does: string;
    why_users_pay: string;
    how_to_beat_it: string;
    target_audience: string;
  } | null>(null);
  const [masterLoading, setMasterLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [backupBusy, setBackupBusy] = useState(false);
  const [weeklyAutoBackup, setWeeklyAutoBackup] = useState(false);
  const PAGE_SIZE = 20;

  async function handleDownloadBackup(isAuto = false) {
    setBackupBusy(true);
    try {
      const payload = await endpoints.autoDiscoveryBackupExport();
      const dateStr = new Date().toISOString().slice(0, 10);
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json;charset=utf-8;",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `get-idea-backup-${dateStr}.json`;
      a.click();
      URL.revokeObjectURL(url);
      if (typeof window !== "undefined") {
        window.localStorage.setItem("getidea_last_backup_at", String(Date.now()));
      }
      toast.success(
        isAuto
          ? "Weekly Auto-Backup automatically saved to your computer!"
          : `Full backup downloaded (${String(payload.total_sites ?? 0)} sites + caches)!`
      );
    } catch (err) {
      if (!isAuto) {
        toast.error(err instanceof Error ? err.message : "Could not export backup.");
      }
    } finally {
      setBackupBusy(false);
    }
  }

  async function handleRestoreBackupFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBackupBusy(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { websites?: unknown[]; caches?: Record<string, unknown> };
      if (!Array.isArray(parsed.websites)) {
        throw new Error("Invalid backup file format.");
      }
      const res = await endpoints.autoDiscoveryBackupImport({
        websites: parsed.websites,
        caches: parsed.caches ?? {},
      });
      toast.success(res.message);
      await queryClient.invalidateQueries({ queryKey: ["auto-discovery-insights"] });
      await queryClient.invalidateQueries({ queryKey: ["websites"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not restore backup.");
    } finally {
      setBackupBusy(false);
      e.target.value = "";
    }
  }

  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = window.localStorage.getItem("getidea_weekly_auto_backup") === "true";
    setWeeklyAutoBackup(saved);
    if (saved) {
      const last = Number(window.localStorage.getItem("getidea_last_backup_at") || "0");
      const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
      if (Date.now() - last >= SEVEN_DAYS_MS) {
        void handleDownloadBackup(true);
      }
    }
  }, []);
  const [masterIdea, setMasterIdea] = useState<{
    sites_analyzed: number;
    idea_name: string;
    tagline: string;
    why_this_idea: string;
    target_audience: string;
    monetization_plan: string;
    mvp_features: string[];
    recommended_tech_stack: string[];
    data_gaps_missing: string[];
  } | null>(null);

  async function handleMasterIdea() {
    setMasterLoading(true);
    try {
      const res = await endpoints.masterIdea();
      setMasterIdea(res);
      toast.success(`Master Idea Blueprint generated from ${res.sites_analyzed} sites!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not generate Master Idea.");
    } finally {
      setMasterLoading(false);
    }
  }

  async function handleAiBreakdown(websiteId: number) {
    setAiLoadingId(websiteId);
    try {
      const res = await endpoints.aiBreakdown(websiteId);
      setAiResult(res);
      toast.success(`AI breakdown ready for ${res.domain}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not generate AI breakdown.");
    } finally {
      setAiLoadingId(null);
    }
  }

  const statusQuery = useQuery({
    queryKey: ["auto-discovery-status"],
    queryFn: endpoints.autoDiscoveryStatus,
    refetchInterval: 10000,
  });

  const insightsQuery = useQuery({
    queryKey: [
      "auto-discovery-insights",
      currentPage,
      searchTerm,
      categoryFilter,
      monetizationFilter,
    ],
    queryFn: () =>
      endpoints.autoDiscoveryInsights({
        page: currentPage,
        limit: PAGE_SIZE,
        search: searchTerm,
        category: categoryFilter,
        monetization: monetizationFilter,
      }),
    refetchInterval: 15000,
  });

  const demandQuery = useQuery({
    queryKey: ["keyword-demand", activeKeyword],
    queryFn: () => endpoints.keywordDemand(activeKeyword),
    staleTime: 60000,
  });

  const websitesQuery = useQuery({
    queryKey: ["websites"],
    queryFn: () => endpoints.websites("limit=50"),
    refetchInterval: 15000,
  });

  const websites = websitesQuery.data?.items ?? [];

  const liveJobsQuery = useQuery({
    queryKey: ["auto-discovery-live-jobs", websites.map((w) => w.id).join(",")],
    enabled: websites.length > 0,
    refetchInterval: 6000,
    queryFn: async () => {
      const results = await Promise.all(
        websites.slice(0, 15).map(async (w) => {
          try {
            const res = await endpoints.jobs(w.id, 1, 5);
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

  const liveJobs: (Job & { domain: string })[] = liveJobsQuery.data ?? [];
  const runningJobs = liveJobs.filter((j) => j.status === "running" || j.status === "queued");
  const completedJobs = liveJobs.filter((j) => j.status === "completed").slice(0, 6);

  const data = statusQuery.data;
  const insights = insightsQuery.data;

  const filteredSites = (insights?.sites ?? []).filter((site) => {
    const q = searchTerm.trim().toLowerCase();
    const matchesQuery =
      !q ||
      site.domain.toLowerCase().includes(q) ||
      site.category.toLowerCase().includes(q) ||
      site.frameworks.some((fw) => fw.toLowerCase().includes(q));
    const matchesCat = categoryFilter === "ALL" || site.category === categoryFilter;
    const matchesMon = monetizationFilter === "ALL" || site.monetization === monetizationFilter;
    return matchesQuery && matchesCat && matchesMon;
  });

  function handleExportCsv() {
    if (!filteredSites.length) {
      toast.info("No websites to export.");
      return;
    }
    const headers = [
      "Domain",
      "Status",
      "Category",
      "Monetization",
      "Frameworks",
      "SEO Score",
      "Est. DA",
      "Search Rank",
    ];
    const rows = filteredSites.map((s) => [
      s.domain,
      s.status,
      s.category,
      s.monetization,
      s.frameworks.join(" | "),
      s.seo_score !== null ? String(s.seo_score) : "Pending",
      s.est_da !== null ? String(s.est_da) : "Pending",
      s.search_rank,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "get-idea-market-intelligence.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filteredSites.length} sites to CSV.`);
  }

  async function toggleEnabled() {
    if (!data) return;
    setBusy(true);
    try {
      await endpoints.updateAutoDiscoveryConfig({ enabled: !data.enabled });
      await queryClient.invalidateQueries({ queryKey: ["auto-discovery-status"] });
      toast.success(
        !data.enabled
          ? "24/7 Autonomous Internet Discovery turned ON."
          : "Auto-Discovery paused."
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update status.");
    } finally {
      setBusy(false);
    }
  }

  async function updateInterval(minutes: number) {
    setBusy(true);
    try {
      await endpoints.updateAutoDiscoveryConfig({ interval_minutes: minutes });
      await queryClient.invalidateQueries({ queryKey: ["auto-discovery-status"] });
      toast.success(`Interval updated to every ${minutes} minutes.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update interval.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSkipToNext() {
    setBusy(true);
    try {
      for (const job of runningJobs) {
        try {
          await endpoints.cancelJob(job.website_id, job.id);
        } catch {
          // ignore if already finished
        }
      }
      const res = await endpoints.runAutoDiscoveryNow();
      await queryClient.invalidateQueries({ queryKey: ["auto-discovery-status"] });
      await queryClient.invalidateQueries({ queryKey: ["auto-discovery-insights"] });
      await queryClient.invalidateQueries({ queryKey: ["auto-discovery-live-jobs"] });
      await queryClient.invalidateQueries({ queryKey: ["websites"] });
      toast.success(res.queued ? `Skipped! Now crawling ${res.domain}.` : res.message);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not skip to next site.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRunNow() {
    setBusy(true);
    try {
      const res = await endpoints.runAutoDiscoveryNow();
      await queryClient.invalidateQueries({ queryKey: ["auto-discovery-status"] });
      await queryClient.invalidateQueries({ queryKey: ["auto-discovery-insights"] });
      await queryClient.invalidateQueries({ queryKey: ["websites"] });
      await queryClient.invalidateQueries({ queryKey: ["all-jobs"] });
      if (res.queued) {
        toast.success(res.message);
      } else {
        toast.info(res.message);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not run discovery cycle.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#145bff]">
            INTELLIGENCE / 24/7 AUTONOMOUS DISCOVERY
          </div>
          <h1 className="mt-1 text-[28px] font-bold tracking-tight text-slate-900">
            Auto Discovery &amp; Market Intelligence
          </h1>
          <p className="mt-1 text-[13.5px] text-slate-500">
            Automatically searches the internet for new websites, tools &amp; SaaS products (crawling
            each site only once) and tracks categories, monetization, frameworks, DA &amp; search rank.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void handleMasterIdea()}
            disabled={masterLoading}
            className="button-secondary border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
          >
            {masterLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {masterLoading ? "Analyzing All Sites…" : "Generate Best Idea (All Sites)"}
          </button>
          <button
            type="button"
            onClick={() => void handleSkipToNext()}
            disabled={busy || !data}
            className="button-secondary"
            title="Cancel current site and immediately crawl the next site"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#145bff]" />
            ) : (
              <SkipForward className="h-4 w-4 text-[#145bff]" />
            )}
            Skip → Next Site
          </button>
          <button
            type="button"
            onClick={() => void handleRunNow()}
            disabled={busy || !data}
            className="button-secondary"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#145bff]" />
            ) : (
              <Play className="h-4 w-4 text-[#145bff]" />
            )}
            {busy ? "Searching…" : "Run 1 Site Now"}
          </button>
          <button
            type="button"
            onClick={() => void toggleEnabled()}
            disabled={busy || !data}
            className={
              data?.enabled
                ? "button-secondary border-red-200 bg-red-50 text-red-600 hover:bg-red-100"
                : "button-primary"
            }
          >
            {data?.enabled ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Auto Running (Click to Stop)
              </>
            ) : (
              <>
                <Power className="h-4 w-4" />
                Start 24/7 Auto Loop
              </>
            )}
          </button>
        </div>
      </div>

      {/* MASTER STARTUP IDEA BLUEPRINT (Analyzes ALL Crawled Sites Together) */}
      {masterIdea && (
        <section className="navy-card relative overflow-hidden p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-[10.5px] font-bold uppercase tracking-[0.12em] text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                MASTER STARTUP BLUEPRINT · ANALYZED {masterIdea.sites_analyzed} REAL SITES
              </div>
              <h2 className="mt-1.5 text-[28px] font-bold tracking-tight text-white">
                {masterIdea.idea_name}
              </h2>
              <p className="mt-1 text-[14px] text-blue-200">{masterIdea.tagline}</p>
            </div>
            <button
              type="button"
              onClick={() => setMasterIdea(null)}
              className="rounded-lg border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-white hover:bg-white/20"
            >
              Close
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-white/[0.05] p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-blue-300">
                Why This Idea Wins (Market Evidence)
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-slate-200">
                {masterIdea.why_this_idea}
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.05] p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                Target Audience &amp; Monetization Plan
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-slate-200">
                <strong className="text-white">Audience:</strong> {masterIdea.target_audience}
              </p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-slate-200">
                <strong className="text-white">Revenue:</strong> {masterIdea.monetization_plan}
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.05] p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                Complete MVP Features To Build
              </div>
              <ul className="mt-2 space-y-1.5 text-[13px] text-slate-200">
                {masterIdea.mvp_features.map((f, i) => (
                  <li key={i}>• {f}</li>
                ))}
              </ul>
              {masterIdea.recommended_tech_stack.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {masterIdea.recommended_tech_stack.map((t) => (
                    <span
                      key={t}
                      className="rounded-md bg-blue-500/25 px-2.5 py-0.5 text-[11px] font-semibold text-blue-200"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                Data Gaps Missing (What We Should Collect Next)
              </div>
              <ul className="mt-2 space-y-1.5 text-[13px] text-amber-100">
                {masterIdea.data_gaps_missing.map((g, i) => (
                  <li key={i}>▸ {g}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* Status Hero */}
      <section className="navy-card flex flex-wrap items-center justify-between gap-5 px-7 py-6">
        <div>
          <div className="flex items-center gap-2 text-[10.5px] font-bold uppercase tracking-[0.1em] text-blue-300/80">
            <Sparkles className="h-3.5 w-3.5" />
            ZERO-INPUT INTERNET DISCOVERY · ONCE-ONLY CRAWL
          </div>
          <h2 className="mt-1.5 text-[24px] font-bold text-white">
            {data?.enabled ? "24/7 Autonomous Engine is Running" : "24/7 Engine is Paused"}
          </h2>
          <p className="mt-1 text-[13px] text-slate-300">
            {data?.enabled
              ? "Non-stop back-to-back mode: as soon as 1 site finishes, the next site starts automatically."
              : "Click 'Start 24/7 Auto Loop' to run non-stop — one site finishes, the next starts immediately."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <div className="text-right">
            <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400">
              TOTAL SITES IN DB
            </div>
            <div className="mt-1 text-[26px] font-bold text-white">
              {String(insights?.total_sites ?? 0).padStart(2, "0")}
            </div>
          </div>
          <div className="flex gap-2">
            {[2, 5, 15, 30].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => void updateInterval(mins)}
                disabled={busy}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                  data?.interval_minutes === mins
                    ? "bg-[#145bff] text-white"
                    : "bg-white/10 text-slate-200 hover:bg-white/20"
                }`}
              >
                {mins}m
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* LIVE CRAWL & ANALYSIS MONITOR (FULL WIDTH Live Scanner + Completed & Saved Data Below) */}
      <section className="space-y-5">
        {/* Stylish Animated Live Scanner Card with Radar & Shimmer */}
        <div className="navy-card relative overflow-hidden p-6">
          {/* Subtle animated background glow */}
          <div className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full bg-blue-500/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-20 h-56 w-56 rounded-full bg-emerald-500/10 blur-3xl" />

          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              {/* Animated Live Radar Graphic */}
              <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-blue-400/30 bg-blue-950/80 shadow-inner">
                <svg viewBox="0 0 48 48" className="h-11 w-11" aria-hidden="true">
                  <circle cx="24" cy="24" r="20" stroke="#3b82f6" strokeOpacity="0.25" strokeWidth="1" fill="none" />
                  <circle cx="24" cy="24" r="12" stroke="#3b82f6" strokeOpacity="0.25" strokeWidth="1" fill="none" />
                  <g className={runningJobs.length > 0 ? "animate-radar-sweep" : ""}>
                    <path
                      d="M24 24 L24 4 A20 20 0 0 1 41 14 Z"
                      fill="url(#radarGrad)"
                    />
                  </g>
                  <defs>
                    <linearGradient id="radarGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.7" />
                      <stop offset="100%" stopColor="#10b981" stopOpacity="0.05" />
                    </linearGradient>
                  </defs>
                  <circle cx="24" cy="24" r="3" fill="#38bdf8" />
                </svg>
              </div>
              <div>
                <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-blue-300">
                  <span className="h-2 w-2 animate-ping rounded-full bg-emerald-400" />
                  REAL-TIME LIVE SCANNER
                </div>
                <h2 className="mt-0.5 text-[18px] font-bold text-white">
                  Crawling &amp; Analyzing Live
                </h2>
              </div>
            </div>
            <span className="rounded-full border border-blue-400/30 bg-blue-500/20 px-3 py-1 text-[11px] font-bold text-blue-200">
              {runningJobs.length} Active
            </span>
          </div>

          <div className="relative z-10 mt-4 space-y-3">
            {runningJobs.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-5 text-center text-[12.5px] text-slate-300">
                Abhi koi site crawl nahi ho rahi. Upar{" "}
                <strong className="text-white">&ldquo;Start 24/7 Auto Loop&rdquo;</strong> click karein.
              </div>
            ) : (
              runningJobs.map((job) => {
                const elapsedSec = job.started_at
                  ? Math.max(1, Math.round((Date.now() - new Date(job.started_at).getTime()) / 1000))
                  : 1;
                const pagesPerMin =
                  job.pages_processed > 0
                    ? Math.round((job.pages_processed / elapsedSec) * 60)
                    : 0;
                const remainingPages = Math.max(0, job.pages_discovered - job.pages_processed);
                const etaSec =
                  pagesPerMin > 0 ? Math.round((remainingPages / pagesPerMin) * 60) : null;
                const pct = Math.max(5, Math.round(job.progress));
                const activeSiteRow = insights?.sites?.find((s) => s.website_id === job.website_id);

                return (
                  <div
                    key={job.id}
                    className="rounded-xl border border-blue-400/25 bg-white/[0.05] p-4 shadow-lg backdrop-blur-md"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-bold text-white">
                        <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
                        <span>{job.domain}</span>
                        <span className="text-xs font-normal text-slate-400">
                          (Job #{job.id})
                        </span>
                      </div>
                      <span className="rounded-md border border-emerald-400/30 bg-emerald-500/20 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                        {pct}%
                      </span>
                    </div>

                    {/* Cinematic Live Crawl Spider Visualizer */}
                    <div className="mt-3">
                      <LiveSpiderVisualizer
                        domain={job.domain}
                        progress={pct}
                        discovered={job.pages_discovered}
                        processed={job.pages_processed}
                        failed={job.pages_failed}
                        activeMessage={job.progress_message || "Scanning pages…"}
                        recentPages={activeSiteRow?.recent_pages}
                        liveSnippets={activeSiteRow?.live_snippets}
                      />
                    </div>

                    {/* Shimmer Animated Progress Bar */}
                    <div className="relative mt-3 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="relative h-full overflow-hidden rounded-full bg-gradient-to-r from-[#145bff] via-sky-400 to-emerald-400 transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      >
                        <div className="animate-shimmer absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/50 to-transparent" />
                      </div>
                    </div>

                    {/* 4-Step Live Pipeline */}
                    <div className="mt-3 grid grid-cols-4 gap-1.5 text-center text-[10px] font-semibold">
                      {[
                        { label: "1. Discover", active: pct >= 5 },
                        { label: "2. Crawl Pages", active: pct >= 15 },
                        { label: "3. Tech & SEO", active: pct >= 70 },
                        { label: "4. Save Data", active: pct >= 95 },
                      ].map((step) => (
                        <div
                          key={step.label}
                          className={`rounded-md px-1.5 py-1 transition-all ${
                            step.active
                              ? "border border-sky-400/30 bg-blue-500/25 text-sky-200 shadow-sm"
                              : "bg-white/5 text-slate-500"
                          }`}
                        >
                          {step.label}
                        </div>
                      ))}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[12px] text-slate-300">
                      <span>
                        Discovered: <strong className="text-white">{job.pages_discovered}</strong> ·
                        Processed: <strong className="text-emerald-300">{job.pages_processed}</strong>
                        {job.pages_failed > 0 && (
                          <span className="ml-1 font-semibold text-rose-400">
                            · Failed: {job.pages_failed}
                          </span>
                        )}
                      </span>
                      <span className="text-[11.5px] font-medium text-sky-300">
                        {pagesPerMin > 0 ? `${pagesPerMin} pages/min` : "Starting…"}
                        {etaSec !== null && etaSec > 0 ? ` · ETA ~${etaSec}s` : ""}
                      </span>
                    </div>

                    {/* Live Terminal Stream of Captured Pages */}
                    {activeSiteRow?.recent_pages && activeSiteRow.recent_pages.length > 0 && (
                      <div className="mt-2.5 rounded-lg border border-white/10 bg-black/35 px-3 py-2 font-mono text-[11px] text-slate-300">
                        <div className="mb-1 flex items-center gap-1.5 text-[10px] font-sans font-semibold uppercase tracking-wider text-emerald-300">
                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                          Live URL Stream:
                        </div>
                        {activeSiteRow.recent_pages.slice(0, 3).map((u) => (
                          <div key={u} className="truncate text-slate-300">
                            ▸ {u}
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="mt-2 flex items-center justify-between text-[11.5px] text-slate-400">
                      <span>{job.progress_message || "Scanning pages…"}</span>
                      {job.pages_failed > 0 && (
                        <Link href="/monitoring" className="font-semibold text-rose-300 hover:underline">
                          See failure reason →
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Recently Saved & Completed */}
        <div className="card p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[16px] font-bold text-slate-900">
                Completed &amp; Saved Data
              </h2>
              <p className="mt-0.5 text-[12px] text-slate-500">
                Sites whose pages, SEO, content &amp; tech data have been saved to your database.
              </p>
            </div>
            <span className="badge badge-green">{completedJobs.length} Saved</span>
          </div>

          <div className="mt-4 divide-y divide-slate-100">
            {completedJobs.length === 0 ? (
              <p className="py-5 text-center text-[12.5px] text-slate-400">
                Completed crawls and saved reports will appear here automatically.
              </p>
            ) : (
              completedJobs.map((job) => (
                <div key={job.id} className="flex items-center justify-between py-2.5 text-[12.5px]">
                  <div>
                    <div className="font-semibold text-slate-900">{job.domain}</div>
                    <div className="text-[11.5px] text-slate-500">
                      {job.job_type.toUpperCase()} · {job.pages_processed || job.pages_discovered} pages saved ·{" "}
                      {formatTime(job.completed_at)}
                    </div>
                  </div>
                  <Link
                    href={`/reports/${job.website_id}/seo`}
                    className="inline-flex items-center gap-1 font-semibold text-[#145bff] hover:underline"
                  >
                    View Data
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Market Trend Summary Cards: Most Popular, Least Crowded, Unique Ideas, Top Opportunity */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-5">
          <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-400">
            MOST POPULAR (SAB SE ZYADA)
          </div>
          <div className="mt-2 text-[20px] font-bold tracking-tight text-slate-900">
            {insights?.most_popular_category?.name ?? "—"}
          </div>
          <div className="mt-1 text-[12px] font-medium text-[#145bff]">
            {insights?.most_popular_category
              ? `${insights.most_popular_category.count} sites discovered`
              : "Waiting for data"}
          </div>
        </div>

        <div className="card p-5">
          <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-400">
            LEAST CROWDED (LOW COMPETITION)
          </div>
          <div className="mt-2 text-[20px] font-bold tracking-tight text-slate-900">
            {insights?.least_crowded_category?.name ?? "—"}
          </div>
          <div className="mt-1 text-[12px] font-medium text-emerald-600">
            {insights?.least_crowded_category
              ? `Only ${insights.least_crowded_category.count} site(s) — easier to enter`
              : "Waiting for data"}
          </div>
        </div>

        <div className="card p-5">
          <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-400">
            UNIQUE IDEAS FOUND
          </div>
          <div className="mt-2 text-[20px] font-bold tracking-tight text-slate-900">
            {String(insights?.unique_ideas?.length ?? 0).padStart(2, "0")}
          </div>
          <div className="mt-1 truncate text-[12px] text-slate-500">
            {insights?.unique_ideas?.[0]?.domain ?? "Rare category launches"}
          </div>
        </div>

        <div className="card p-5">
          <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-400">
            BEST OPPORTUNITY TO BEAT
          </div>
          <div className="mt-2 truncate text-[20px] font-bold tracking-tight text-slate-900">
            {insights?.top_opportunities?.[0]?.domain ?? "—"}
          </div>
          <div className="mt-1 text-[12px] font-medium text-amber-600">
            {insights?.top_opportunities?.[0]
              ? `Opportunity ${insights.top_opportunities[0].opportunity_score}/100`
              : "Analyzes SEO gaps"}
          </div>
        </div>
      </section>

      {/* Market Intelligence Charts */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Bar Chart: Most Common Site / Tool / SaaS Types */}
        <div className="card p-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[16px] font-bold text-slate-900">
                Most common site, tool &amp; SaaS types
              </h2>
              <p className="mt-0.5 text-[12px] text-slate-500">
                Live animated breakdown of discovered projects by category.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
              LIVE
            </span>
          </div>

          <div className="mt-5 h-[240px] w-full">
            {insights?.by_category?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={insights.by_category} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b" }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                  <Tooltip />
                  <Bar
                    dataKey="count"
                    radius={[6, 6, 0, 0]}
                    isAnimationActive={true}
                    animationDuration={650}
                    animationEasing="ease-out"
                  >
                    {insights.by_category.map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-400">
                Click &ldquo;Start 24/7 Auto Loop&rdquo; to populate live category charts.
              </div>
            )}
          </div>
        </div>

        {/* Pie Chart: Monetization / Revenue Models */}
        <div className="card p-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[16px] font-bold text-slate-900">
                How projects make money (Monetization)
              </h2>
              <p className="mt-0.5 text-[12px] text-slate-500">
                Live animated revenue models detected from crawled pages.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
              LIVE
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
            <div className="h-[220px] w-full">
              {insights?.by_monetization?.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={insights.by_monetization}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={82}
                      paddingAngle={3}
                      isAnimationActive={true}
                      animationDuration={650}
                      animationEasing="ease-out"
                    >
                      {insights.by_monetization.map((_, idx) => (
                        <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-400">
                  No monetization data yet.
                </div>
              )}
            </div>

            <div className="space-y-2">
              {(insights?.by_monetization ?? []).map((item, idx) => (
                <div key={item.name} className="flex items-center justify-between text-[12.5px]">
                  <span className="flex items-center gap-2 text-slate-700">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                    />
                    {item.name}
                  </span>
                  <span className="font-semibold text-slate-900">{item.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Keyword Search Demand & Live Google Trends */}
      <section className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#145bff]">
              GOOGLE SEARCH DEMAND &amp; TRENDS (LIVE)
            </div>
            <h2 className="mt-1 text-[18px] font-bold text-slate-900">
              Keyword Search Demand Tracker
            </h2>
            <p className="mt-0.5 text-[12.5px] text-slate-500">
              Live Google Search autocomplete demand by niche + check any custom startup keyword.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setActiveKeyword(keywordInput.trim());
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              className="input w-56 py-1.5 text-xs"
              placeholder="Check keyword (e.g. ai resume)…"
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
            />
            <button type="submit" className="button-primary min-h-0 py-1.5 text-xs">
              Check Demand
            </button>
          </form>
        </div>

        {/* Custom Keyword Result */}
        {demandQuery.data?.custom && (
          <div className="mt-4 rounded-xl border border-blue-200 bg-[#eaf1ff]/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[14px] font-bold text-slate-900">
                &ldquo;{demandQuery.data.custom.query}&rdquo; — Demand Score:{" "}
                <span className="text-[#145bff]">{demandQuery.data.custom.demand_score}/100</span>
              </div>
              <span className="badge badge-green">{demandQuery.data.custom.trend}</span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {demandQuery.data.custom.suggestions.map((s) => (
                <span
                  key={s}
                  className="rounded-md bg-white px-2.5 py-1 text-[11.5px] font-medium text-slate-700 shadow-xs"
                >
                  {s}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Niche Demand Grid */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(demandQuery.data?.niches ?? []).map((n) => (
            <div key={n.niche} className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13.5px] font-bold text-slate-900">{n.niche}</span>
                <span className="badge badge-green">{n.trend}</span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-[#145bff]"
                  style={{ width: `${n.demand_score}%` }}
                />
              </div>
              <div className="mt-2 text-[11px] text-slate-500">
                People search:{" "}
                <span className="text-slate-700">
                  {n.top_queries.slice(0, 3).join(" · ") || n.seed_keyword}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Live Google Trends Ticker */}
        {demandQuery.data?.trending_now && demandQuery.data.trending_now.length > 0 && (
          <div className="mt-4 border-t border-slate-100 pt-3">
            <div className="mb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
              LIVE ON GOOGLE TRENDS TODAY
            </div>
            <div className="flex flex-wrap gap-1.5">
              {demandQuery.data.trending_now.slice(0, 10).map((topic) => (
                <span
                  key={topic}
                  className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11.5px] font-medium text-slate-700"
                >
                  {topic}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Frameworks & Engine Log */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="card p-6 lg:col-span-2">
          <h2 className="text-[16px] font-bold text-slate-900">Top detected frameworks &amp; tech stack</h2>
          <p className="mt-0.5 text-[12px] text-slate-500">
            Technologies observed across all crawled websites.
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            {insights?.by_framework?.length ? (
              insights.by_framework.map((fw) => (
                <span
                  key={fw.name}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-blue-100 bg-[#eaf1ff] px-3 py-1.5 text-[12.5px] font-semibold text-[#145bff]"
                >
                  {fw.name}
                  <span className="rounded bg-white px-1.5 py-0.5 text-[11px] text-slate-700">
                    {fw.count}
                  </span>
                </span>
              ))
            ) : (
              <p className="text-[12.5px] text-slate-400">
                Frameworks will appear automatically as sites finish analysis.
              </p>
            )}
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-bold text-slate-900">Live Engine Log</h2>
            <button
              type="button"
              onClick={() => {
                void statusQuery.refetch();
                void insightsQuery.refetch();
              }}
              className="button-quiet px-2 py-1 text-xs"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-3 max-h-[160px] space-y-2 overflow-y-auto">
            {!data?.recent_log?.length ? (
              <p className="text-[12px] text-slate-400">No events yet.</p>
            ) : (
              data.recent_log.slice(0, 6).map((entry, idx) => (
                <div key={idx} className="rounded-lg bg-slate-50 px-3 py-2 text-[12px] text-slate-700">
                  <span className="font-semibold text-[#145bff]">{entry.status.toUpperCase()}:</span>{" "}
                  {entry.message}
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* AI Business Breakdown Panel (OpenAI gpt-4o-mini) */}
      {aiResult && (
        <section className="navy-card relative overflow-hidden p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-[10.5px] font-bold uppercase tracking-[0.1em] text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                OPENAI BUSINESS &amp; OPPORTUNITY BREAKDOWN
              </div>
              <h2 className="mt-1 text-[22px] font-bold text-white">{aiResult.domain}</h2>
            </div>
            <button
              type="button"
              onClick={() => setAiResult(null)}
              className="rounded-lg border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-white hover:bg-white/20"
            >
              Close
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-white/[0.05] p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-blue-300">
                What It Does
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-slate-200">
                {aiResult.what_it_does}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.05] p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                Why Users Pay
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-slate-200">
                {aiResult.why_users_pay}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.05] p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                How You Can Beat It
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-slate-200">
                {aiResult.how_to_beat_it}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.05] p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                Target Audience
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-slate-200">
                {aiResult.target_audience}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Complete Discovered Sites Intelligence Table */}
      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-4 px-5 py-5">
          <div>
            <h2 className="text-[16px] font-bold text-slate-900">
              Discovered websites intelligence database
            </h2>
            <p className="mt-0.5 text-[12.5px] text-slate-500">
              Filter by category, monetization, or framework — or export to CSV.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                className="input w-48 py-1.5 pl-8 text-xs"
                placeholder="Search domain or tech…"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>

            <select
              aria-label="Filter by category"
              className="input w-auto py-1.5 text-xs"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="ALL">All Categories</option>
              {(insights?.by_category ?? []).map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name} ({c.count})
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by monetization"
              className="input w-auto py-1.5 text-xs"
              value={monetizationFilter}
              onChange={(e) => {
                setMonetizationFilter(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="ALL">All Monetization</option>
              {(insights?.by_monetization ?? []).map((m) => (
                <option key={m.name} value={m.name}>
                  {m.name} ({m.count})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleExportCsv}
              className="button-secondary min-h-0 py-1.5 text-xs"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>

            <button
              type="button"
              disabled={backupBusy}
              onClick={() => void handleDownloadBackup(false)}
              className="button-primary min-h-0 py-1.5 text-xs"
              title="Download full JSON backup (websites + caches) to your computer"
            >
              <Download className="h-3.5 w-3.5" />
              {backupBusy ? "Saving…" : "Backup JSON"}
            </button>

            <label className="button-secondary min-h-0 cursor-pointer py-1.5 text-xs">
              Restore JSON
              <input
                type="file"
                accept=".json"
                className="hidden"
                onChange={(e) => void handleRestoreBackupFile(e)}
              />
            </label>

            <button
              type="button"
              onClick={() => {
                const next = !weeklyAutoBackup;
                setWeeklyAutoBackup(next);
                if (typeof window !== "undefined") {
                  window.localStorage.setItem("getidea_weekly_auto_backup", String(next));
                }
                toast.success(
                  next
                    ? "Weekly Auto-Backup ON: har 7 din baad backup khud download hoga."
                    : "Weekly Auto-Backup OFF."
                );
              }}
              className={`min-h-0 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                weeklyAutoBackup
                  ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              Weekly Auto: {weeklyAutoBackup ? "ON" : "OFF"}
            </button>
          </div>
        </div>

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Website</th>
                <th>Type / Category</th>
                <th>Monetization</th>
                <th>Frameworks</th>
                <th>Domain Age</th>
                <th>SEO Score</th>
                <th>Est. DA</th>
                <th>Tranco Rank</th>
                <th>Tranco Rank Tier</th>
                <th>Opportunity</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {insightsQuery.isLoading ? (
                <tr>
                  <td colSpan={10} className="text-center text-slate-400">
                    Loading market intelligence…
                  </td>
                </tr>
              ) : filteredSites.length === 0 ? (
                <tr>
                  <td colSpan={10} className="text-center text-slate-500">
                    No matching websites found. Try clearing filters or click &ldquo;Start 24/7 Auto Loop&rdquo;.
                  </td>
                </tr>
              ) : (
                filteredSites.map((site) => (
                  <tr key={site.website_id}>
                    <td className="font-semibold text-slate-900">
                      <div>{site.domain}</div>
                      <div className="text-[11px] font-normal text-slate-400">{site.status}</div>
                    </td>
                    <td>
                      <span className="badge badge-blue">{site.category}</span>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          site.monetization === "Pending" ? "badge-gray" : "badge-green"
                        }`}
                      >
                        {site.monetization}
                      </span>
                    </td>
                    <td className="text-[12px] text-slate-600">
                      {site.frameworks.length ? site.frameworks.join(", ") : "—"}
                    </td>
                    <td className="text-[12px] text-slate-600">{site.domain_age}</td>
                    <td className="font-semibold text-slate-900">
                      {site.seo_score !== null ? `${site.seo_score} / 100` : "Pending"}
                    </td>
                    <td className="font-semibold text-slate-900">
                      {site.est_da !== null ? site.est_da : "Pending"}
                    </td>
                    <td className="text-[12px] text-slate-600">{site.search_rank}</td>
                    <td className="text-[12px] font-semibold text-emerald-700">
                      {site.est_traffic ?? "—"}
                    </td>
                    <td>
                      {site.opportunity_score !== null ? (
                        <span className="badge badge-amber">{site.opportunity_score} / 100</span>
                      ) : (
                        <span className="text-xs text-slate-400">Pending</span>
                      )}
                    </td>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => void handleAiBreakdown(site.website_id)}
                          disabled={aiLoadingId === site.website_id}
                          className="inline-flex items-center gap-1 rounded-md bg-[#eaf1ff] px-2 py-1 text-[11.5px] font-semibold text-[#145bff] hover:bg-blue-100"
                        >
                          {aiLoadingId === site.website_id ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Sparkles className="h-3 w-3" />
                          )}
                          AI Idea
                        </button>
                        <Link
                          href={`/reports/${site.website_id}/seo`}
                          className="inline-flex items-center gap-1 font-medium text-[#145bff] hover:underline"
                        >
                          Open
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Server-Side Pagination Controls (20 per page) */}
        {(() => {
          const totalItems = insights?.pagination?.total ?? filteredSites.length;
          const totalPages = insights?.pagination?.total_pages ?? Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
          const safePage = insights?.pagination?.page ?? Math.min(currentPage, totalPages);
          if (totalItems <= PAGE_SIZE) return null;
          const startIdx = (safePage - 1) * PAGE_SIZE + 1;
          const endIdx = Math.min(safePage * PAGE_SIZE, totalItems);
          return (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3.5 text-[12.5px] text-slate-600">
              <div>
                Showing <span className="font-semibold text-slate-900">{startIdx}–{endIdx}</span> of{" "}
                <span className="font-semibold text-slate-900">{totalItems}</span> websites
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="button-secondary min-h-0 px-3 py-1.5 text-xs disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="px-2 font-semibold text-slate-800">
                  Page {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="button-secondary min-h-0 px-3 py-1.5 text-xs disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          );
        })()}
      </section>
    </div>
  );
}
