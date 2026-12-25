"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ReportShell } from "@/components/report-shell";
import { endpoints } from "@/lib/api";

export default function TechnologiesPage() {
  const params = useParams<{ reportId: string }>();
  const websiteId = Number(params.reportId);

  const historyQuery = useQuery({
    queryKey: ["analysis-history-tech", websiteId],
    enabled: Number.isFinite(websiteId) && websiteId > 0,
    queryFn: () => endpoints.analysisHistory(websiteId, 1, 1),
    retry: false,
  });

  const latestId = historyQuery.data?.analyses?.[0]?.analysis_id;

  const analysisQuery = useQuery({
    queryKey: ["analysis-detail-tech", websiteId, latestId],
    enabled: Boolean(latestId),
    queryFn: () => endpoints.analysis(websiteId, latestId!),
    retry: false,
  });

  const findings = (analysisQuery.data?.findings ?? {}) as Record<string, unknown>;
  const techRaw = findings.technologies ?? findings.tech_stack ?? [];
  const technologies: { name: string; category: string; evidence: string }[] = Array.isArray(techRaw)
    ? techRaw.map((item) => {
        if (typeof item === "string") {
          return { name: item, category: "Detected", evidence: "Observed in saved response" };
        }
        const obj = (item ?? {}) as Record<string, unknown>;
        return {
          name: String(obj.name ?? obj.technology ?? "Unknown"),
          category: String(obj.category ?? "Technology"),
          evidence: String(obj.evidence ?? obj.source ?? "Observed in saved response"),
        };
      })
    : [];

  return (
    <ReportShell
      reportId={params.reportId}
      title="Technologies"
      subtitle="Technologies detected from evidence in saved page responses."
    >
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="card p-5">
          <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-400">
            TECHNOLOGIES DETECTED
          </div>
          <div className="mt-2 text-[26px] font-bold tracking-tight text-slate-900">
            {String(technologies.length).padStart(2, "0")}
          </div>
          <div className="mt-1.5 text-[12px] font-medium text-[#145bff]">
            Based on saved response evidence
          </div>
        </div>

        <div className="card p-5">
          <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-400">
            SIGNAL SOURCES
          </div>
          <div className="mt-2 text-[26px] font-bold tracking-tight text-slate-900">02</div>
          <div className="mt-1.5 text-[12px] font-medium text-[#145bff]">
            Markup and response headers
          </div>
        </div>
      </section>

      <section className="card overflow-hidden">
        <div className="px-5 py-5">
          <h2 className="text-[16px] font-bold text-slate-900">Detected technologies</h2>
          <p className="mt-0.5 text-[12.5px] text-slate-500">
            A detected signal is evidence, not a full inventory of the website&apos;s stack.
          </p>
        </div>

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Technology</th>
                <th>Category</th>
                <th>Observed evidence</th>
              </tr>
            </thead>
            <tbody>
              {historyQuery.isLoading || analysisQuery.isLoading ? (
                <tr>
                  <td colSpan={3} className="text-center text-slate-400">
                    Loading technologies…
                  </td>
                </tr>
              ) : technologies.length === 0 ? (
                <tr>
                  <td colSpan={3} className="text-center text-slate-500">
                    No technologies detected in the latest analysis report.
                  </td>
                </tr>
              ) : (
                technologies.map((tech, idx) => (
                  <tr key={idx}>
                    <td className="font-semibold text-slate-900">{tech.name}</td>
                    <td>
                      <span className="badge badge-blue">{tech.category}</span>
                    </td>
                    <td className="text-slate-500">{tech.evidence}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </ReportShell>
  );
}
