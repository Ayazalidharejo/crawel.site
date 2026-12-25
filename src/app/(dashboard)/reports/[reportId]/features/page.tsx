"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ReportShell } from "@/components/report-shell";
import { endpoints } from "@/lib/api";

export default function DetectedFeaturesPage() {
  const params = useParams<{ reportId: string }>();
  const websiteId = Number(params.reportId);

  const historyQuery = useQuery({
    queryKey: ["analysis-history-feat", websiteId],
    enabled: Number.isFinite(websiteId) && websiteId > 0,
    queryFn: () => endpoints.analysisHistory(websiteId, 1, 1),
    retry: false,
  });

  const latestId = historyQuery.data?.analyses?.[0]?.analysis_id;

  const analysisQuery = useQuery({
    queryKey: ["analysis-detail-feat", websiteId, latestId],
    enabled: Boolean(latestId),
    queryFn: () => endpoints.analysis(websiteId, latestId!),
    retry: false,
  });

  const findings = (analysisQuery.data?.findings ?? {}) as Record<string, unknown>;
  const featuresRaw = findings.features ?? findings.detected_features ?? [];
  const features: { name: string; evidence: string }[] = Array.isArray(featuresRaw)
    ? featuresRaw.map((item) => {
        if (typeof item === "string") {
          return { name: item, evidence: "Detected in saved page markup" };
        }
        const obj = (item ?? {}) as Record<string, unknown>;
        return {
          name: String(obj.name ?? obj.feature ?? "Feature"),
          evidence: String(obj.evidence ?? obj.description ?? "Detected in saved page markup"),
        };
      })
    : [];

  return (
    <ReportShell
      reportId={params.reportId}
      title="Detected features"
      subtitle="Review features identified in saved page markup and links."
    >
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="card p-5">
          <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-400">
            FEATURE TYPES DETECTED
          </div>
          <div className="mt-2 text-[26px] font-bold tracking-tight text-slate-900">
            {String(features.length).padStart(2, "0")}
          </div>
          <div className="mt-1.5 text-[12px] font-medium text-[#145bff]">
            Across captured pages
          </div>
        </div>

        <div className="card p-5">
          <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-400">
            ANALYSIS VERSION
          </div>
          <div className="mt-2 text-[26px] font-bold tracking-tight text-slate-900">
            {analysisQuery.data ? `v${analysisQuery.data.version}` : "—"}
          </div>
          <div className="mt-1.5 text-[12px] font-medium text-[#145bff]">
            Latest saved report
          </div>
        </div>
      </section>

      <section className="card overflow-hidden">
        <div className="px-5 py-5">
          <h2 className="text-[16px] font-bold text-slate-900">Feature inventory</h2>
          <p className="mt-0.5 text-[12.5px] text-slate-500">
            Detection indicates presence, not whether the feature works.
          </p>
        </div>

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Feature</th>
                <th>Detection</th>
                <th>Observed evidence</th>
              </tr>
            </thead>
            <tbody>
              {historyQuery.isLoading || analysisQuery.isLoading ? (
                <tr>
                  <td colSpan={3} className="text-center text-slate-400">
                    Loading detected features…
                  </td>
                </tr>
              ) : features.length === 0 ? (
                <tr>
                  <td colSpan={3} className="text-center text-slate-500">
                    No features detected in the latest analysis report.
                  </td>
                </tr>
              ) : (
                features.map((item, idx) => (
                  <tr key={idx}>
                    <td className="font-semibold text-slate-900">{item.name}</td>
                    <td>
                      <span className="badge badge-green">Detected</span>
                    </td>
                    <td className="text-slate-500">{item.evidence}</td>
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
