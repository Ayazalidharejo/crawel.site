"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ReportShell } from "@/components/report-shell";
import { endpoints } from "@/lib/api";

export default function SiteStructurePage() {
  const params = useParams<{ reportId: string }>();
  const websiteId = Number(params.reportId);

  const structureQuery = useQuery({
    queryKey: ["structure-report", websiteId],
    enabled: Number.isFinite(websiteId) && websiteId > 0,
    queryFn: () => endpoints.structure(websiteId),
    retry: false,
  });

  const data = (structureQuery.data ?? {}) as Record<string, unknown>;
  const summary = (data.summary ?? {}) as Record<string, unknown>;
  const totalPages = Number(summary.total_pages ?? data.total_pages ?? 0);
  const internalLinksCount = Number(summary.total_internal_links ?? data.internal_links_count ?? 0);
  const maxDepth = Number(summary.max_depth ?? data.max_depth ?? 0);

  const links = Array.isArray(data.internal_links)
    ? (data.internal_links as Record<string, unknown>[])
    : [];

  return (
    <ReportShell
      reportId={params.reportId}
      title="Site structure"
      subtitle="Explore crawl depth and internal links discovered in the saved snapshot."
    >
      {structureQuery.isLoading ? (
        <div className="card p-6 text-sm text-slate-500">Loading site structure…</div>
      ) : structureQuery.isError ? (
        <div className="card p-6 text-sm text-slate-600">
          No site structure data available yet. Run an analysis from Saved data first.
        </div>
      ) : (
        <>
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="card p-5">
              <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-400">
                CAPTURED PAGES
              </div>
              <div className="mt-2 text-[26px] font-bold tracking-tight text-slate-900">
                {totalPages}
              </div>
              <div className="mt-1.5 text-[12px] font-medium text-[#145bff]">
                Includes the crawl entry page
              </div>
            </div>

            <div className="card p-5">
              <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-400">
                INTERNAL LINKS FOUND
              </div>
              <div className="mt-2 text-[26px] font-bold tracking-tight text-slate-900">
                {internalLinksCount}
              </div>
              <div className="mt-1.5 text-[12px] font-medium text-[#145bff]">
                Links observed in saved pages
              </div>
            </div>

            <div className="card p-5">
              <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-400">
                DEEPEST CAPTURED LEVEL
              </div>
              <div className="mt-2 text-[26px] font-bold tracking-tight text-slate-900">
                {String(maxDepth).padStart(2, "0")}
              </div>
              <div className="mt-1.5 text-[12px] font-medium text-[#145bff]">
                Clicks from the starting URL
              </div>
            </div>
          </section>

          <section className="card overflow-hidden">
            <div className="px-5 py-5">
              <h2 className="text-[16px] font-bold text-slate-900">Internal links</h2>
              <p className="mt-0.5 text-[12.5px] text-slate-500">
                Example links observed in the snapshot.
              </p>
            </div>

            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Source page</th>
                    <th>Target page</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {links.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="text-center text-slate-500">
                        No internal link records returned for this snapshot.
                      </td>
                    </tr>
                  ) : (
                    links.slice(0, 20).map((link, idx) => {
                      const status = Number(link.status_code ?? 200);
                      const ok = status >= 200 && status < 400;
                      return (
                        <tr key={idx}>
                          <td className="font-semibold text-slate-900">
                            {String(link.source ?? link.from ?? "—")}
                          </td>
                          <td>{String(link.target ?? link.to ?? "—")}</td>
                          <td>
                            <span className={`badge ${ok ? "badge-green" : "badge-red"}`}>
                              {status}
                            </span>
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
