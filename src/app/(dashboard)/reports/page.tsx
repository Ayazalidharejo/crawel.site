"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { endpoints } from "@/lib/api";

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function ReportsPage() {
  const websitesQuery = useQuery({
    queryKey: ["websites"],
    queryFn: () => endpoints.websites("limit=50"),
  });

  const websites = websitesQuery.data?.items ?? [];

  const reportsQuery = useQuery({
    queryKey: ["all-reports", websites.map((w) => w.id).join(",")],
    enabled: websites.length > 0,
    queryFn: async () => {
      const results = await Promise.all(
        websites.map(async (w) => {
          try {
            const hist = await endpoints.analysisHistory(w.id, 1, 10);
            return hist.analyses.map((a) => ({
              id: `R-${a.analysis_id}`,
              analysisId: a.analysis_id,
              version: a.version,
              websiteId: w.id,
              website: w.domain,
              sourceCrawl: a.crawl_history_id ? `C-${a.crawl_history_id}` : "Saved crawl",
              generatedAt: a.completed_at || a.created_at,
              status: a.status,
            }));
          } catch {
            return [];
          }
        })
      );
      return results
        .flat()
        .sort((a, b) => new Date(b.generatedAt).getTime() - new Date(a.generatedAt).getTime());
    },
  });

  const reports = reportsQuery.data ?? [];
  const latest = reports[0] ?? null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#145bff]">
            INTELLIGENCE / REPORT ARCHIVE
          </div>
          <h1 className="mt-1 text-[28px] font-bold tracking-tight text-slate-900">Reports</h1>
          <p className="mt-1 text-[13.5px] text-slate-500">
            Open an analysis report or compare two historical reports for the same website.
          </p>
        </div>

        <Link href="/reports/compare" className="button-primary">
          Compare reports
        </Link>
      </div>

      {latest && (
        <section className="navy-card flex flex-wrap items-center justify-between gap-5 px-7 py-6">
          <div>
            <div className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-blue-300/80">
              LATEST REPORT / {latest.website.toUpperCase()}
            </div>
            <h2 className="mt-1.5 text-[26px] font-bold tracking-tight text-white">
              Website audit · {latest.id}
            </h2>
            <p className="mt-1 text-[13px] text-slate-300">
              Generated {formatDate(latest.generatedAt)} · Version v{latest.version} · Based on{" "}
              {latest.sourceCrawl}
            </p>
          </div>

          <Link href={`/reports/${latest.websiteId}/seo`} className="button-primary px-4 py-2">
            Open report
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </section>
      )}

      <section className="card overflow-hidden">
        <div className="px-5 py-5">
          <h2 className="text-[16px] font-bold text-slate-900">Report history</h2>
          <p className="mt-0.5 text-[12.5px] text-slate-500">
            Each report remains linked to the saved crawl it analyzed.
          </p>
        </div>

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Report</th>
                <th>Website</th>
                <th>Source crawl</th>
                <th>Generated</th>
                <th>Version</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {websitesQuery.isLoading || reportsQuery.isLoading ? (
                <tr>
                  <td colSpan={6} className="text-center text-slate-400">
                    Loading reports…
                  </td>
                </tr>
              ) : reports.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center text-slate-500">
                    No reports yet. Run an analysis from{" "}
                    <Link
                      href="/saved-data/new-analysis"
                      className="font-semibold text-[#145bff] hover:underline"
                    >
                      Saved data
                    </Link>
                    .
                  </td>
                </tr>
              ) : (
                reports.map((report) => (
                  <tr key={`${report.websiteId}-${report.analysisId}`}>
                    <td className="font-semibold text-slate-900">{report.id}</td>
                    <td>{report.website}</td>
                    <td>{report.sourceCrawl}</td>
                    <td>{formatDate(report.generatedAt)}</td>
                    <td className="font-medium text-slate-700">v{report.version}</td>
                    <td>
                      <Link
                        href={`/reports/${report.websiteId}/seo`}
                        className="inline-flex items-center gap-1.5 font-medium text-slate-700 hover:text-[#145bff]"
                      >
                        Open
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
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
