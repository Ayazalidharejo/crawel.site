"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Plus, Sparkles, Trash2 } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { endpoints } from "@/lib/api";

function formatShortDate(iso: string | null): string {
  if (!iso) return "No report yet";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default function WebsitesPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const websitesQuery = useQuery({
    queryKey: ["websites"],
    queryFn: () => endpoints.websites("limit=50"),
  });

  const websites = websitesQuery.data?.items ?? [];
  const withSavedData = websites.filter(
    (w) => w.status === "crawled" || w.status === "analyzed"
  ).length;
  const inProgress = websites.filter((w) => w.status === "crawling").length;

  async function handleFullAudit(websiteId: number, domain: string) {
    try {
      await endpoints.createJob(websiteId, "full");
      await queryClient.invalidateQueries({ queryKey: ["websites"] });
      await queryClient.invalidateQueries({ queryKey: ["all-jobs"] });
      toast.success(`Full crawl + analysis started for ${domain}.`);
      router.push("/jobs");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not start full audit.");
    }
  }

  async function handleDelete(websiteId: number, domain: string) {
    if (!window.confirm(`Remove ${domain} and its reports from your workspace?`)) return;
    try {
      await endpoints.deleteWebsite(websiteId);
      await queryClient.invalidateQueries({ queryKey: ["websites"] });
      toast.success(`${domain} removed.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete website.");
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#145bff]">
            WORKSPACE / PORTFOLIO
          </div>
          <h1 className="mt-1 text-[28px] font-bold tracking-tight text-slate-900">Websites</h1>
          <p className="mt-1 text-[13.5px] text-slate-500">
            Manage your tracked websites, run one-click full audits, or open saved reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link href="/auto-discovery" className="button-secondary">
            <Sparkles className="h-4 w-4 text-[#145bff]" />
            Auto Discovery 24/7
          </Link>
          <Link href="/websites/new" className="button-primary">
            <Plus className="h-4 w-4" />
            Add website
          </Link>
        </div>
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-400">
            TRACKED
          </div>
          <div className="mt-2 text-[28px] font-bold tracking-tight text-slate-900">
            {String(websites.length).padStart(2, "0")}
          </div>
          <div className="mt-1.5 text-[12px] font-medium text-[#145bff]">In your workspace</div>
        </div>

        <div className="card p-5">
          <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-400">
            WITH SAVED DATA
          </div>
          <div className="mt-2 text-[28px] font-bold tracking-tight text-slate-900">
            {String(withSavedData).padStart(2, "0")}
          </div>
          <Link href="/saved-data" className="mt-1.5 inline-block text-[12px] font-medium text-[#145bff] hover:underline">
            Ready to analyze
          </Link>
        </div>

        <div className="card p-5">
          <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-400">
            CRAWL IN PROGRESS
          </div>
          <div className="mt-2 text-[28px] font-bold tracking-tight text-slate-900">
            {String(inProgress).padStart(2, "0")}
          </div>
          <Link href="/jobs" className="mt-1.5 inline-block text-[12px] font-medium text-[#145bff] hover:underline">
            See background jobs
          </Link>
        </div>
      </section>

      <section className="card overflow-hidden">
        <div className="px-5 py-5">
          <h2 className="text-[16px] font-bold text-slate-900">Tracked websites</h2>
          <p className="mt-0.5 text-[12.5px] text-slate-500">
            Use &ldquo;Full Audit&rdquo; for one-click crawl + complete analysis, or open an existing report.
          </p>
        </div>

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Website</th>
                <th>Saved crawl</th>
                <th>Last report</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {websitesQuery.isLoading ? (
                <tr>
                  <td colSpan={5} className="text-center text-slate-400">
                    Loading websites…
                  </td>
                </tr>
              ) : websites.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center text-slate-500">
                    No websites yet.{" "}
                    <Link href="/websites/new" className="font-semibold text-[#145bff] hover:underline">
                      Add a website
                    </Link>{" "}
                    or turn on{" "}
                    <Link href="/auto-discovery" className="font-semibold text-[#145bff] hover:underline">
                      Auto Discovery 24/7
                    </Link>
                    .
                  </td>
                </tr>
              ) : (
                websites.map((site) => (
                  <tr key={site.id}>
                    <td className="font-semibold text-slate-900">
                      <Link href={`/reports/${site.id}/seo`} className="hover:text-[#145bff]">
                        {site.name || site.domain}
                      </Link>
                      {site.name && (
                        <div className="text-[11.5px] font-normal text-slate-400">{site.domain}</div>
                      )}
                    </td>
                    <td>
                      {site.status === "crawled" || site.status === "analyzed"
                        ? "Saved snapshot"
                        : "No saved crawl"}
                    </td>
                    <td>{formatShortDate(site.last_analyzed_at)}</td>
                    <td>
                      {(site.status === "crawled" || site.status === "analyzed") && (
                        <span className="badge badge-green">
                          {site.status === "analyzed" ? "Analyzed" : "Ready"}
                        </span>
                      )}
                      {site.status === "crawling" && (
                        <span className="badge badge-blue">Running</span>
                      )}
                      {(site.status === "discovered" || site.status === "inactive") && (
                        <span className="badge badge-gray">Not started</span>
                      )}
                    </td>
                    <td>
                      <div className="flex flex-wrap items-center gap-3">
                        {site.status === "analyzed" && (
                          <Link
                            href={`/reports/${site.id}/seo`}
                            className="inline-flex items-center gap-1 font-semibold text-[#145bff] hover:underline"
                          >
                            Report
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        )}
                        {site.status === "crawling" ? (
                          <Link
                            href="/jobs"
                            className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-[#145bff]"
                          >
                            View job
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleFullAudit(site.id, site.domain)}
                            className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-[#145bff]"
                          >
                            Full Audit
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleDelete(site.id, site.domain)}
                          aria-label={`Delete ${site.domain}`}
                          className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="info-banner">
        <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#145bff]">
          FROM CRAWL TO REPORT
        </div>
        <p className="mt-1 text-[13px] text-slate-700">
          Click &ldquo;Full Audit&rdquo; on any website to crawl and generate a complete report in one
          step, or enable 24/7 Auto Discovery to automatically collect new websites and ideas.
        </p>
      </div>
    </div>
  );
}
