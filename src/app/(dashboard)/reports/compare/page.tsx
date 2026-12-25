"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { endpoints } from "@/lib/api";

export default function ReportComparisonPage() {
  const [selectedWebsiteId, setSelectedWebsiteId] = useState<number>(0);
  const [fromVersion, setFromVersion] = useState<number>(1);
  const [toVersion, setToVersion] = useState<number>(2);

  const websitesQuery = useQuery({
    queryKey: ["websites"],
    queryFn: () => endpoints.websites("limit=50"),
  });

  const websites = websitesQuery.data?.items ?? [];
  const activeSite =
    websites.find((w) => w.id === selectedWebsiteId) ?? websites[0] ?? null;

  const historyQuery = useQuery({
    queryKey: ["analysis-history-compare", activeSite?.id],
    enabled: Boolean(activeSite),
    queryFn: () => endpoints.analysisHistory(activeSite!.id, 1, 20),
    retry: false,
  });

  const analyses = historyQuery.data?.analyses ?? [];
  const effectiveFrom =
    analyses.some((a) => a.version === fromVersion)
      ? fromVersion
      : analyses[analyses.length - 1]?.version ?? 1;
  const effectiveTo =
    analyses.some((a) => a.version === toVersion)
      ? toVersion
      : analyses[0]?.version ?? 1;

  const compareQuery = useQuery({
    queryKey: ["compare-analyses", activeSite?.id, effectiveFrom, effectiveTo],
    enabled: Boolean(activeSite && analyses.length >= 2 && effectiveFrom !== effectiveTo),
    queryFn: () => endpoints.compareAnalyses(activeSite!.id, effectiveFrom, effectiveTo),
    retry: false,
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#145bff]">
            REPORTS / HISTORICAL COMPARISON
          </div>
          <h1 className="mt-1 text-[28px] font-bold tracking-tight text-slate-900">
            Report comparison
          </h1>
          <p className="mt-1 text-[13.5px] text-slate-500">
            Compare two versions of the {activeSite?.domain ?? "website"} audit.
          </p>
        </div>

        {websites.length > 0 && (
          <select
            aria-label="Select website"
            className="input w-auto py-2 text-xs"
            value={activeSite?.id ?? ""}
            onChange={(e) => setSelectedWebsiteId(Number(e.target.value))}
          >
            {websites.map((w) => (
              <option key={w.id} value={w.id}>
                {w.domain}
              </option>
            ))}
          </select>
        )}
      </div>

      {analyses.length < 2 ? (
        <div className="card p-6 text-sm text-slate-600">
          At least two saved analysis reports are needed for {activeSite?.domain ?? "a website"} to
          run a historical comparison.
        </div>
      ) : (
        <>
          <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="card p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#145bff]">
                  BASELINE
                </span>
                <select
                  aria-label="Select baseline version"
                  value={effectiveFrom}
                  onChange={(e) => setFromVersion(Number(e.target.value))}
                  className="rounded-md bg-[#e8f0ff] px-2.5 py-1 text-[11.5px] font-semibold text-[#145bff] outline-none"
                >
                  {analyses.map((a) => (
                    <option key={a.analysis_id} value={a.version}>
                      R-{a.analysis_id} (v{a.version})
                    </option>
                  ))}
                </select>
              </div>
              <div className="mt-2 text-[20px] font-bold text-slate-900">
                {activeSite?.domain}
              </div>
              <div className="mt-1 text-[12.5px] text-slate-500">Version v{effectiveFrom}</div>
            </div>

            <div className="card p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#145bff]">
                  CURRENT
                </span>
                <select
                  aria-label="Select current version"
                  value={effectiveTo}
                  onChange={(e) => setToVersion(Number(e.target.value))}
                  className="rounded-md bg-[#e8f0ff] px-2.5 py-1 text-[11.5px] font-semibold text-[#145bff] outline-none"
                >
                  {analyses.map((a) => (
                    <option key={a.analysis_id} value={a.version}>
                      R-{a.analysis_id} (v{a.version})
                    </option>
                  ))}
                </select>
              </div>
              <div className="mt-2 text-[20px] font-bold text-slate-900">
                {activeSite?.domain}
              </div>
              <div className="mt-1 text-[12.5px] text-slate-500">Version v{effectiveTo}</div>
            </div>
          </section>

          <section className="card overflow-hidden">
            <div className="px-5 py-5">
              <h2 className="text-[16px] font-bold text-slate-900">Comparable metrics</h2>
              <p className="mt-0.5 text-[12.5px] text-slate-500">
                Changes between v{effectiveFrom} (Baseline) and v{effectiveTo} (Current).
              </p>
            </div>
            {compareQuery.isLoading ? (
              <p className="px-5 pb-5 text-sm text-slate-500">Comparing reports…</p>
            ) : compareQuery.data ? (
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Metric</th>
                      <th>v{effectiveFrom} · Baseline</th>
                      <th>v{effectiveTo} · Current</th>
                      <th>Difference</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(compareQuery.data)
                      .filter(([, val]) => val !== null && typeof val !== "object")
                      .map(([key, val]) => (
                        <tr key={key}>
                          <td className="font-semibold capitalize text-slate-900">
                            {key.replaceAll("_", " ")}
                          </td>
                          <td>—</td>
                          <td>{String(val)}</td>
                          <td>
                            <span className="badge badge-blue">Updated</span>
                          </td>
                        </tr>
                      ))}
                    {Object.entries(compareQuery.data)
                      .filter(([, val]) => val !== null && typeof val === "object" && !Array.isArray(val))
                      .map(([key, val]) => {
                        const obj = val as Record<string, unknown>;
                        const before = obj.from ?? obj.baseline ?? obj.before ?? "—";
                        const after = obj.to ?? obj.current ?? obj.after ?? "—";
                        const diff = obj.delta ?? obj.change ?? obj.difference ?? "—";
                        return (
                          <tr key={key}>
                            <td className="font-semibold capitalize text-slate-900">
                              {key.replaceAll("_", " ")}
                            </td>
                            <td>{String(before)}</td>
                            <td>{String(after)}</td>
                            <td>
                              <span className="badge badge-green">{String(diff)}</span>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="px-5 pb-5 text-sm text-slate-500">
                Select two different versions to view differences.
              </p>
            )}
          </section>
        </>
      )}

      <div className="info-banner">
        <div className="text-[12.5px] font-bold text-[#145bff]">
          Compare the snapshots, not live performance
        </div>
        <p className="mt-1 text-[13px] text-slate-700">
          Different crawl dates and coverage can change what&apos;s measured. These differences
          describe the selected reports only.
        </p>
      </div>
    </div>
  );
}
