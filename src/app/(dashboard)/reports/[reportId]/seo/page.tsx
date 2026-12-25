"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ReportShell } from "@/components/report-shell";
import { endpoints } from "@/lib/api";
import type { SEOIssue } from "@/lib/types";

export default function SeoAnalysisPage() {
  const params = useParams<{ reportId: string }>();
  const websiteId = Number(params.reportId);

  const seoQuery = useQuery({
    queryKey: ["seo-report", websiteId],
    enabled: Number.isFinite(websiteId) && websiteId > 0,
    queryFn: () => endpoints.seo(websiteId),
    retry: false,
  });

  const data = seoQuery.data;
  const summary = (data?.summary ?? {}) as Record<string, unknown>;
  const score = data?.seo_health_score ?? (typeof summary.seo_health_score === "number" ? summary.seo_health_score : null);
  const totalPages =
    typeof summary.total_pages === "number"
      ? summary.total_pages
      : data?.page_results?.length ?? data?.pages?.length ?? 0;

  const issues: SEOIssue[] = [
    ...(data?.critical_issues ?? []),
    ...(data?.warnings ?? []),
    ...(data?.informational_issues ?? []),
  ];

  const missingDescCount = issues.filter((i) =>
    String(i.issue_code || i.description || "").toLowerCase().includes("description")
  ).length;
  const brokenLinkCount = issues.filter((i) =>
    String(i.issue_code || i.description || "").toLowerCase().includes("broken")
  ).length;

  return (
    <ReportShell
      reportId={params.reportId}
      title="SEO analysis"
      subtitle="On-page checks for the URLs captured in this report."
    >
      {seoQuery.isLoading ? (
        <div className="card p-6 text-sm text-slate-500">Loading SEO analysis…</div>
      ) : seoQuery.isError ? (
        <div className="card p-6 text-sm text-slate-600">
          No SEO analysis found for this website yet. Run an analysis from Saved data first.
        </div>
      ) : (
        <>
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="card p-5">
              <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-400">
                SEO CHECK SCORE
              </div>
              <div className="mt-2 text-[26px] font-bold tracking-tight text-slate-900">
                {score !== null ? `${Math.round(score)} / 100` : "—"}
              </div>
              <div className="mt-1.5 text-[12px] font-medium text-[#145bff]">Latest report</div>
            </div>

            <div className="card p-5">
              <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-400">
                PAGES IN SCOPE
              </div>
              <div className="mt-2 text-[26px] font-bold tracking-tight text-slate-900">
                {totalPages}
              </div>
              <div className="mt-1.5 text-[12px] font-medium text-[#145bff]">Captured pages</div>
            </div>

            <div className="card p-5">
              <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-400">
                DESCRIPTION FINDINGS
              </div>
              <div className="mt-2 text-[26px] font-bold tracking-tight text-slate-900">
                {missingDescCount}
              </div>
              <div className="mt-1.5 text-[12px] font-medium text-[#145bff]">Meta description checks</div>
            </div>

            <div className="card p-5">
              <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-400">
                TOTAL FINDINGS
              </div>
              <div className="mt-2 text-[26px] font-bold tracking-tight text-slate-900">
                {issues.length || brokenLinkCount}
              </div>
              <div className="mt-1.5 text-[12px] font-medium text-[#145bff]">Across captured pages</div>
            </div>
          </section>

          <section className="card overflow-hidden">
            <div className="px-5 py-5">
              <h2 className="text-[16px] font-bold text-slate-900">Prioritized findings</h2>
              <p className="mt-0.5 text-[12.5px] text-slate-500">
                Affected pages may appear in more than one finding.
              </p>
            </div>

            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Check</th>
                    <th>Severity</th>
                    <th>URL</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {issues.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center text-slate-500">
                        No SEO issues reported for this snapshot.
                      </td>
                    </tr>
                  ) : (
                    issues.slice(0, 25).map((finding, idx) => {
                      const sev = String(finding.severity || "low").toLowerCase();
                      return (
                        <tr key={idx}>
                          <td className="font-semibold text-slate-900">
                            {finding.issue_code || "SEO Check"}
                          </td>
                          <td>
                            {sev === "critical" || sev === "high" ? (
                              <span className="badge badge-red">High</span>
                            ) : sev === "warning" || sev === "medium" ? (
                              <span className="badge badge-amber">Medium</span>
                            ) : (
                              <span className="badge badge-gray">Low</span>
                            )}
                          </td>
                          <td className="max-w-xs truncate text-slate-600">
                            {finding.affected_url || finding.url || "—"}
                          </td>
                          <td className="text-slate-500">
                            {finding.description || finding.recommendation || "—"}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </ReportShell>
  );
}
