"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ReportShell } from "@/components/report-shell";
import { endpoints } from "@/lib/api";

export default function ContentAnalysisPage() {
  const params = useParams<{ reportId: string }>();
  const websiteId = Number(params.reportId);

  const contentQuery = useQuery({
    queryKey: ["content-report", websiteId],
    enabled: Number.isFinite(websiteId) && websiteId > 0,
    queryFn: () => endpoints.content(websiteId),
    retry: false,
  });

  const data = (contentQuery.data ?? {}) as Record<string, unknown>;
  const summary = (data.summary ?? {}) as Record<string, unknown>;
  const pages = Array.isArray(data.pages)
    ? (data.pages as Record<string, unknown>[])
    : [];

  const totalPages = Number(summary.total_pages ?? pages.length ?? 0);
  const avgWords = Number(summary.average_word_count ?? summary.avg_word_count ?? 0);
  const thinPages = pages.filter((p) => Number(p.word_count ?? 0) < 100);

  return (
    <ReportShell
      reportId={params.reportId}
      title="Content analysis"
      subtitle="Review extracted page copy, heading coverage, and repeated text."
    >
      {contentQuery.isLoading ? (
        <div className="card p-6 text-sm text-slate-500">Loading content analysis…</div>
      ) : contentQuery.isError ? (
        <div className="card p-6 text-sm text-slate-600">
          No content analysis available yet. Run an analysis from Saved data first.
        </div>
      ) : (
        <>
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="card p-5">
              <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-400">
                PAGES ANALYZED
              </div>
              <div className="mt-2 text-[26px] font-bold tracking-tight text-slate-900">
                {totalPages}
              </div>
              <div className="mt-1.5 text-[12px] font-medium text-[#145bff]">
                With extracted text
              </div>
            </div>

            <div className="card p-5">
              <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-400">
                LOW WORD COUNT
              </div>
              <div className="mt-2 text-[26px] font-bold tracking-tight text-slate-900">
                {thinPages.length}
              </div>
              <div className="mt-1.5 text-[12px] font-medium text-[#145bff]">
                Under 100 extracted words
              </div>
            </div>

            <div className="card p-5">
              <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-400">
                AVG. WORDS PER PAGE
              </div>
              <div className="mt-2 text-[26px] font-bold tracking-tight text-slate-900">
                {Math.round(avgWords)}
              </div>
              <div className="mt-1.5 text-[12px] font-medium text-[#145bff]">
                Across analyzed pages
              </div>
            </div>
          </section>

          <section className="card overflow-hidden">
            <div className="px-5 py-5">
              <h2 className="text-[16px] font-bold text-slate-900">Pages to review</h2>
            </div>

            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>URL</th>
                    <th>Words</th>
                    <th>Content signal</th>
                  </tr>
                </thead>
                <tbody>
                  {pages.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="text-center text-slate-500">
                        No page-level content data returned.
                      </td>
                    </tr>
                  ) : (
                    pages.slice(0, 20).map((row, idx) => {
                      const words = Number(row.word_count ?? 0);
                      return (
                        <tr key={idx}>
                          <td className="max-w-md truncate font-semibold text-slate-900">
                            {String(row.url ?? "—")}
                          </td>
                          <td>{words}</td>
                          <td>
                            {words < 100 ? (
                              <span className="badge badge-amber">Low word count</span>
                            ) : (
                              <span className="badge badge-green">Healthy</span>
                            )}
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
